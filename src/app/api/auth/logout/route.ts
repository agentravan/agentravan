import { audit } from "@/server/audit";
import { clientIp, json, route } from "@/server/http";
import { destroySession, readSession } from "@/server/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const POST = route(async () => {
  const s = await readSession();
  await destroySession();
  if (s) await audit("session.logout", s.user.id, clientIp());
  return json({ ok: true });
});
