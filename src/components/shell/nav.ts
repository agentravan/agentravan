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
  Library,
  BedDouble,
  Contact,
  Banknote,
  NotebookPen,
  Workflow,
  type LucideIcon,
} from "lucide-react";
import type { AppRole, ModuleKey } from "@/lib/security/rbac";

export interface NavItem {
  label: string;
  /** Section anchor on the role's page (tabs and sections listen to the hash). */
  hash: string;
  icon: LucideIcon;
  /** Hidden when the role has no "view" permission on this module. */
  module?: ModuleKey;
}

export const NAV: Record<AppRole, { title: string; items: NavItem[] }> = {
  frontoffice: {
    title: "Front Office",
    items: [
      { label: "Front Desk", hash: "overview", icon: LayoutDashboard },
      { label: "Visitor Register", hash: "visitors", icon: Contact, module: "gatepass" },
      { label: "Admission Enquiries", hash: "enquiries", icon: UserPlus, module: "students" },
      { label: "Call Log", hash: "calls", icon: MessageSquare },
    ],
  },
  librarian: {
    title: "Library",
    items: [
      { label: "Library Desk", hash: "overview", icon: LayoutDashboard },
      { label: "Issue & Return", hash: "issue", icon: BookOpen, module: "library" },
      { label: "Catalogue", hash: "catalogue", icon: Library, module: "library" },
      { label: "Overdue & Fines", hash: "overdue", icon: AlertTriangle, module: "library" },
    ],
  },
  student: {
    title: "Student Portal",
    items: [
      { label: "My Day", hash: "overview", icon: LayoutDashboard },
      { label: "Timetable", hash: "timetable", icon: CalendarDays },
      { label: "Homework", hash: "homework", icon: NotebookPen, module: "homework" },
      { label: "Results", hash: "results", icon: GraduationCap, module: "homework" },
      { label: "Library Books", hash: "library", icon: Library, module: "library" },
    ],
  },
  warden: {
    title: "Hostel",
    items: [
      { label: "Hostel Overview", hash: "overview", icon: LayoutDashboard },
      { label: "Rooms", hash: "rooms", icon: BedDouble, module: "hostel" },
      { label: "Night Roll Call", hash: "rollcall", icon: ClipboardCheck, module: "hostel" },
      { label: "Leave & Outpass", hash: "leave", icon: ShieldCheck, module: "hostel" },
      { label: "Mess Menu", hash: "mess", icon: CalendarDays, module: "hostel" },
    ],
  },
  hr: {
    title: "HR & Payroll",
    items: [
      { label: "HR Overview", hash: "overview", icon: LayoutDashboard },
      { label: "Staff Directory", hash: "staff", icon: Users, module: "payroll" },
      { label: "Payroll", hash: "payroll", icon: Banknote, module: "payroll" },
      { label: "Leave Requests", hash: "leave", icon: CalendarDays, module: "payroll" },
    ],
  },
  superadmin: {
    title: "Super Admin",
    items: [
      { label: "Users & Roles", hash: "users", icon: Users },
      { label: "Parent Registrations", hash: "registrations", icon: UserPlus },
      { label: "Permissions", hash: "permissions", icon: ShieldCheck },
      { label: "Audit Log", hash: "audit", icon: ScrollText },
      { label: "Security Policy", hash: "policy", icon: ShieldCheck },
    ],
  },
  trustee: {
    title: "Principal Dashboard",
    items: [
      { label: "Principal Dashboard", hash: "overview", icon: LayoutDashboard },
      { label: "Academic Overview", hash: "academic", icon: GraduationCap },
      { label: "Fee & Finance", hash: "finance", icon: IndianRupee, module: "fees" },
      { label: "Defaulters", hash: "defaulters", icon: BarChart3, module: "fees" },
      { label: "Safety & Transport", hash: "safety", icon: Bus, module: "transport" },
      { label: "Approvals & Requests", hash: "approvals", icon: UserCheck },
      { label: "Expense Control", hash: "expenses", icon: Wallet, module: "expenses" },
      { label: "Upcoming Events", hash: "events", icon: CalendarDays },
    ],
  },
  admin: {
    title: "Admin Dashboard",
    items: [
      { label: "Admin Dashboard", hash: "overview", icon: LayoutDashboard },
      { label: "Fee Autopilot", hash: "fees", icon: Bell, module: "fees" },
      { label: "Receipts & Tally", hash: "tally", icon: FileSpreadsheet, module: "fees" },
      { label: "Parent Access", hash: "access", icon: UserPlus },
      { label: "DPDP Consent", hash: "consent", icon: ShieldCheck, module: "students" },
      { label: "Circulars & Notices", hash: "circulars", icon: Megaphone, module: "circulars" },
      { label: "Automations (Pabbly)", hash: "automations", icon: Workflow, module: "automations" },
      { label: "Settings", hash: "settings", icon: Settings },
    ],
  },
  teacher: {
    title: "Teacher Dashboard",
    items: [
      { label: "Teacher Dashboard", hash: "overview", icon: LayoutDashboard },
      { label: "Attendance Register", hash: "attendance", icon: ClipboardCheck, module: "attendance" },
      { label: "Class Schedule", hash: "schedule", icon: CalendarDays },
      { label: "Assignments & Homework", hash: "homework", icon: BookOpen, module: "homework" },
      { label: "Grading Queue", hash: "tasks", icon: GraduationCap, module: "homework" },
      { label: "Gate Pass", hash: "gatepass", icon: ShieldCheck, module: "gatepass" },
      { label: "Parent Messages", hash: "messages", icon: MessageSquare },
    ],
  },
  parent: {
    title: "Parent Dashboard",
    items: [
      { label: "Parent Dashboard", hash: "overview", icon: LayoutDashboard },
      { label: "Fees & Payments", hash: "fees", icon: CreditCard, module: "fees" },
      { label: "Safety & Bus Tracker", hash: "safety", icon: MapPinned, module: "transport" },
      { label: "Homework & Assignments", hash: "homework", icon: BookOpen, module: "homework" },
      { label: "Circulars & Notices", hash: "notices", icon: Megaphone, module: "circulars" },
      { label: "Receipts", hash: "receipts", icon: Receipt, module: "fees" },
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
