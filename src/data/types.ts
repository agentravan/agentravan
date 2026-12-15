export type Role = "trustee" | "admin" | "teacher" | "parent";

export type Quarter = "Q1" | "Q2" | "Q3" | "Q4";

export type Concession = "None" | "Sibling 10%" | "Staff Ward 50%" | "Merit 15%" | "RTE 25% Quota";

export interface Student {
  id: string; // admission number e.g. SVN/2019/0412
  roll: number;
  name: string;
  gender: "M" | "F";
  classLevel: number; // 1..12
  section: "A" | "B" | "C";
  parentName: string;
  parentPhone: string; // 10 digits
  concession: Concession;
  bus: number | null;
  /** Annual fee after concession. */
  annualFee: number;
}

export interface FeeHead {
  head: string;
  ledger: string;
  amount: number;
}

export type PaymentMode = "UPI" | "Cash" | "Cheque" | "NEFT";

export interface Payment {
  id: string; // receipt number
  studentId: string;
  quarter: Quarter;
  amount: number;
  mode: PaymentMode;
  ref: string; // UTR / cheque no.
  paidAt: string; // ISO local
  viaAutopilot: boolean;
  tallySynced: boolean;
}

export type MessageTemplate =
  | "fee_reminder_t_minus_7"
  | "fee_due_today"
  | "fee_overdue_t_plus_3"
  | "fee_escalation_t_plus_10"
  | "absence_alert"
  | "payment_receipt"
  | "circular"
  | "consent_otp";

export interface MessageLog {
  id: string;
  studentId: string | null;
  to: string;
  template: MessageTemplate;
  channel: "WhatsApp" | "SMS" | "Push";
  body: string;
  sentAt: string;
  status: "sent" | "delivered" | "read";
}

export interface ReminderStep {
  key: "T-7" | "T0" | "T+3" | "T+10";
  offset: number;
  label: string;
  template: MessageTemplate;
  enabled: boolean;
  escalateToPrincipal?: boolean;
}

export interface Circular {
  id: string;
  kind: "PTM" | "Event" | "Holiday" | "Exam" | "General";
  title: string;
  body: string;
  audience: string;
  sentAt: string;
  total: number;
  delivered: number;
  read: number;
}

export interface Homework {
  id: string;
  classKey: string;
  subject: string;
  text: string;
  postedAt: string;
  status: "published" | "queued";
}

export interface GatePass {
  id: string;
  studentId: string;
  guardianName: string;
  relation: string;
  reason: string;
  requestedAt: string;
  status: "pending" | "approved" | "rejected";
  verifiedAt?: string;
  verifiedBy?: string;
}

export type Department = "Transport & Diesel" | "Science Lab" | "Events" | "Maintenance" | "Admin & Stationery";

export interface Expense {
  id: string;
  department: Department;
  description: string;
  vendor: string;
  amount: number;
  date: string;
  mode: "Petty Cash" | "Bank" | "UPI";
  approval: "approved" | "pending" | "flagged";
  raisedBy: string;
}

export interface Bus {
  number: number;
  route: string;
  driver: string;
  attendant: string;
  students: number;
  morning: "completed" | "on-route" | "gps-silent";
  eta?: string;
}

export interface ConsentRecord {
  media: boolean;
  verifiedVia: "OTP" | "Paper form" | "—";
  updatedAt: string;
}

export interface InstalmentRequest {
  id: string;
  studentId: string;
  quarter: Quarter;
  firstAmount: number;
  firstDue: string;
  secondDue: string;
  reason: string;
  requestedAt: string;
  status: "pending" | "approved" | "rejected";
}

export interface AttendanceSheet {
  classKey: string;
  absentIds: string[];
  submittedAt: string;
  submittedBy: string;
  synced: boolean;
}

export interface SafetyEvent {
  id: string;
  studentId: string;
  kind: "bus-board" | "gate-in" | "attendance-present" | "attendance-absent" | "gate-pass" | "bus-drop" | "mismatch";
  text: string;
  at: string;
}

export type FeeStatus =
  | { kind: "paid" }
  | { kind: "due"; days: number; amount: number; quarter: Quarter }
  | { kind: "overdue"; days: number; amount: number; quarter: Quarter };

export interface SchoolSettings {
  festivalThemes: boolean;
  dailyThoughts: boolean;
  thoughtSource: "both" | "gita" | "ramayan";
}

export interface ParentRequest {
  id: string;
  parentName: string;
  mobile: string; // 10 digits
  studentName: string;
  classLevel: number;
  section: "A" | "B" | "C";
  admissionNo: string;
  submittedAt: string;
  status: "pending" | "approved" | "rejected" | "hold";
  /** Student record matched by admission no. at submission time (null = no match). */
  matchedStudentId: string | null;
  decidedAt?: string;
  decidedBy?: string;
  parentLoginId?: string;
}

export interface ParentAccount {
  loginId: string;
  mobile: string;
  parentName: string;
  studentId: string;
  createdAt: string;
}
