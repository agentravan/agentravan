import "server-only";

/**
 * Server-only configuration. Every secret comes from environment variables.
 * Nothing here may be imported by a client component (enforced by "server-only").
 * Never prefix a secret with NEXT_PUBLIC_: those values are shipped to browsers.
 */

const isProd = process.env.NODE_ENV === "production";
const onVercel = Boolean(process.env.VERCEL);

function num(name: string, fallback: number, min: number, max: number): number {
  const raw = process.env[name];
  const v = raw === undefined ? fallback : Number(raw);
  if (!Number.isFinite(v) || v < min || v > max) throw new ConfigError(`${name} must be a number between ${min} and ${max}`);
  return v;
}

export class ConfigError extends Error {}

let cachedSecret: string | null = null;

/**
 * HMAC key for sessions, OTP hashing and signed cookies. Required in every
 * environment (the Edge middleware and the Node routes must share it), and
 * fails closed when missing.
 */
export function sessionSecret(): string {
  if (cachedSecret) return cachedSecret;
  const s = process.env.SESSION_SECRET ?? "";
  if (s.length < 32) throw new ConfigError("SESSION_SECRET is missing or shorter than 32 characters");
  return (cachedSecret = s);
}

export const config = {
  isProd,
  onVercel,
  appUrl: process.env.APP_URL ?? "",
  /** Re-verify OTP on each device every N days. */
  otpReverifyDays: num("OTP_REVERIFY_DAYS", 7, 1, 30),
  otpTtlSec: num("OTP_TTL_SECONDS", 300, 60, 900),
  otpMaxAttempts: num("OTP_MAX_ATTEMPTS", 5, 3, 10),
  sessionHours: num("SESSION_HOURS", 12, 1, 72),
  loginMaxFailures: num("LOGIN_MAX_FAILURES", 5, 3, 20),
  lockoutMinutes: num("LOCKOUT_MINUTES", 15, 5, 1440),
  /** DEMO_MODE: synthetic data; every SMS is redirected to OTP_REDIRECT_TO so no real family is texted. */
  demoMode: process.env.DEMO_MODE === "true",
  otpRedirectTo: (process.env.OTP_REDIRECT_TO ?? "").replace(/\D/g, "").slice(-10),
  otpProvider: (process.env.OTP_PROVIDER ?? (isProd ? "" : "console")).toLowerCase(),
  /** Console OTP printing is allowed only off Vercel and only when explicitly enabled outside dev. */
  consoleOtpAllowed: !onVercel && (!isProd || process.env.ALLOW_CONSOLE_OTP === "true"),
  superAdmin: {
    loginId: (process.env.SUPERADMIN_LOGIN_ID ?? "").trim(),
    mobile: (process.env.SUPERADMIN_MOBILE ?? "").replace(/\D/g, "").slice(-10),
    name: process.env.SUPERADMIN_NAME ?? "Super Admin",
    /** Optional scrypt hash from `npm run hash-password`. If absent, the Super Admin activates by OTP. */
    passwordHash: process.env.SUPERADMIN_PASSWORD_HASH ?? "",
  },
  demoSeedUsers: process.env.DEMO_SEED_USERS === "true" || process.env.SHOWCASE_MODE === "true",
  /**
   * SHOWCASE_MODE (requires DEMO_MODE): a public stakeholder demo link without
   * SMS keys or Redis. Demo accounts sign in with one shared demo password
   * (scrypt hash in SHOWCASE_PASSWORD_HASH), the weekly OTP step is skipped
   * because no SMS provider exists, and state lives per serverless instance.
   * Never enable it on a deployment with real data.
   */
  showcase: process.env.SHOWCASE_MODE === "true" && process.env.DEMO_MODE === "true",
  showcasePasswordHash: process.env.SHOWCASE_PASSWORD_HASH ?? "",
  demoUserMobile: (process.env.DEMO_USER_MOBILE ?? "").replace(/\D/g, "").slice(-10),
  /** Trust X-Forwarded-For only behind a known proxy (Vercel sets it). */
  trustProxy: onVercel || process.env.TRUST_PROXY === "true",
};
