import { Router, type IRouter } from "express";
import { eq, desc, count } from "drizzle-orm";
import { db, certificatesTable } from "@workspace/db";
import {
  IssueCertificateBody,
  VerifyCertificateBody,
  GetCertificateParams,
  DownloadCertificateParams,
  RevokeCertificateParams,
  ListCertificatesResponse,
  GetCertificateResponse,
  GetCertificateStatsResponse,
  VerifyCertificateResponse,
  DownloadCertificateResponse,
  RevokeCertificateResponse,
  BulkAnchorCertificatesResponse,
} from "@workspace/api-zod";
import {
  buildBlockcertsDocument,
  hashDocument,
  anchorToBlockchain,
  verifyOnBlockchain,
  type BlockcertsCertificate,
} from "../lib/blockchain";
import { logger } from "../lib/logger";

const router: IRouter = Router();

function serializeCert(cert: Record<string, unknown>): Record<string, unknown> {
  return {
    ...cert,
    createdAt: cert.createdAt instanceof Date ? cert.createdAt.toISOString() : cert.createdAt,
    anchoredAt: cert.anchoredAt instanceof Date ? cert.anchoredAt.toISOString() : (cert.anchoredAt ?? null),
  };
}

router.get("/certificates", async (req, res): Promise<void> => {
  const certs = await db
    .select()
    .from(certificatesTable)
    .orderBy(desc(certificatesTable.createdAt));

  res.json(ListCertificatesResponse.parse(certs.map(serializeCert)));
});

router.post("/certificates", async (req, res): Promise<void> => {
  const parsed = IssueCertificateBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const data = parsed.data;

  const [cert] = await db
    .insert(certificatesTable)
    .values({
      recipientName: data.recipientName,
      recipientEmail: data.recipientEmail,
      degree: data.degree,
      fieldOfStudy: data.fieldOfStudy,
      institution: data.institution,
      issueDate: data.issueDate,
      graduationYear: data.graduationYear,
      gpa: data.gpa || null,
      status: "pending",
    })
    .returning();

  const doc = buildBlockcertsDocument({
    id: cert.id,
    recipientName: cert.recipientName,
    recipientEmail: cert.recipientEmail,
    degree: cert.degree,
    fieldOfStudy: cert.fieldOfStudy,
    institution: cert.institution,
    issueDate: cert.issueDate,
    graduationYear: cert.graduationYear,
    gpa: cert.gpa,
  });

  const certHash = hashDocument(doc);

  const privateKeySet = !!process.env.ETHEREUM_PRIVATE_KEY;

  let txHash: string | null = null;
  let blockNumber: number | null = null;
  let anchoredAt: Date | null = null;
  let status = "pending";

  if (privateKeySet) {
    try {
      const anchor = await anchorToBlockchain(certHash);
      txHash = anchor.txHash;
      blockNumber = anchor.blockNumber;
      anchoredAt = anchor.blockTimestamp;
      status = "anchored";
    } catch (err) {
      req.log.warn({ err }, "Blockchain anchoring failed, saving as pending");
    }
  } else {
    req.log.info("No ETHEREUM_PRIVATE_KEY set — saving certificate as pending (demo mode)");
  }

  const fullDoc = buildBlockcertsDocument({
    id: cert.id,
    recipientName: cert.recipientName,
    recipientEmail: cert.recipientEmail,
    degree: cert.degree,
    fieldOfStudy: cert.fieldOfStudy,
    institution: cert.institution,
    issueDate: cert.issueDate,
    graduationYear: cert.graduationYear,
    gpa: cert.gpa,
    txHash,
    blockNumber,
    certificateHash: certHash,
  });

  const [updated] = await db
    .update(certificatesTable)
    .set({
      txHash,
      blockNumber,
      anchoredAt,
      certificateHash: certHash,
      certificateJson: JSON.stringify(fullDoc),
      status,
    })
    .where(eq(certificatesTable.id, cert.id))
    .returning();

  res.status(201).json(GetCertificateResponse.parse(serializeCert(updated)));
});

router.post("/certificates/verify", async (req, res): Promise<void> => {
  const parsed = VerifyCertificateBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const certJson = parsed.data.certificateJson as unknown as BlockcertsCertificate;

  const checks: Array<{ name: string; status: "pass" | "fail" | "warning"; message: string }> = [];

  const hasContext =
    Array.isArray(certJson["@context"]) &&
    certJson["@context"].some((c: string) => c.includes("blockcerts") || c.includes("credentials"));

  checks.push({
    name: "Format tekshiruvi",
    status: hasContext ? "pass" : "fail",
    message: hasContext
      ? "Hujjat Blockcerts formatiga mos keladi"
      : "Hujjat to'g'ri Blockcerts formatida emas",
  });

  const hasSubject =
    certJson.credentialSubject &&
    certJson.credentialSubject.name &&
    certJson.credentialSubject.degree;

  checks.push({
    name: "Ma'lumotlar to'liqligi",
    status: hasSubject ? "pass" : "fail",
    message: hasSubject
      ? "Barcha zarur maydonlar mavjud"
      : "Diplom ma'lumotlari to'liq emas",
  });

  const signature = certJson.signature;
  const hasTxHash = signature?.anchors?.[0]?.sourceId;

  checks.push({
    name: "Imzo mavjudligi",
    status: hasTxHash ? "pass" : "warning",
    message: hasTxHash
      ? `Ethereum tranzaksiyasi mavjud: ${hasTxHash.slice(0, 16)}...`
      : "Blokchain imzosi topilmadi (tasdiqlanmagan holat)",
  });

  let blockchainValid = false;
  let blockNumber: number | null = null;

  if (hasTxHash && certJson._certHash) {
    const result = await verifyOnBlockchain(hasTxHash, certJson._certHash);
    blockchainValid = result.valid;
    blockNumber = result.blockNumber;

    checks.push({
      name: "Blokchain tekshiruvi",
      status: result.valid ? "pass" : "fail",
      message: result.message,
    });
  } else if (hasTxHash) {
    checks.push({
      name: "Blokchain tekshiruvi",
      status: "warning",
      message: "Tranzaksiya mavjud, lekin hash taqqoslash uchun yetarli ma'lumot yo'q",
    });
  }

  const dbMatch = await db
    .select()
    .from(certificatesTable)
    .where(eq(certificatesTable.txHash, hasTxHash || ""))
    .limit(1);

  const dbCert = dbMatch[0] ?? null;

  checks.push({
    name: "Ma'lumotlar bazasi tekshiruvi",
    status: dbCert ? "pass" : "warning",
    message: dbCert
      ? `Diplom tizimda topildi (ID: ${dbCert.id})`
      : "Diplom tizim ma'lumotlar bazasida topilmadi",
  });

  if (dbCert?.status === "revoked") {
    checks.push({
      name: "Bekor qilish tekshiruvi",
      status: "fail",
      message: "Bu diplom muassasa tomonidan bekor qilingan",
    });
  }

  const overallValid =
    checks.every((c) => c.status !== "fail") ||
    (hasContext && hasSubject && (hasTxHash ? blockchainValid : false));

  const result = {
    valid: overallValid,
    certificateId: certJson.id ?? null,
    recipientName: certJson.credentialSubject?.name ?? null,
    institution: certJson.credentialSubject?.institution ?? null,
    degree: certJson.credentialSubject?.degree ?? null,
    issueDate: certJson.issuanceDate ?? null,
    txHash: hasTxHash ?? null,
    blockNumber,
    checks,
    error: null,
  };

  res.json(VerifyCertificateResponse.parse(result));
});

router.get("/certificates/stats", async (req, res): Promise<void> => {
  const allCerts = await db.select().from(certificatesTable);

  const total = allCerts.length;
  const anchored = allCerts.filter((c) => c.status === "anchored").length;
  const pending = allCerts.filter((c) => c.status === "pending").length;
  const revoked = allCerts.filter((c) => c.status === "revoked").length;

  const recentIssued = allCerts
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 5)
    .map(serializeCert);

  res.json(
    GetCertificateStatsResponse.parse({
      total,
      anchored,
      pending,
      revoked,
      recentIssued,
    })
  );
});

router.post("/certificates/bulk-anchor", async (req, res): Promise<void> => {
  if (!process.env.ETHEREUM_PRIVATE_KEY) {
    res.status(500).json({ error: "ETHEREUM_PRIVATE_KEY not set — cannot anchor certificates" });
    return;
  }

  const pendingCerts = await db
    .select()
    .from(certificatesTable)
    .where(eq(certificatesTable.status, "pending"));

  if (pendingCerts.length === 0) {
    res.json(BulkAnchorCertificatesResponse.parse({
      anchored: 0,
      failed: 0,
      skipped: 0,
      results: [],
    }));
    return;
  }

  let anchored = 0;
  let failed = 0;
  const results: Array<{ id: number; recipientName: string; success: boolean; txHash: string | null; error: string | null }> = [];

  for (const cert of pendingCerts) {
    try {
      const doc = buildBlockcertsDocument({
        id: cert.id,
        recipientName: cert.recipientName,
        recipientEmail: cert.recipientEmail,
        degree: cert.degree,
        fieldOfStudy: cert.fieldOfStudy,
        institution: cert.institution,
        issueDate: cert.issueDate,
        graduationYear: cert.graduationYear,
        gpa: cert.gpa,
      });

      const certHash = hashDocument(doc);
      const anchor = await anchorToBlockchain(certHash);

      const fullDoc = buildBlockcertsDocument({
        id: cert.id,
        recipientName: cert.recipientName,
        recipientEmail: cert.recipientEmail,
        degree: cert.degree,
        fieldOfStudy: cert.fieldOfStudy,
        institution: cert.institution,
        issueDate: cert.issueDate,
        graduationYear: cert.graduationYear,
        gpa: cert.gpa,
        txHash: anchor.txHash,
        blockNumber: anchor.blockNumber,
        certificateHash: certHash,
      });

      await db
        .update(certificatesTable)
        .set({
          txHash: anchor.txHash,
          blockNumber: anchor.blockNumber,
          anchoredAt: anchor.blockTimestamp,
          certificateHash: certHash,
          certificateJson: JSON.stringify(fullDoc),
          status: "anchored",
        })
        .where(eq(certificatesTable.id, cert.id));

      anchored++;
      results.push({ id: cert.id, recipientName: cert.recipientName, success: true, txHash: anchor.txHash, error: null });
      req.log.info({ certId: cert.id, txHash: anchor.txHash }, "Bulk anchor: certificate anchored");
    } catch (err) {
      failed++;
      const message = err instanceof Error ? err.message : "Unknown error";
      results.push({ id: cert.id, recipientName: cert.recipientName, success: false, txHash: null, error: message });
      req.log.warn({ certId: cert.id, err }, "Bulk anchor: failed to anchor certificate");
    }
  }

  res.json(BulkAnchorCertificatesResponse.parse({ anchored, failed, skipped: 0, results }));
});

router.get("/certificates/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = GetCertificateParams.safeParse({ id: parseInt(raw, 10) });
  if (!params.success) {
    res.status(400).json({ error: "Invalid certificate ID" });
    return;
  }

  const [cert] = await db
    .select()
    .from(certificatesTable)
    .where(eq(certificatesTable.id, params.data.id));

  if (!cert) {
    res.status(404).json({ error: "Certificate not found" });
    return;
  }

  res.json(GetCertificateResponse.parse(serializeCert(cert)));
});

router.get("/certificates/:id/download", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = DownloadCertificateParams.safeParse({ id: parseInt(raw, 10) });
  if (!params.success) {
    res.status(400).json({ error: "Invalid certificate ID" });
    return;
  }

  const [cert] = await db
    .select()
    .from(certificatesTable)
    .where(eq(certificatesTable.id, params.data.id));

  if (!cert) {
    res.status(404).json({ error: "Certificate not found" });
    return;
  }

  const doc = cert.certificateJson
    ? JSON.parse(cert.certificateJson)
    : buildBlockcertsDocument({
        id: cert.id,
        recipientName: cert.recipientName,
        recipientEmail: cert.recipientEmail,
        degree: cert.degree,
        fieldOfStudy: cert.fieldOfStudy,
        institution: cert.institution,
        issueDate: cert.issueDate,
        graduationYear: cert.graduationYear,
        gpa: cert.gpa,
        txHash: cert.txHash,
        blockNumber: cert.blockNumber,
        certificateHash: cert.certificateHash,
      });

  res.json(DownloadCertificateResponse.parse(doc));
});

router.post("/certificates/:id/revoke", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = RevokeCertificateParams.safeParse({ id: parseInt(raw, 10) });
  if (!params.success) {
    res.status(400).json({ error: "Invalid certificate ID" });
    return;
  }

  const [cert] = await db
    .update(certificatesTable)
    .set({ status: "revoked" })
    .where(eq(certificatesTable.id, params.data.id))
    .returning();

  if (!cert) {
    res.status(404).json({ error: "Certificate not found" });
    return;
  }

  res.json(RevokeCertificateResponse.parse(serializeCert(cert)));
});

export default router;
