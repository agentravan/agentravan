import { HttpError, clientIp, json, readJson, requireSession, route } from "@/server/http";
import { SHOWCASE_NO_SMS, sendOtp } from "@/server/otp";
import { config } from "@/server/env";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Parent changes photo/media consent: confirm with an OTP to their own registered mobile. */
export const POST = route(async (req: Request) => {
  const { user } = await requireSession(["parent"]);
  const b = await readJson(req);
  if (typeof b.media !== "boolean") throw new HttpError(400, "Missing consent choice");
  const sent = await sendOtp("consent", user.id, user.mobile, clientIp(), { media: String(b.media), studentId: user.studentId ?? "" });
  if (!sent.ok) {
    if (sent.error === "rate_limited") return json({ error: "Please wait before requesting another code." }, 429, { retryAfter: sent.retryAfterSec });
    return json({ error: config.showcase ? SHOWCASE_NO_SMS : "Could not send the code. Please try again." }, 502);
  }
  return json({ challengeId: sent.challengeId, masked: sent.masked });
});
