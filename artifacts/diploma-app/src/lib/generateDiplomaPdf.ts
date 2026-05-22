import { jsPDF } from "jspdf";
import QRCode from "qrcode";

interface DiplomaData {
  id: number;
  recipientName: string;
  recipientEmail: string;
  degree: string;
  fieldOfStudy: string;
  institution: string;
  issueDate: string;
  graduationYear: number;
  gpa?: string | null;
  txHash?: string | null;
  blockNumber?: number | null;
  anchoredAt?: string | null;
  certificateHash?: string | null;
  status: string;
}

const NAVY_R = 13,  NAVY_G = 27,  NAVY_B = 62;
const GOLD_R = 180, GOLD_G = 140, GOLD_B = 40;
const LG_R = 245,   LG_G = 245,   LG_B = 248;
const MG_R = 120,   MG_G = 120,   MG_B = 130;
const DT_R = 30,    DT_G = 30,    DT_B = 40;

export async function generateDiplomaPdf(cert: DiplomaData, detailUrl: string): Promise<void> {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const W = 210;
  const margin = 20;
  const contentW = W - margin * 2;

  // ── Header bar ──────────────────────────────────────────────
  doc.setFillColor(NAVY_R, NAVY_G, NAVY_B);
  doc.rect(0, 0, W, 44, "F");

  doc.setFillColor(GOLD_R, GOLD_G, GOLD_B);
  doc.rect(0, 44, W, 2, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(18);
  doc.setFont("helvetica", "bold");
  const institutionLines = doc.splitTextToSize(cert.institution, contentW - 40) as string[];
  doc.text(institutionLines[0], margin, 18);

  doc.setFontSize(8.5);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(180, 200, 240);
  doc.text("E-diplom \u2014 Blockchain texnologiyasi asosida", margin, 27);

  doc.setFontSize(8);
  doc.setTextColor(160, 180, 220);
  doc.text("Ethereum Sepolia \u00B7 Blockcerts v3", margin, 35);

  const statusLabel =
    cert.status === "anchored"
      ? "TASDIQLANGAN"
      : cert.status === "revoked"
      ? "BEKOR QILINGAN"
      : "KUTILMOQDA";
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(8);
  doc.text(statusLabel, W - margin, 27, { align: "right" });

  // ── Recipient card ───────────────────────────────────────────
  let y = 56;
  doc.setFillColor(LG_R, LG_G, LG_B);
  doc.roundedRect(margin, y, contentW, 38, 3, 3, "F");

  doc.setTextColor(MG_R, MG_G, MG_B);
  doc.setFontSize(7.5);
  doc.setFont("helvetica", "normal");
  doc.text("TALABA ISMI", margin + 8, y + 9);

  doc.setTextColor(NAVY_R, NAVY_G, NAVY_B);
  doc.setFontSize(18);
  doc.setFont("helvetica", "bold");
  doc.text(cert.recipientName, margin + 8, y + 21);

  doc.setTextColor(MG_R, MG_G, MG_B);
  doc.setFontSize(8.5);
  doc.setFont("helvetica", "normal");
  doc.text(cert.recipientEmail, margin + 8, y + 30);

  y += 46;

  // ── Two-column info grid ─────────────────────────────────────
  const col1x = margin;
  const col2x = margin + contentW / 2 + 3;
  const colW = contentW / 2 - 3;
  const rowH = 22;

  const fields: [string, string][] = [
    ["DARAJA", cert.degree],
    ["TA'LIM YO'NALISHI", cert.fieldOfStudy],
    ["MUASSASA", cert.institution],
    ["BERILGAN SANA", new Date(cert.issueDate).toLocaleDateString("uz-UZ")],
    ["BITIRGAN YILI", String(cert.graduationYear)],
    ["O'RTACHA BAHO (GPA)", cert.gpa || "Ko'rsatilmagan"],
  ];

  for (let i = 0; i < fields.length; i += 2) {
    const left = fields[i];
    const right = fields[i + 1];

    doc.setFillColor(LG_R, LG_G, LG_B);
    doc.roundedRect(col1x, y, colW, rowH, 2, 2, "F");
    if (right) doc.roundedRect(col2x, y, colW, rowH, 2, 2, "F");

    doc.setTextColor(MG_R, MG_G, MG_B);
    doc.setFontSize(7);
    doc.setFont("helvetica", "normal");
    doc.text(left[0], col1x + 6, y + 8);
    if (right) doc.text(right[0], col2x + 6, y + 8);

    doc.setTextColor(DT_R, DT_G, DT_B);
    doc.setFontSize(9.5);
    doc.setFont("helvetica", "bold");
    const lv = doc.splitTextToSize(left[1], colW - 12) as string[];
    doc.text(lv[0], col1x + 6, y + 16);
    if (right) {
      const rv = doc.splitTextToSize(right[1], colW - 12) as string[];
      doc.text(rv[0], col2x + 6, y + 16);
    }

    y += rowH + 4;
  }

  y += 6;

  // ── Blockchain section header ────────────────────────────────
  doc.setFillColor(NAVY_R, NAVY_G, NAVY_B);
  doc.roundedRect(margin, y, contentW, 14, 2, 2, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(8.5);
  doc.setFont("helvetica", "bold");
  doc.text("BLOKCHEYN TASDIQLASH MA'LUMOTLARI", margin + 6, y + 9);

  y += 18;

  // ── SHA-256 hash ─────────────────────────────────────────────
  if (cert.certificateHash) {
    doc.setTextColor(MG_R, MG_G, MG_B);
    doc.setFontSize(7);
    doc.setFont("helvetica", "normal");
    doc.text("SHA-256 XESH (SERTIFIKAT)", margin, y);
    y += 5;

    doc.setFillColor(LG_R, LG_G, LG_B);
    doc.roundedRect(margin, y, contentW, 10, 1.5, 1.5, "F");

    doc.setTextColor(DT_R, DT_G, DT_B);
    doc.setFontSize(7);
    doc.setFont("helvetica", "bold");
    const hashLines = doc.splitTextToSize(cert.certificateHash, contentW - 6) as string[];
    doc.text(hashLines[0], margin + 3, y + 6.5);
    y += 14;
  }

  // ── TX Hash ──────────────────────────────────────────────────
  if (cert.txHash) {
    doc.setTextColor(MG_R, MG_G, MG_B);
    doc.setFontSize(7);
    doc.setFont("helvetica", "normal");
    doc.text("ETHEREUM TX HASH (SEPOLIA)", margin, y);
    y += 5;

    doc.setFillColor(LG_R, LG_G, LG_B);
    doc.roundedRect(margin, y, contentW, 10, 1.5, 1.5, "F");

    doc.setTextColor(GOLD_R, GOLD_G, GOLD_B);
    doc.setFontSize(7);
    doc.setFont("helvetica", "bold");
    const txLines = doc.splitTextToSize(cert.txHash, contentW - 6) as string[];
    doc.text(txLines[0], margin + 3, y + 6.5);
    y += 14;
  }

  // ── Block number + timestamp in two columns ──────────────────
  const halfW = contentW / 2 - 3;
  if (cert.blockNumber || cert.anchoredAt) {
    doc.setTextColor(MG_R, MG_G, MG_B);
    doc.setFontSize(7);
    doc.setFont("helvetica", "normal");
    if (cert.blockNumber) doc.text("BLOK RAQAMI", col1x, y);
    if (cert.anchoredAt) doc.text("MUHRLANGAN VAQT", col2x, y);
    y += 5;

    doc.setFillColor(LG_R, LG_G, LG_B);
    if (cert.blockNumber) doc.roundedRect(col1x, y, halfW, 10, 1.5, 1.5, "F");
    if (cert.anchoredAt) doc.roundedRect(col2x, y, halfW, 10, 1.5, 1.5, "F");

    doc.setTextColor(DT_R, DT_G, DT_B);
    doc.setFontSize(8.5);
    doc.setFont("helvetica", "bold");
    if (cert.blockNumber) doc.text(cert.blockNumber.toLocaleString(), col1x + 3, y + 6.5);
    if (cert.anchoredAt) {
      doc.setFontSize(7.5);
      doc.text(new Date(cert.anchoredAt).toLocaleString("uz-UZ"), col2x + 3, y + 6.5);
    }
    y += 14;
  }

  // ── Etherscan note ───────────────────────────────────────────
  if (cert.txHash) {
    y += 2;
    doc.setTextColor(MG_R, MG_G, MG_B);
    doc.setFontSize(7);
    doc.setFont("helvetica", "normal");
    doc.text(
      "Tekshirish: https://sepolia.etherscan.io/tx/" + cert.txHash,
      margin,
      y,
    );
    y += 8;
  }

  // ── QR code ──────────────────────────────────────────────────
  const qrSize = 34;
  const pageH = doc.internal.pageSize.getHeight();
  const qrX = W - margin - qrSize;
  const qrY = pageH - 14 - qrSize - 12;

  try {
    const qrDataUrl = await QRCode.toDataURL(detailUrl, {
      width: 200,
      margin: 1,
      color: { dark: "#0d1b3e", light: "#f5f5f8" },
    });
    doc.addImage(qrDataUrl, "PNG", qrX, qrY, qrSize, qrSize);
    doc.setTextColor(MG_R, MG_G, MG_B);
    doc.setFontSize(6.5);
    doc.setFont("helvetica", "normal");
    doc.text("Skaner qiling va", qrX, qrY + qrSize + 4.5);
    doc.text("diplomni tekshiring", qrX, qrY + qrSize + 9);
  } catch (_err) {
    // QR generation failed silently
  }

  // ── Footer bar ───────────────────────────────────────────────
  doc.setFillColor(NAVY_R, NAVY_G, NAVY_B);
  doc.rect(0, pageH - 14, W, 14, "F");
  doc.setTextColor(160, 180, 220);
  doc.setFontSize(7);
  doc.setFont("helvetica", "normal");
  doc.text(
    `DiplomaChain \u00B7 Diplom ID: ${cert.id} \u00B7 Yaratilgan: ${new Date().toLocaleDateString("uz-UZ")}`,
    W / 2,
    pageH - 5,
    { align: "center" },
  );

  const filename = `diploma-${cert.recipientName.replace(/\s+/g, "-").toLowerCase()}-${cert.id}.pdf`;
  doc.save(filename);
}
