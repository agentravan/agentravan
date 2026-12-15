import { QUARTERS, SCHOOL, SESSION, classLabel, splitFeeHeads } from "@/data/mockSchoolData";
import type { Payment, Student } from "@/data/types";
import { formatDateTime } from "@/lib/utils";

const inr = new Intl.NumberFormat("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
// Built-in PDF fonts have no ₹ glyph, so the PDF uses "Rs." (standard on Indian bank receipts).
const rs = (n: number) => `Rs. ${inr.format(n)}`;

const ONES = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
const TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

function twoDigits(n: number): string {
  if (n < 20) return ONES[n]!;
  return `${TENS[Math.floor(n / 10)]}${n % 10 ? ` ${ONES[n % 10]}` : ""}`;
}

/** Indian numbering words: 12500 -> "Twelve Thousand Five Hundred". */
export function amountInWords(n: number): string {
  if (n === 0) return "Zero";
  const parts: string[] = [];
  const crore = Math.floor(n / 1_00_00_000);
  const lakh = Math.floor((n % 1_00_00_000) / 1_00_000);
  const thousand = Math.floor((n % 1_00_000) / 1000);
  const hundred = Math.floor((n % 1000) / 100);
  const rest = n % 100;
  if (crore) parts.push(`${twoDigits(crore)} Crore`);
  if (lakh) parts.push(`${twoDigits(lakh)} Lakh`);
  if (thousand) parts.push(`${twoDigits(thousand)} Thousand`);
  if (hundred) parts.push(`${ONES[hundred]} Hundred`);
  if (rest) parts.push(twoDigits(rest));
  return parts.join(" ");
}

export async function downloadReceiptPdf(payment: Payment, student: Student) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "pt", format: "a5" });
  const W = doc.internal.pageSize.getWidth();
  const M = 28;
  let y = M;

  // Header
  doc.setFillColor(30, 64, 175);
  doc.rect(0, 0, W, 4, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(15, 23, 42);
  doc.text(SCHOOL.name, M, (y += 14));
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text(`${SCHOOL.address}`, M, (y += 12));
  doc.text(`CBSE Affiliation No. ${SCHOOL.affiliationNo} | School Code ${SCHOOL.schoolCode} | ${SCHOOL.phone}`, M, (y += 10));
  doc.text(`Run by ${SCHOOL.trust}`, M, (y += 10));

  doc.setDrawColor(226, 232, 240);
  doc.line(M, (y += 10), W - M, y);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text("FEE RECEIPT", M, (y += 18));
  doc.setFont("courier", "normal");
  doc.setFontSize(8.5);
  doc.text(payment.id, W - M, y, { align: "right" });

  // Meta grid
  const q = QUARTERS.find((x) => x.q === payment.quarter)!;
  const rows: [string, string][] = [
    ["Student", student.name],
    ["Admission No.", student.id],
    ["Class / Roll", `${classLabel(student.classLevel, student.section)} / ${student.roll}`],
    ["Parent", student.parentName],
    ["Period", `${payment.quarter} (${q.label}), Session ${SESSION}`],
    ["Paid on", formatDateTime(payment.paidAt)],
    ["Mode / Ref", `${payment.mode} / ${payment.ref}`],
  ];
  y += 8;
  doc.setFontSize(8.5);
  for (const [k, v] of rows) {
    y += 13;
    doc.setFont("helvetica", "normal");
    doc.setTextColor(100, 116, 139);
    doc.text(k, M, y);
    doc.setTextColor(15, 23, 42);
    doc.setFont(k === "Admission No." || k === "Mode / Ref" ? "courier" : "helvetica", "normal");
    doc.text(v, M + 90, y);
  }

  // Fee heads table
  y += 18;
  doc.setFillColor(248, 250, 252);
  doc.rect(M, y, W - 2 * M, 18, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(51, 65, 85);
  doc.text("Fee head", M + 8, y + 12);
  doc.text("Amount", W - M - 8, y + 12, { align: "right" });
  y += 18;
  doc.setFont("helvetica", "normal");
  doc.setTextColor(15, 23, 42);
  for (const h of splitFeeHeads(payment.amount)) {
    y += 15;
    doc.text(h.head, M + 8, y);
    doc.setFont("courier", "normal");
    doc.text(rs(h.amount), W - M - 8, y, { align: "right" });
    doc.setFont("helvetica", "normal");
  }
  y += 8;
  doc.line(M, y, W - M, y);
  y += 16;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.text("Total received", M + 8, y);
  doc.setFont("courier", "bold");
  doc.text(rs(payment.amount), W - M - 8, y, { align: "right" });

  y += 16;
  doc.setFont("helvetica", "italic");
  doc.setFontSize(8);
  doc.setTextColor(51, 65, 85);
  doc.text(`Rupees ${amountInWords(payment.amount)} Only`, M + 8, y);

  // Footer notes
  y += 26;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7);
  doc.setTextColor(100, 116, 139);
  const notes = [
    "GST: Services by an educational institution to its students are exempt (Notification 12/2017-CT (Rate), Sl. No. 66).",
    "This is a computer-generated receipt and does not require a signature.",
    `Verify at https://pay.vidyaflow.in/verify/${payment.id.split("/").pop()}`,
  ];
  for (const n of notes) {
    doc.text(doc.splitTextToSize(n, W - 2 * M) as string[], M, y);
    y += 11;
  }

  doc.save(`Receipt-${payment.id.replace(/\//g, "-")}.pdf`);
}
