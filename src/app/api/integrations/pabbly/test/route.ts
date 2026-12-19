import { audit } from "@/server/audit";
import { requirePerm } from "@/server/permissions";
import { HttpError, clientIp, json, readJson, requireSession, route, str } from "@/server/http";
import { hit } from "@/server/rateLimit";
import { buildPayload, isPabblyEvent, sampleStudentPayload, sendToPabbly } from "@/server/pabbly";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Sends a sample payload so the school can map fields inside Pabbly. */
export const POST = route(async (req: Request) => {
  const { user } = await requireSession(["admin", "superadmin"]);
  await requirePerm(user.role, "automations", "edit");
  const b = await readJson(req);
  const event = str(b.event, 40);
  if (!isPabblyEvent(event)) throw new HttpError(422, "Unknown event");
  const lim = await hit(`rl:pabbly:test:${user.id}`, 20, 3600);
  if (!lim.ok) throw new HttpError(429, "Too many test pings. Try again later.");
  const r = await sendToPabbly(event, buildPayload(event, { test: true, ...sampleStudentPayload(), amount_due: 18500, due_date: "15/10/2026" }));
  await audit("integration.sent", user.id, clientIp(), `pabbly ${event} test ${r.status}`);
  if (r.status === 0) throw new HttpError(502, "Pabbly did not answer. Check the webhook URL and that the workflow is on.");
  return json({ ok: r.ok, status: r.status });
});
