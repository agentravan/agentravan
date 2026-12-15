import { audit } from "@/server/audit";
import { HttpError, clientIp, json, readJson, requireSession, route, str } from "@/server/http";
import { getUser, saveUser, toPublic } from "@/server/users";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** disable | enable | revoke (sign out everywhere) | reset (force OTP re-activation) */
export const PATCH = route(async (req: Request, { params }: { params: { id: string } }) => {
  const { user: actor } = await requireSession(["superadmin"]);
  const b = await readJson(req);
  const action = str(b.action, 10);
  const target = await getUser(params.id);
  if (!target) throw new HttpError(404, "User not found");
  if (target.role === "superadmin") throw new HttpError(403, "Super Admin accounts are managed through environment variables");
  if (target.id === actor.id) throw new HttpError(403, "You cannot change your own account here");

  switch (action) {
    case "disable":
      target.status = "disabled";
      target.tokenVersion += 1;
      break;
    case "enable":
      if (target.status !== "disabled") throw new HttpError(409, "Account is not disabled");
      target.status = target.passwordHash ? "active" : "pending_activation";
      break;
    case "revoke":
      target.tokenVersion += 1;
      break;
    case "reset":
      target.passwordHash = undefined;
      target.status = "pending_activation";
      target.tokenVersion += 1;
      break;
    default:
      throw new HttpError(400, "Unknown action");
  }
  await saveUser(target);
  await audit("user.updated", actor.id, clientIp(), `${target.id} ${action}`);
  return json({ user: toPublic(target) });
});
