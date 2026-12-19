import { ROLE_HOME, isRole } from "@/lib/security/rbac";
import { audit } from "@/server/audit";
import { config } from "@/server/env";
import { HttpError, clientIp, json, readJson, requireSession, route, str } from "@/server/http";
import { hit } from "@/server/rateLimit";
import { createSession, destroySession } from "@/server/session";
import { listUsers } from "@/server/users";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Showcase-only role switcher. A signed-in demo visitor can jump to another
 * seeded demo account. All seeded accounts already share one demo password, so
 * this grants nothing a visitor could not do from the login page. It is off
 * everywhere except SHOWCASE_MODE + DEMO_MODE, and never reaches accounts
 * that people created themselves.
 */
export const POST = route(async (req: Request) => {
  if (!config.showcase) throw new HttpError(404, "Not found");
  const { user } = await requireSession();
  // Accounts that visitors create themselves cannot jump into the seeded demo accounts.
  if (!user.id.startsWith("USR-DEMO-")) throw new HttpError(403, "Sign out and log in with a demo ID to switch roles");
  const b = await readJson(req);
  const role = str(b.role, 20);
  if (!isRole(role)) throw new HttpError(422, "Choose a role");
  const lim = await hit(`rl:demoswitch:${user.id}`, 60, 3600);
  if (!lim.ok) throw new HttpError(429, "Too many switches. Try again later.");

  const target = (await listUsers()).find((u) => u.role === role && u.id.startsWith("USR-DEMO-") && u.status === "active");
  if (!target)
    throw new HttpError(404, "Demo account not found");

  await destroySession();
  await createSession(target);
  await audit("demo.switch", user.id, clientIp(), `to ${target.id}`);
  return json({ home: ROLE_HOME[target.role] });
});
