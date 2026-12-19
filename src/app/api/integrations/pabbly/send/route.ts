import { getSeed } from "@/data/mockSchoolData";
import { audit } from "@/server/audit";
import { requirePerm } from "@/server/permissions";
import { HttpError, clientIp, json, readJson, requireSession, route, str } from "@/server/http";
import { hit } from "@/server/rateLimit";
import { buildPayload, sampleStudentPayload, sendToPabbly } from "@/server/pabbly";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Fee recovery: sends defaulters to Pabbly, either as WhatsApp/SMS reminders
 * (fee_defaulter) or as AI voice-call jobs (voice_call_reminder). Student and
 * parent details are looked up on the server; the client sends only IDs and
 * the demo amounts it shows.
 */
export const POST = route(async (req: Request) => {
  const { user } = await requireSession(["admin", "superadmin", "trustee"]);
  await requirePerm(user.role, "automations", "create");
  const b = await readJson<{ mode?: unknown; items?: unknown }>(req, 16 * 1024);
  const mode = str(b.mode, 10);
  if (mode !== "message" && mode !== "voice") throw new HttpError(422, "Choose message or voice");
  if (!Array.isArray(b.items) || b.items.length === 0 || b.items.length > 50) throw new HttpError(422, "Send between 1 and 50 students");

  const known = new Set(getSeed().students.map((s) => s.id));
  // Students imported by CSV live only in the browser demo store, so the server skips them.
  const rows = b.items.map((raw) => (raw ?? {}) as Record<string, unknown>).filter((it) => known.has(str(it.studentId, 20)));
  if (!rows.length) throw new HttpError(422, "None of these students are in the school records");
  const items = rows.map((it) => {
    const studentId = str(it.studentId, 20);
    const amount = Number(it.amount);
    const daysOverdue = Number(it.daysOverdue);
    if (!Number.isFinite(amount) || amount <= 0 || amount > 500000) throw new HttpError(422, "Invalid amount");
    if (!Number.isInteger(daysOverdue) || daysOverdue < 0 || daysOverdue > 400) throw new HttpError(422, "Invalid days overdue");
    return { studentId, amount: Math.round(amount), daysOverdue };
  });

  const lim = await hit(`rl:pabbly:send:${user.id}`, 10, 3600);
  if (!lim.ok) throw new HttpError(429, "Too many sends this hour. Try again later.");

  const event = mode === "voice" ? "voice_call_reminder" : "fee_defaulter";
  const payload = buildPayload(event, {
    count: items.length,
    total_due: items.reduce((a, i) => a + i.amount, 0),
    students: items.map((i) => ({
      ...sampleStudentPayload(i.studentId),
      amount_due: i.amount,
      days_overdue: i.daysOverdue,
      ...(mode === "voice"
        ? { call_language: "hi-IN", call_script: "fee_reminder_soft", retry_if_no_answer: true }
        : { channels: ["whatsapp", "sms"], template: "fee_reminder_v1" }),
    })),
  });

  const r = await sendToPabbly(event, payload);
  await audit("integration.sent", user.id, clientIp(), `pabbly ${event} n=${items.length} ${r.status}`);
  if (r.status === 0) throw new HttpError(409, "Connect and switch on this Pabbly event in Automations first.");
  return json({ ok: r.ok, status: r.status, sent: items.length });
});
