import { HttpError, clientIp, json, readJson, requireSession, route, str } from "@/server/http";
import { verifyOtp } from "@/server/otp";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const POST = route(async (req: Request) => {
  const { user } = await requireSession(["teacher", "superadmin"]);
  const b = await readJson(req);
  const studentId = str(b.studentId, 20);
  const res = await verifyOtp(str(b.challengeId, 30), "gatepass", str(b.code, 12), clientIp());
  if (!res.ok) {
    if (res.error === "invalid") return json({ error: "OTP does not match. Do not release the student." }, 400);
    return json({ error: "Code expired. Send a new one.", restart: true }, 401);
  }
  if (res.subject !== `gatepass:${studentId}` || res.meta?.staff !== user.id) throw new HttpError(403, "Not allowed");
  return json({ ok: true, verifiedAt: new Date().toISOString() });
});
