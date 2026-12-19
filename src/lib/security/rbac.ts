/**
 * Single source of truth for roles and which panel / API each role may use.
 * Imported by Edge middleware, route handlers and UI. Contains no secrets.
 */

export const ROLES = ["superadmin", "trustee", "admin", "teacher", "driver", "parent", "frontoffice", "librarian", "student", "warden", "hr"] as const;
export type AppRole = (typeof ROLES)[number];

export const ROLE_LABEL: Record<AppRole, string> = {
  superadmin: "Super Admin",
  trustee: "Principal / Trustee",
  admin: "School Admin / Accountant",
  teacher: "Teacher / Staff",
  driver: "Driver / Transport",
  parent: "Parent",
  frontoffice: "Front Office / Reception",
  librarian: "Librarian",
  student: "Student",
  warden: "Hostel Warden",
  hr: "HR & Payroll",
};

export const ROLE_HOME: Record<AppRole, string> = {
  superadmin: "/dashboard/superadmin",
  trustee: "/dashboard/trustee",
  admin: "/dashboard/admin",
  teacher: "/dashboard/teacher",
  driver: "/dashboard/driver",
  parent: "/dashboard/parent",
  frontoffice: "/dashboard/frontoffice",
  librarian: "/dashboard/library",
  student: "/dashboard/student",
  warden: "/dashboard/hostel",
  hr: "/dashboard/hr",
};

/** Panel route prefix -> roles allowed. Super Admin can open every staff panel (not the parent portal). */
export const PANEL_ACCESS: { prefix: string; roles: AppRole[] }[] = [
  { prefix: "/dashboard/superadmin", roles: ["superadmin"] },
  { prefix: "/dashboard/trustee", roles: ["trustee", "superadmin"] },
  { prefix: "/dashboard/admin", roles: ["admin", "superadmin"] },
  { prefix: "/dashboard/teacher", roles: ["teacher", "superadmin"] },
  { prefix: "/dashboard/driver", roles: ["driver", "superadmin"] },
  { prefix: "/dashboard/parent", roles: ["parent"] },
  { prefix: "/dashboard/frontoffice", roles: ["frontoffice", "superadmin"] },
  { prefix: "/dashboard/library", roles: ["librarian", "superadmin"] },
  { prefix: "/dashboard/student", roles: ["student"] },
  { prefix: "/dashboard/hostel", roles: ["warden", "superadmin"] },
  { prefix: "/dashboard/hr", roles: ["hr", "superadmin"] },
];

/** Roles whose account is bound to one student, fixed at provisioning. */
export const STUDENT_BOUND: AppRole[] = ["parent", "student"];

export function canOpenPath(role: AppRole, pathname: string): boolean {
  const rule = PANEL_ACCESS.find((r) => pathname === r.prefix || pathname.startsWith(`${r.prefix}/`));
  if (!rule) {
    if (pathname === "/dashboard") return true; // index redirects to the role home
    return !pathname.startsWith("/dashboard/"); // unknown dashboard routes are denied by default
  }
  return rule.roles.includes(role);
}

/** Roles that may review parent registration requests, and which approval slot they fill. */
export const APPROVER_SLOT: Partial<Record<AppRole, "principal" | "admin">> = {
  trustee: "principal",
  admin: "admin",
};

export function isRole(v: unknown): v is AppRole {
  return typeof v === "string" && (ROLES as readonly string[]).includes(v);
}

/* ------------------------------------------------------------------ */
/* Permission matrix (module x action), edited by the Super Admin       */
/* ------------------------------------------------------------------ */

export const ACTIONS = ["view", "create", "edit", "delete", "approve", "export"] as const;
export type PermAction = (typeof ACTIONS)[number];

export const MODULES = [
  { key: "students", label: "Students & admissions" },
  { key: "fees", label: "Fees & receipts" },
  { key: "attendance", label: "Attendance" },
  { key: "homework", label: "Homework & exams" },
  { key: "transport", label: "Transport & safety" },
  { key: "gatepass", label: "Gate pass & visitors" },
  { key: "library", label: "Library" },
  { key: "hostel", label: "Hostel" },
  { key: "payroll", label: "Staff, HR & payroll" },
  { key: "expenses", label: "Expenses" },
  { key: "circulars", label: "Circulars" },
  { key: "automations", label: "Automations (Pabbly)" },
  { key: "reports", label: "Reports" },
] as const;
export type ModuleKey = (typeof MODULES)[number]["key"];

export type Matrix = Partial<Record<AppRole, Partial<Record<ModuleKey, PermAction[]>>>>;

const ALL: PermAction[] = [...ACTIONS];
const RO: PermAction[] = ["view"];
const RW: PermAction[] = ["view", "create", "edit"];

/** Sensible starting matrix. The Super Admin row is fixed and cannot be edited. */
export const DEFAULT_MATRIX: Matrix = {
  trustee: {
    ...(Object.fromEntries(MODULES.map((m) => [m.key, ["view", "approve", "export"]])) as NonNullable<Matrix["trustee"]>),
    automations: ["view", "create", "approve", "export"],
  },
  admin: {
    students: ALL, fees: ALL, attendance: RO, homework: RO, transport: RW, gatepass: RW, library: RO,
    hostel: RO, payroll: RO, expenses: RW, circulars: ALL, automations: ALL, reports: ["view", "export"],
  },
  teacher: { students: RO, attendance: RW, homework: ALL, gatepass: RW, circulars: RO, library: RO },
  driver: { transport: RW, students: RO },
  parent: { fees: RO, attendance: RO, homework: RO, transport: RO, circulars: RO, library: RO },
  frontoffice: { students: RW, gatepass: ALL, circulars: RO, fees: RO },
  librarian: { library: ALL, students: RO, reports: ["view", "export"] },
  student: { homework: RO, attendance: RO, library: RO, circulars: RO },
  warden: { hostel: ALL, students: RO, attendance: RW, gatepass: RW },
  hr: { payroll: ALL, expenses: RO, reports: ["view", "export"] },
};

export function permsFor(matrix: Matrix, role: AppRole, module: ModuleKey): PermAction[] {
  if (role === "superadmin") return ALL;
  const row = matrix[role] ?? DEFAULT_MATRIX[role] ?? {};
  return row[module] ?? [];
}

export function isModule(v: unknown): v is ModuleKey {
  return typeof v === "string" && MODULES.some((m) => m.key === v);
}
export function isAction(v: unknown): v is PermAction {
  return typeof v === "string" && (ACTIONS as readonly string[]).includes(v);
}
