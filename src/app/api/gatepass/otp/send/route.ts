import { getSeed } from "@/data/mockSchoolData";
import { HttpError, clientIp, json, readJson, requireSession, route, str } from "@/server/http";
import { SHOWCASE_NO_SMS, sendOtp } from "@/server/otp";
import { config } from "@/server/env";
import { hit } from "@/server/rateLimit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Early pickup: OTP goes to the guardian's mobile on file (never to the person at the gate's own phone). */
export const POST = route(async (req: Request) => {
  const { user } = await requireSession(["teacher", "superadmin"]);
  const b = await readJson(req);
  const studentId = str(b.studentId, 20);
  const student = getSeed().students.find((s) => s.id === studentId);
  if (!student) throw new HttpError(404, "Student not found");
  // Teachers act only on their own class.
  if (user.role === "teacher" && user.classKey && `${student.classLevel}-${student.section}` !== user.classKey)
    throw new HttpError(403, "This student is not in your class");
  const limit = await hit(`rl:gatepass:${user.id}`, 20, 3600);
  if (!limit.ok) return json({ error: "Too many gate-pass codes this hour." }, 429, { retryAfter: limit.retryAfterSec });
  const sent = await sendOtp("gatepass", `gatepass:${student.id}`, student.parentPhone, clientIp(), { staff: user.id });
  if (!sent.ok) {
    if (sent.error === "rate_limited") return json({ error: "Please wait before sending another code." }, 429, { retryAfter: sent.retryAfterSec });
    return json({ error: config.showcase ? SHOWCASE_NO_SMS : "Could not send the code. Please try again." }, 502);
  }
  return json({ challengeId: sent.challengeId, masked: sent.masked });
});
