import { Building2, Calculator, GraduationCap, Users } from "lucide-react";
import type { Role } from "@/data/types";

export const ROLES: {
  role: Role;
  title: string;
  short: string;
  person: string;
  blurb: string;
  href: string;
  icon: typeof Building2;
}[] = [
  {
    role: "trustee",
    title: "Trustee / Principal",
    short: "Trustee",
    person: "Shri Anil Khandelwal",
    blurb: "Cash flow, defaulters, private expense control",
    href: "/dashboard/trustee",
    icon: Building2,
  },
  {
    role: "admin",
    title: "School Admin / Accountant",
    short: "Admin",
    person: "Pradeep Joshi",
    blurb: "Fee Autopilot, CSV import, Tally XML",
    href: "/dashboard/admin",
    icon: Calculator,
  },
  {
    role: "teacher",
    title: "Teacher / Staff",
    short: "Teacher",
    person: "Mrs. Kavita Malviya · 8-B",
    blurb: "30-second attendance, homework, gate pass",
    href: "/dashboard/teacher",
    icon: GraduationCap,
  },
  {
    role: "parent",
    title: "Parent",
    short: "Parent",
    person: "Rajesh Sharma (Aarav, 8-B)",
    blurb: "1-tap UPI fee, safety timeline, consent",
    href: "/dashboard/parent",
    icon: Users,
  },
];
