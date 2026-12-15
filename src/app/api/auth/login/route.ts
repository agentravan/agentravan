import { audit } from "@/server/audit";
import { isLocked, finishLogin, lockKey } from "@/server/authFlow";
import { verifyPassword } from "@/server/crypto";
import { config } from "@/server/env";
import { HttpError, clientIp, json, readJson, route, str } from "@/server/http";
import { sendOtp } from "@/server/otp";
import { hit, reset } from "@/server/rateLimit";
import { deviceIsTrusted, setPending } from "@/server/session";
import { getStore } from "@/server/store";
import { findByLoginOrMobile } from "@/server/users";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const GENERIC = "Invalid ID or password";

export const POST = route(async (req: Request) => {
  const ip = clientIp();
  const body = await readJson(req);
  const identifier = str(body.identifier, 64);
  const password = typeof body.password === "string" ? body.password.slice(0, 128) : "";
  if (!identifier || !password) throw new HttpError(400, "Enter your ID and password");

  const ipLimit = await hit(`rl:login:ip:${ip}`, 30, 900);
  if (!ipLimit.ok) {
    await audit("ratelimit.hit", "anonymous", ip, "login per-IP");
    return json({ error: "Too many attempts from this network. Try again later." }, 429, { retryAfter: ipLimit.retryAfterSec });
  }

  // Lockout is keyed by the identifier, so it applies whether or not the account exists.
  const locked = await isLocked(identifier);
  if (locked) {
    return json({ error: `Too many failed attempts. Try again in ${Math.ceil(locked / 60)} min.` }, 423, { retryAfter: locked });
  }

  const user = await findByLoginOrMobile(identifier);
  const ok = await verifyPassword(password, user?.passwordHash);
  if (!user || !ok || user.status !== "active") {
    const fails = await hit(`rl:loginfail:${identifier.toLowerCase()}`, config.loginMaxFailures - 1, config.lockoutMinutes * 60);
    if (!fails.ok) {
      await getStore().set(await lockKey(identifier), "1", config.lockoutMinutes * 60);
      await audit("login.locked", user?.id ?? "anonymous", ip, "identifier locked");
    } else {
      await audit("login.failure", user?.id ?? "anonymous", ip, user ? `status ${user.status}` : "unknown id");
    }
    return json({ error: GENERIC, activationHint: true }, 401);
  }
  await reset(`rl:loginfail:${identifier.toLowerCase()}`);

  // Weekly OTP: skip only if this browser verified an OTP for this user within OTP_REVERIFY_DAYS.
  // Showcase links have no SMS provider, so the OTP step is disabled there (and shown in the UI).
  if (config.showcase || (await deviceIsTrusted(user))) {
    await audit("login.success", user.id, ip, "trusted device");
    return json(await finishLogin(user));
  }

  const sent = await sendOtp("login", user.id, user.mobile, ip);
  if (!sent.ok) {
    if (sent.error === "rate_limited")
      return json({ error: "Please wait before requesting another code." }, 429, { retryAfter: sent.retryAfterSec });
    return json({ error: "Could not send the verification code. Please try again." }, 502);
  }
  await setPending({ cid: sent.challengeId, uid: user.id, purpose: "login" });
  return json({ next: "otp", masked: sent.masked, reverifyDays: config.otpReverifyDays });
});
