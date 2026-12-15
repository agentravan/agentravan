import { startDecoy } from "@/server/authFlow";
import { HttpError, clientIp, json, route } from "@/server/http";
import { SHOWCASE_NO_SMS, sendOtp } from "@/server/otp";
import { config } from "@/server/env";
import { readPending, setPending } from "@/server/session";
import { getUser } from "@/server/users";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const POST = route(async () => {
  const ip = clientIp();
  const pending = await readPending();
  if (!pending) throw new HttpError(401, "Your sign-in step expired. Please start again.");
  if (pending.uid === "decoy") {
    await startDecoy(pending.purpose);
    return json({ ok: true });
  }
  const user = await getUser(pending.uid);
  if (!user || user.status === "disabled") throw new HttpError(401, "Please start again.");
  const sent = await sendOtp(pending.purpose, user.id, user.mobile, ip);
  if (!sent.ok) {
    if (sent.error === "rate_limited")
      return json({ error: `Please wait ${sent.retryAfterSec}s before requesting another code.` }, 429, { retryAfter: sent.retryAfterSec });
    return json({ error: config.showcase ? SHOWCASE_NO_SMS : "Could not send the code. Please try again." }, 502);
  }
  await setPending({ cid: sent.challengeId, uid: user.id, purpose: pending.purpose });
  return json({ ok: true, masked: sent.masked });
});
