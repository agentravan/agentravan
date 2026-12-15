import { SCHOOL, classLabel, QUARTERS } from "@/data/mockSchoolData";
import type { MessageTemplate, Quarter, Student } from "@/data/types";
import { formatDate, formatINR } from "@/lib/utils";

/** NPCI UPI deep link (intent). Opens GPay / PhonePe / Paytm / BHIM directly on Android. */
export function upiIntent(student: Student, quarter: Quarter, amount: number): string {
  const params = new URLSearchParams({
    pa: SCHOOL.upiVpa,
    pn: SCHOOL.name,
    am: amount.toFixed(2),
    cu: "INR",
    tn: `${quarter} fee ${student.id}`,
    tr: `${student.id.replace(/\//g, "")}${quarter}`,
  });
  return `upi://pay?${params.toString().replace(/\+/g, "%20")}`;
}

/**
 * WhatsApp template URL buttons must be https, so the message carries a short
 * link that 302-redirects to the upi:// intent (and falls back to a QR page on desktop).
 */
export function shortPayLink(student: Student, quarter: Quarter): string {
  const code = Array.from(`${student.id}${quarter}`)
    .reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7)
    .toString(36)
    .toUpperCase()
    .slice(0, 6);
  return `https://pay.vidyaflow.in/r/${code}`;
}

export const TEMPLATE_META: Record<MessageTemplate, { name: string; category: "Utility" | "Authentication" }> = {
  fee_reminder_t_minus_7: { name: "fee_reminder_upcoming_v3", category: "Utility" },
  fee_due_today: { name: "fee_due_today_v2", category: "Utility" },
  fee_overdue_t_plus_3: { name: "fee_overdue_gentle_v2", category: "Utility" },
  fee_escalation_t_plus_10: { name: "fee_overdue_final_v4", category: "Utility" },
  absence_alert: { name: "student_absence_alert_v1", category: "Utility" },
  payment_receipt: { name: "fee_payment_receipt_v2", category: "Utility" },
  circular: { name: "school_circular_v1", category: "Utility" },
  consent_otp: { name: "consent_otp_v1", category: "Authentication" },
};

export function feeMessage(
  template: MessageTemplate,
  student: Student,
  quarter: Quarter,
  amount: number,
  dueDate: string,
): string {
  const cls = classLabel(student.classLevel, student.section);
  const qLabel = QUARTERS.find((q) => q.q === quarter)!.label;
  const parent = student.parentName.split(" ")[0];
  switch (template) {
    case "fee_reminder_t_minus_7":
      return `Namaste ${parent} ji, ${quarter} (${qLabel}) fee of ${formatINR(amount)} for ${student.name}, Class ${cls}, is due on ${formatDate(dueDate)}. Pay in 1 tap via any UPI app using the button below. – ${SCHOOL.name}`;
    case "fee_due_today":
      return `Namaste ${parent} ji, today is the last date for ${student.name}'s ${quarter} fee of ${formatINR(amount)} (Class ${cls}). Tap "Pay via UPI" below. Receipt is sent automatically. – ${SCHOOL.name}`;
    case "fee_overdue_t_plus_3":
      return `Namaste ${parent} ji, ${student.name}'s ${quarter} fee of ${formatINR(amount)} was due on ${formatDate(dueDate)}. If already paid, please ignore. Need instalments? Reply "PLAN". – ${SCHOOL.name} Accounts`;
    case "fee_escalation_t_plus_10":
      return `Dear ${student.parentName}, ${student.name}'s ${quarter} fee of ${formatINR(amount)} is overdue since ${formatDate(dueDate)}. Kindly clear it or request an instalment plan. The Principal's office will call you if unresolved. – ${SCHOOL.name}`;
    default:
      return "";
  }
}
