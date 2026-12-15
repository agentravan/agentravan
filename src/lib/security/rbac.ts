/**
 * Single source of truth for roles and which panel / API each role may use.
 * Imported by Edge middleware, route handlers and UI. Contains no secrets.
 */

export const ROLES = ["superadmin", "trustee", "admin", "teacher", "driver", "parent"] as const;
export type AppRole = (typeof ROLES)[number];

export const ROLE_LABEL: Record<AppRole, string> = {
  superadmin: "Super Admin",
  trustee: "Principal / Trustee",
  admin: "School Admin / Accountant",
  teacher: "Teacher / Staff",
  driver: "Driver / Transport",
  parent: "Parent",
};

export const ROLE_HOME: Record<AppRole, string> = {
  superadmin: "/dashboard/superadmin",
  trustee: "/dashboard/trustee",
  admin: "/dashboard/admin",
  teacher: "/dashboard/teacher",
  driver: "/dashboard/driver",
  parent: "/dashboard/parent",
};

/** Panel route prefix -> roles allowed. Super Admin can open every staff panel (not the parent portal). */
export const PANEL_ACCESS: { prefix: string; roles: AppRole[] }[] = [
  { prefix: "/dashboard/superadmin", roles: ["superadmin"] },
  { prefix: "/dashboard/trustee", roles: ["trustee", "superadmin"] },
  { prefix: "/dashboard/admin", roles: ["admin", "superadmin"] },
  { prefix: "/dashboard/teacher", roles: ["teacher", "superadmin"] },
  { prefix: "/dashboard/driver", roles: ["driver", "superadmin"] },
  { prefix: "/dashboard/parent", roles: ["parent"] },
];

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
