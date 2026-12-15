import { HttpError, clientIp, json, readJson, requireSession, route, str } from "@/server/http";
import { verifyOtp } from "@/server/otp";
import { setJSON } from "@/server/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const POST = route(async (req: Request) => {
  const { user } = await requireSession(["parent"]);
  const b = await readJson(req);
  const res = await verifyOtp(str(b.challengeId, 30), "consent", str(b.code, 12), clientIp());
  if (!res.ok) {
    if (res.error === "invalid") return json({ error: "Incorrect code." }, 400);
    return json({ error: "This code is no longer valid. Request a new one.", restart: true }, 401);
  }
  // The challenge must belong to this parent; the choice comes from the challenge, not the request.
  if (res.subject !== user.id || res.meta?.studentId !== (user.studentId ?? "")) throw new HttpError(403, "Not allowed");
  const record = { media: res.meta?.media === "true", verifiedVia: "OTP", updatedAt: new Date().toISOString(), by: user.id };
  await setJSON(`consent:${user.studentId}`, record);
  return json({ consent: record });
});
