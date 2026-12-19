import "server-only";
import { audit, maskMobile } from "./audit";
import { generateOtp, hashOtp, randomId, safeEqual } from "./crypto";
import { config } from "./env";
import { deliveryTarget, getOtpProvider } from "./otpProviders";
import { hit } from "./rateLimit";
import { getJSON, getStore, setJSON } from "./store";

export type OtpPurpose = "login" | "activate" | "consent" | "gatepass";

interface Challenge {
  id: string;
  purpose: OtpPurpose;
  /** What the challenge proves, e.g. a user id, or "gatepass:<studentId>". */
  subject: string;
  mobile: string;
  hash: string;
  attempts: number;
  createdAt: number;
  /** Extra data bound to the challenge (never the code). */
  meta?: Record<string, string>;
}

const key = (id: string) => `otp:${id}`;

export type SendResult =
  | { ok: true; challengeId: string; masked: string }
  | { ok: false; error: "rate_limited"; retryAfterSec: number }
  | { ok: false; error: "delivery_failed" };

/** Showcase links have no SMS provider: say so plainly instead of a generic failure. */
export const SHOWCASE_NO_SMS = "This demo link cannot send SMS codes. Please sign in with a demo login and the demo password shared by TeamWork.";

/**
 * Creates a challenge, stores only an HMAC of the code, and delivers it.
 * Limits: 1 send / 45 s and 5 sends / hour per subject, 20 sends / hour per IP.
 */
export async function sendOtp(
  purpose: OtpPurpose,
  subject: string,
  mobile: string,
  ip: string,
  meta?: Record<string, string>,
): Promise<SendResult> {
  const cool = await hit(`rl:otp:cool:${purpose}:${subject}`, 1, 45);
  if (!cool.ok) return { ok: false, error: "rate_limited", retryAfterSec: cool.retryAfterSec };
  const hourly = await hit(`rl:otp:hour:${purpose}:${subject}`, 5, 3600);
  if (!hourly.ok) return { ok: false, error: "rate_limited", retryAfterSec: hourly.retryAfterSec };
  const perIp = await hit(`rl:otp:ip:${ip}`, 20, 3600);
  if (!perIp.ok) {
    await audit("ratelimit.hit", subject, ip, "otp send per-IP");
    return { ok: false, error: "rate_limited", retryAfterSec: perIp.retryAfterSec };
  }

  const id = randomId("OTP", 16);
  const code = generateOtp();
  const challenge: Challenge = {
    id,
    purpose,
    subject,
    mobile,
    hash: hashOtp(id, code),
    attempts: 0,
    createdAt: Date.now(),
    meta,
  };
  await setJSON(key(id), challenge, config.otpTtlSec);
  try {
    await getOtpProvider().send(deliveryTarget(mobile), code, purpose);
  } catch {
    await getStore().del(key(id));
    await audit("otp.delivery_failed", subject, ip, `${purpose} to ${maskMobile(mobile)}`);
    return { ok: false, error: "delivery_failed" };
  }
  await audit("otp.sent", subject, ip, `${purpose} to ${maskMobile(mobile)}`);
  return { ok: true, challengeId: id, masked: `+91 ${mobile.slice(0, 2)}XXX XX${mobile.slice(7)}` };
}

export type VerifyResult =
  | { ok: true; subject: string; meta?: Record<string, string> }
  | { ok: false; error: "expired" | "invalid" | "exhausted"; attemptsLeft?: number };

/** Constant-time check; the challenge is deleted on success or after the last allowed attempt. */
export async function verifyOtp(challengeId: string, purpose: OtpPurpose, code: string, ip: string): Promise<VerifyResult> {
  if (!/^OTP-[A-Z0-9]{16}$/.test(challengeId)) return { ok: false, error: "expired" };
  const c = await getJSON<Challenge>(key(challengeId));
  if (!c || c.purpose !== purpose) return { ok: false, error: "expired" };
  // Atomic attempt counter: parallel guesses cannot share one "attempt".
  const n = await getStore().incr(`otp:att:${c.id}`, config.otpTtlSec);
  if (n > config.otpMaxAttempts) {
    await getStore().del(key(c.id));
    await audit("otp.exhausted", c.subject, ip, purpose);
    return { ok: false, error: "exhausted" };
  }
  const clean = code.replace(/\D/g, "");
  const match = clean.length === 6 && safeEqual(hashOtp(c.id, clean), c.hash);
  if (match) {
    await getStore().del(key(c.id));
    await audit("otp.verified", c.subject, ip, purpose);
    return { ok: true, subject: c.subject, meta: c.meta };
  }
  c.attempts = n;
  if (n >= config.otpMaxAttempts) {
    await getStore().del(key(c.id));
    await audit("otp.exhausted", c.subject, ip, purpose);
    return { ok: false, error: "exhausted" };
  }
  await audit("otp.failed", c.subject, ip, `${purpose} attempt ${n}`);
  return { ok: false, error: "invalid", attemptsLeft: config.otpMaxAttempts - n };
}
