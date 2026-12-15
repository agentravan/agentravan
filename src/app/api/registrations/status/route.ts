import { clientIp, json, readJson, route, str } from "@/server/http";
import { hit } from "@/server/rateLimit";
import { forRequester, getRegistration } from "@/server/registrations";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Public status check. Needs the request id AND the mobile used; returns status only. */
export const POST = route(async (req: Request) => {
  const ip = clientIp();
  const limit = await hit(`rl:regstatus:ip:${ip}`, 20, 900);
  if (!limit.ok) return json({ error: "Too many checks. Try again later." }, 429, { retryAfter: limit.retryAfterSec });
  const b = await readJson(req);
  const id = str(b.id, 20).toUpperCase();
  const mobile = str(b.mobile, 20).replace(/\D/g, "").slice(-10);
  const reg = await getRegistration(id);
  if (!reg || reg.mobile !== mobile) return json({ error: "No request found for these details." }, 404);
  return json(forRequester(reg));
});
