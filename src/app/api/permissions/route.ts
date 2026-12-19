import { ACTIONS, MODULES, ROLES, isAction, isModule, isRole, permsFor, type Matrix, type PermAction } from "@/lib/security/rbac";
import { audit } from "@/server/audit";
import { HttpError, clientIp, json, readJson, requireSession, route } from "@/server/http";
import { getMatrix, saveMatrix } from "@/server/permissions";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Super Admin gets the full matrix; everyone else gets only their own role's row. */
export const GET = route(async () => {
  const { user } = await requireSession();
  const matrix = await getMatrix();
  if (user.role === "superadmin") return json({ matrix });
  const own = Object.fromEntries(MODULES.map((m) => [m.key, permsFor(matrix, user.role, m.key)]));
  return json({ matrix: { [user.role]: own } });
});

/** Replace the matrix. The Super Admin row is fixed (always full access). */
export const POST = route(async (req: Request) => {
  const { user } = await requireSession(["superadmin"]);
  const b = await readJson<{ matrix?: unknown }>(req, 16 * 1024);
  if (!b.matrix || typeof b.matrix !== "object") throw new HttpError(422, "Send a matrix");
  const clean: Matrix = {};
  for (const [role, row] of Object.entries(b.matrix as Record<string, unknown>)) {
    if (!isRole(role) || role === "superadmin" || !row || typeof row !== "object") continue;
    const out: Record<string, PermAction[]> = {};
    for (const [mod, acts] of Object.entries(row as Record<string, unknown>)) {
      if (!isModule(mod) || !Array.isArray(acts)) continue;
      const set = new Set(acts.filter(isAction));
      // Any write or approval implies being able to see the module.
      if (set.size) set.add("view");
      out[mod] = ACTIONS.filter((a) => set.has(a));
    }
    clean[role] = out;
  }
  if (!ROLES.some((r) => r !== "superadmin" && clean[r])) throw new HttpError(422, "Matrix is empty");
  await saveMatrix(clean);
  await audit("permissions.updated", user.id, clientIp(), `roles=${Object.keys(clean).length}`);
  return json({ matrix: await getMatrix() });
});
