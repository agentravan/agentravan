import { CALL_LANGS, CALL_PURPOSES } from "@/lib/callScripts";
import { getSeed } from "@/data/mockSchoolData";
import { audit } from "@/server/audit";
import { HttpError, clientIp, json, readJson, requireSession, route, str } from "@/server/http";
import { buildPayload, sampleStudentPayload, sendToPabbly } from "@/server/pabbly";
import { requirePerm } from "@/server/permissions";
import { hit } from "@/server/rateLimit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * One AI test call, to a number the signed-in staff member types and confirms
 * they may call. Sent to Pabbly's voice_call_reminder event; Pabbly's calling
 * tool places the call. Tight limits, because a real phone rings.
 */
export const POST = route(async (req: Request) => {
  const { user } = await requireSession(["admin", "superadmin", "trustee"]);
  await requirePerm(user.role, "automations", "create");
  const b = await readJson(req);

  const purpose = str(b.purpose, 30);
  const language = str(b.language, 10);
  // Pabbly places the script inside a JSON body, so keep it to one line with no quotes or backslashes.
  const script = str(b.script, 1500)
    .replace(/[\\"]/g, "'")
    .replace(/\s+/g, " ")
    .trim();
  const phone = str(b.phone, 15).replace(/\D/g, "").slice(-10);
  const studentId = str(b.studentId, 20);
  if (!CALL_PURPOSES.some((p) => p.key === purpose)) throw new HttpError(422, "Choose what the call is about");
  if (!CALL_LANGS.some((l) => l.key === language)) throw new HttpError(422, "Choose a language");
  if (script.length < 20) throw new HttpError(422, "The script is too short");
  if (!/^[6-9]\d{9}$/.test(phone)) throw new HttpError(422, "Enter a 10-digit Indian mobile number");
  if (b.consent !== true) throw new HttpError(422, "Confirm that this number agreed to a test call");
  if (studentId && !getSeed().students.some((s) => s.id === studentId)) throw new HttpError(422, "Unknown student");

  for (const [key, max, win] of [
    [`rl:testcall:u:${user.id}`, 5, 3600],
    [`rl:testcall:p:${phone}`, 3, 3600],
    ["rl:testcall:all", 40, 86400],
  ] as const) {
    if (!(await hit(key, max, win)).ok) throw new HttpError(429, "Test call limit reached. Try again later.");
  }

  const payload = buildPayload("voice_call_reminder", {
    test_call: true,
    purpose,
    call_language: language,
    to_phone: `91${phone}`,
    call_script: script,
    ...(studentId ? { student: { ...sampleStudentPayload(studentId), parent_phone: `91${phone}` } } : {}),
  });
  const r = await sendToPabbly("voice_call_reminder", payload);
  await audit("integration.sent", user.id, clientIp(), `testcall ${purpose} to ${phone.slice(0, 2)}xxxxxx${phone.slice(-2)} ${r.status}`);
  if (r.status === 0) throw new HttpError(409, "Connect the AI voice call event to Pabbly first (Automations).");
  return json({ ok: r.ok, status: r.status });
});
