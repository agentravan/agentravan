import { audit } from "@/server/audit";
import { requirePerm } from "@/server/permissions";
import { HttpError, clientIp, json, readJson, requireSession, route, str } from "@/server/http";
import { PABBLY_EVENTS, PABBLY_EVENT_LABEL, getPabbly, isPabblyEvent, maskUrl, savePabbly, validPabblyUrl } from "@/server/pabbly";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Webhook hub: list events and their (masked) Pabbly Connect URLs. */
export const GET = route(async () => {
  const { user } = await requireSession(["admin", "superadmin", "trustee"]);
  await requirePerm(user.role, "automations", "view");
  const cfg = await getPabbly();
  return json({
    events: PABBLY_EVENTS.map((e) => {
      const h = cfg[e];
      return {
        event: e,
        label: PABBLY_EVENT_LABEL[e],
        connected: Boolean(h?.url),
        enabled: Boolean(h?.enabled),
        url: h?.url ? maskUrl(h.url) : "",
        lastStatus: h?.lastStatus ?? null,
        lastSentAt: h?.lastSentAt ?? null,
      };
    }),
  });
});

/** Save, enable, disable or remove one event's webhook URL. */
export const POST = route(async (req: Request) => {
  const { user } = await requireSession(["admin", "superadmin"]);
  await requirePerm(user.role, "automations", "edit");
  const b = await readJson(req);
  const event = str(b.event, 40);
  const action = str(b.action, 10) || "save";
  if (!isPabblyEvent(event)) throw new HttpError(422, "Unknown event");
  // Work on what is saved; an event using the env default is saved on first change.
  const cfg = await getPabbly();

  if (action === "save") {
    const url = validPabblyUrl(str(b.url, 500));
    if (!url) throw new HttpError(422, "Paste the HTTPS webhook URL from Pabbly Connect (it ends in pabbly.com/…)");
    cfg[event] = { url, enabled: true, updatedAt: new Date().toISOString(), updatedBy: user.id };
  } else if (action === "enable" || action === "disable") {
    if (!cfg[event]) throw new HttpError(409, "Connect a webhook URL first");
    cfg[event] = { ...cfg[event]!, enabled: action === "enable", updatedAt: new Date().toISOString(), updatedBy: user.id };
  } else if (action === "remove") {
    delete cfg[event];
  } else throw new HttpError(400, "Unknown action");

  await savePabbly(cfg);
  await audit("integration.updated", user.id, clientIp(), `pabbly ${event} ${action}`);
  return json({ ok: true });
});
