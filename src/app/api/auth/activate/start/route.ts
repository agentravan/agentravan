import { startDecoy } from "@/server/authFlow";
import { HttpError, clientIp, json, readJson, route, str } from "@/server/http";
import { SHOWCASE_NO_SMS, sendOtp } from "@/server/otp";
import { config } from "@/server/env";
import { hit } from "@/server/rateLimit";
import { setPending } from "@/server/session";
import { findByLoginOrMobile } from "@/server/users";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MESSAGE = "If this ID or mobile number is registered, a 6-digit code has been sent to the registered mobile.";

/**
 * First-time activation and "forgot password". Always answers the same way,
 * whether or not the account exists, so it cannot be used to discover accounts.
 */
export const POST = route(async (req: Request) => {
  const ip = clientIp();
  const body = await readJson(req);
  const identifier = str(body.identifier, 64);
  if (identifier.length < 3) throw new HttpError(400, "Enter your login ID or registered mobile number");

  const limit = await hit(`rl:activate:ip:${ip}`, 10, 900);
  if (!limit.ok) return json({ error: "Too many requests. Try again later." }, 429, { retryAfter: limit.retryAfterSec });

  const user = await findByLoginOrMobile(identifier);
  if (!user || user.status === "disabled") {
    await startDecoy("activate");
    return json({ next: "otp", message: MESSAGE });
  }
  const sent = await sendOtp("activate", user.id, user.mobile, ip);
  if (!sent.ok) {
    if (sent.error === "rate_limited") {
      // Same shape as success: no signal about the account.
      await startDecoy("activate");
      return json({ next: "otp", message: MESSAGE });
    }
    return json({ error: config.showcase ? SHOWCASE_NO_SMS : "Could not send the code. Please try again." }, 502);
  }
  await setPending({ cid: sent.challengeId, uid: user.id, purpose: "activate" });
  return json({ next: "otp", message: MESSAGE });
});
