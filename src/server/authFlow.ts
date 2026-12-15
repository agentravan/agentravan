import "server-only";
import { ROLE_HOME } from "@/lib/security/rbac";
import { randomId } from "./crypto";
import { config } from "./env";
import { getStore, setJSON } from "./store";
import { createSession, setPending, trustDevice } from "./session";
import type { User } from "./users";

/** Response after a fully authenticated step. */
export async function finishLogin(user: User) {
  await createSession(user);
  await trustDevice(user);
  return { next: "done" as const, home: ROLE_HOME[user.role] };
}

/**
 * Decoy challenge for unknown / disabled accounts: identical response shape and
 * cookie, but nothing is delivered and no code can ever match. Prevents
 * account enumeration through the activation and reset flow.
 */
export async function startDecoy(purpose: "activate" | "login") {
  const id = randomId("OTP", 16);
  await setJSON(
    `otp:${id}`,
    { id, purpose, subject: "decoy", mobile: "", hash: randomId("X", 30), attempts: 0, createdAt: Date.now() },
    config.otpTtlSec,
  );
  await setPending({ cid: id, uid: "decoy", purpose });
}

export async function lockKey(identifier: string) {
  return `lock:${identifier.trim().toLowerCase().replace(/\s+/g, "")}`;
}

export async function isLocked(identifier: string): Promise<number> {
  const ttl = await getStore().ttl(await lockKey(identifier));
  return ttl > 0 ? ttl : 0;
}
