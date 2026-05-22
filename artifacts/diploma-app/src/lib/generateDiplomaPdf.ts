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

export async function generateDiplomaPdf(cert: DiplomaData, detailUrl: string): Promise<void> {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const W = 210;
  const margin = 20;
  const contentW = W - margin * 2;

  const navy = [13, 27, 62] as [number, number, number];
  const gold = [180, 140, 40] as [number, number, number];
  const lightGray = [245, 245, 248] as [number, number, number];
  const midGray = [120, 120, 130] as [number, number, number];
  const darkText = [30, 30, 40] as [number, number, number];

  doc.setFillColor(...navy);
  doc.rect(0, 0, W, 42, "F");

  doc.setFillColor(...gold);
  doc.rect(0, 42, W, 2, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(22);
  doc.setFont("helvetica", "bold");
  doc.text("DiplomaChain", margin, 18);

  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(180, 200, 240);
  doc.text("Blokcheyn-tasdiqlangan raqamli diplom", margin, 26);

  doc.setFontSize(8);
  doc.setTextColor(160, 180, 220);
  doc.text("Ethereum Sepolia · Blockcerts v3", margin, 33);

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(8);
  doc.setFont("helvetica", "normal");
  const statusLabel = cert.status === "anchored" ? "TASDIQLANGAN" : cert.status === "revoked" ? "BEKOR QILINGAN" : "KUTILMOQDA";
  doc.text(statusLabel, W - margin, 26, { align: "right" });

  let y = 58;

  doc.setFillColor(...lightGray);
  doc.roundedRect(margin, y, contentW, 38, 3, 3, "F");

  doc.setTextColor(...midGray);
  doc.setFontSize(8);
  doc.setFont("helvetica", "normal");
  doc.text("TALABA ISMI", margin + 8, y + 9);

  doc.setTextColor(...navy);
  doc.setFontSize(20);
  doc.setFont("helvetica", "bold");
  doc.text(cert.recipientName, margin + 8, y + 20);

  doc.setTextColor(...midGray);
  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  doc.text(cert.recipientEmail, margin + 8, y + 30);

  y += 48;

  const col1x = margin;
  const col2x = margin + contentW / 2 + 4;
  const colW = contentW / 2 - 4;

  const fields: [string, string][] = [
    ["DARAJA", cert.degree],
    ["TA'LIM YO'NALISHI", cert.fieldOfStudy],
    ["MUASSASA", cert.institution],
    ["BERILGAN SANA", new Date(cert.issueDate).toLocaleDateString("uz-UZ")],
    ["BITIRGAN YILI", String(cert.graduationYear)],
    ["O'RTACHA BAHO (GPA)", cert.gpa || "Ko'rsatilmagan"],
  ];

  for (let i = 0; i < fields.length; i += 2) {
    const leftField = fields[i];
    const rightField = fields[i + 1];
    const rowH = 22;

    doc.setFillColor(...lightGray);
    doc.roundedRect(col1x, y, colW, rowH, 2, 2, "F");
    if (rightField) {
      doc.roundedRect(col2x, y, colW, rowH, 2, 2, "F");
    }

    doc.setTextColor(...midGray);
    doc.setFontSize(7);
    doc.setFont("helvetica", "normal");
    doc.text(leftField[0], col1x + 6, y + 8);
    if (rightField) doc.text(rightField[0], col2x + 6, y + 8);

    doc.setTextColor(...darkText);
    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    const leftVal = doc.splitTextToSize(leftField[1], colW - 12);
    doc.text(leftVal[0], col1x + 6, y + 16);
    if (rightField) {
      const rightVal = doc.splitTextToSize(rightField[1], colW - 12);
      doc.text(rightVal[0], col2x + 6, y + 16);
    }

    y += rowH + 4;
  }

  y += 4;

  doc.setFillColor(...navy);
  doc.roundedRect(margin, y, contentW, 6, 2, 2, "F");
  doc.setFillColor(...navy);
  doc.roundedRect(margin, y, contentW, 14, 2, 2, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(9);
  doc.setFont("helvetica", "bold");
  doc.text("BLOKCHEYN TASDIQLASH MA'LUMOTLARI", margin + 6, y + 9);

  y += 18;

  const blockchainFields: [string, string][] = [];
  if (cert.certificateHash) {
    blockchainFields.push(["SHA-256 XESH (SERTIFIKAT)", cert.certificateHash]);
  }
  if (cert.txHash) {
    blockchainFields.push(["ETHEREUM TX HASH (SEPOLIA)", cert.txHash]);
  }
  if (cert.blockNumber) {
    blockchainFields.push(["BLOK RAQAMI", String(cert.blockNumber)]);
  }
  if (cert.anchoredAt) {
    blockchainFields.push(["BLOKCHEYNDA MUHRLANGAN VAQT", new Date(cert.anchoredAt).toLocaleString("uz-UZ")]);
  }

  const qrSize = 32;
  const blockInfoW = contentW - qrSize - 8;

  for (const [label, value] of blockchainFields) {
    doc.setTextColor(...midGray);
    doc.setFontSize(7);
    doc.setFont("helvetica", "normal");
    doc.text(label, margin, y);
    y += 5;

    doc.setTextColor(...darkText);
    doc.setFontSize(7.5);
    doc.setFont("helvetica", "bold");
    const lines = doc.splitTextToSize(value, blockInfoW);
    doc.text(lines[0], margin, y);
    y += 7;
  }

  if (cert.txHash) {
    const etherscanUrl = `https://sepolia.etherscan.io/tx/${cert.txHash}`;
    doc.setTextColor(...gold[0], ...([gold[1], gold[2]] as number[]));
    doc.setFontSize(7);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(gold[0], gold[1], gold[2]);
    doc.text("Etherscan: " + etherscanUrl, margin, y);
    y += 8;
  }

  try {
    const qrDataUrl = await QRCode.toDataURL(detailUrl, { width: 200, margin: 1 });
    const qrY = doc.internal.pageSize.getHeight() - margin - qrSize - 16;
    doc.addImage(qrDataUrl, "PNG", W - margin - qrSize, qrY, qrSize, qrSize);
    doc.setTextColor(...midGray);
    doc.setFontSize(6.5);
    doc.setFont("helvetica", "normal");
    doc.text("QR kod orqali", W - margin - qrSize, qrY + qrSize + 5, { align: "left" });
    doc.text("tekshiring", W - margin - qrSize, qrY + qrSize + 10, { align: "left" });
  } catch {
    // QR generation failed, skip
  }

  const pageH = doc.internal.pageSize.getHeight();
  doc.setFillColor(...navy);
  doc.rect(0, pageH - 14, W, 14, "F");
  doc.setTextColor(160, 180, 220);
  doc.setFontSize(7);
  doc.setFont("helvetica", "normal");
  doc.text(
    `DiplomaChain · Diplom ID: ${cert.id} · Yaratilgan: ${new Date().toLocaleDateString("uz-UZ")}`,
    W / 2,
    pageH - 5,
    { align: "center" }
  );

  const filename = `diploma-${cert.recipientName.replace(/\s+/g, "-").toLowerCase()}-${cert.id}.pdf`;
  doc.save(filename);
}
