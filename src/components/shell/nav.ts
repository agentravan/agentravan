import {
  AlertTriangle,
  BarChart3,
  Bell,
  BookOpen,
  Bus,
  CalendarDays,
  ClipboardCheck,
  CreditCard,
  FileSpreadsheet,
  GraduationCap,
  HeartPulse,
  IndianRupee,
  LayoutDashboard,
  MapPinned,
  Megaphone,
  MessageSquare,
  Receipt,
  ScanLine,
  ScrollText,
  Settings,
  ShieldCheck,
  UserCheck,
  UserPlus,
  Users,
  Wallet,
  Workflow,
  type LucideIcon,
} from "lucide-react";
import type { AppRole } from "@/lib/security/rbac";

export interface NavItem {
  label: string;
  /** Section anchor on the role's page (tabs and sections listen to the hash). */
  hash: string;
  icon: LucideIcon;
}

export const NAV: Record<AppRole, { title: string; items: NavItem[] }> = {
  superadmin: {
    title: "Super Admin",
    items: [
      { label: "Users & Roles", hash: "users", icon: Users },
      { label: "Parent Registrations", hash: "registrations", icon: UserPlus },
      { label: "Audit Log", hash: "audit", icon: ScrollText },
      { label: "Security Policy", hash: "policy", icon: ShieldCheck },
    ],
  },
  trustee: {
    title: "Principal Dashboard",
    items: [
      { label: "Principal Dashboard", hash: "overview", icon: LayoutDashboard },
      { label: "Academic Overview", hash: "academic", icon: GraduationCap },
      { label: "Fee & Finance", hash: "finance", icon: IndianRupee },
      { label: "Defaulters", hash: "defaulters", icon: BarChart3 },
      { label: "Safety & Transport", hash: "safety", icon: Bus },
      { label: "Approvals & Requests", hash: "approvals", icon: UserCheck },
      { label: "Expense Control", hash: "expenses", icon: Wallet },
      { label: "Upcoming Events", hash: "events", icon: CalendarDays },
    ],
  },
  admin: {
    title: "Admin Dashboard",
    items: [
      { label: "Admin Dashboard", hash: "overview", icon: LayoutDashboard },
      { label: "Fee Autopilot", hash: "fees", icon: Bell },
      { label: "Receipts & Tally", hash: "tally", icon: FileSpreadsheet },
      { label: "Parent Access", hash: "access", icon: UserPlus },
      { label: "DPDP Consent", hash: "consent", icon: ShieldCheck },
      { label: "Circulars & Notices", hash: "circulars", icon: Megaphone },
      { label: "Automations (Pabbly)", hash: "automations", icon: Workflow },
      { label: "Settings", hash: "settings", icon: Settings },
    ],
  },
  teacher: {
    title: "Teacher Dashboard",
    items: [
      { label: "Teacher Dashboard", hash: "overview", icon: LayoutDashboard },
      { label: "Attendance Register", hash: "attendance", icon: ClipboardCheck },
      { label: "Class Schedule", hash: "schedule", icon: CalendarDays },
      { label: "Assignments & Homework", hash: "homework", icon: BookOpen },
      { label: "Grading Queue", hash: "tasks", icon: GraduationCap },
      { label: "Gate Pass", hash: "gatepass", icon: ShieldCheck },
      { label: "Parent Messages", hash: "messages", icon: MessageSquare },
    ],
  },
  parent: {
    title: "Parent Dashboard",
    items: [
      { label: "Parent Dashboard", hash: "overview", icon: LayoutDashboard },
      { label: "Fees & Payments", hash: "fees", icon: CreditCard },
      { label: "Safety & Bus Tracker", hash: "safety", icon: MapPinned },
      { label: "Homework & Assignments", hash: "homework", icon: BookOpen },
      { label: "Circulars & Notices", hash: "notices", icon: Megaphone },
      { label: "Receipts", hash: "receipts", icon: Receipt },
      { label: "Privacy & Consent", hash: "consent", icon: ShieldCheck },
    ],
  },
  driver: {
    title: "Driver Console",
    items: [
      { label: "Driver Console", hash: "overview", icon: LayoutDashboard },
      { label: "Live Route & GPS", hash: "route", icon: MapPinned },
      { label: "Student Manifest", hash: "manifest", icon: Users },
      { label: "Attendance / RFID Scan", hash: "manifest", icon: ScanLine },
      { label: "Vehicle Health", hash: "vehicle", icon: HeartPulse },
      { label: "Emergency & Alerts", hash: "emergency", icon: AlertTriangle },
      { label: "Messages / Admin", hash: "messages", icon: MessageSquare },
    ],
  },
};
