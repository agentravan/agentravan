import "server-only";
import { cookies } from "next/headers";
import type { AppRole } from "@/lib/security/rbac";
import { signToken, verifyToken } from "@/lib/security/token";
import { randomId } from "./crypto";
import { config, sessionSecret } from "./env";
import { getStore } from "./store";
import { getUser, type User } from "./users";

export const COOKIE = {
  session: "vf_session",
  device: "vf_device",
  pending: "vf_pending",
  activate: "vf_activate",
} as const;

export interface SessionPayload {
  sid: string;
  uid: string;
  role: AppRole;
  ver: number;
  studentId?: string;
  exp: number;
}

interface DevicePayload {
  uid: string;
  did: string;
  ver: number;
  verifiedAt: number;
  exp: number;
}

export interface PendingPayload {
  cid: string; // OTP challenge id
  uid: string;
  purpose: "login" | "activate";
  exp: number;
}

const base = () => ({
  httpOnly: true,
  secure: config.isProd,
  sameSite: "lax" as const,
  path: "/",
});

export async function createSession(user: User) {
  const sid = randomId("SID", 20);
  const ttlSec = config.sessionHours * 3600;
  await getStore().set(`sess:${sid}`, user.id, ttlSec);
  const payload: SessionPayload = {
    sid,
    uid: user.id,
    role: user.role,
    ver: user.tokenVersion,
    studentId: user.studentId,
    exp: Date.now() + ttlSec * 1000,
  };
  cookies().set(COOKIE.session, await signToken(payload, sessionSecret(), "session"), { ...base(), maxAge: ttlSec });
}

export async function readSession(): Promise<{ session: SessionPayload; user: User } | null> {
  const session = await verifyToken<SessionPayload>(cookies().get(COOKIE.session)?.value, sessionSecret(), "session");
  if (!session) return null;
  // Server-side checks the cookie alone cannot prove: not logged out, not revoked, account still active.
  // Showcase deployments keep state per serverless instance, so the signed cookie is the session.
  if (!config.showcase) {
    const uid = await getStore().get(`sess:${session.sid}`);
    if (uid !== session.uid) return null;
  }
  const user = await getUser(session.uid);
  if (!user || user.status !== "active" || user.tokenVersion !== session.ver || user.role !== session.role) return null;
  return { session, user };
}

export async function destroySession() {
  const session = await verifyToken<SessionPayload>(cookies().get(COOKIE.session)?.value, sessionSecret(), "session");
  if (session) await getStore().del(`sess:${session.sid}`);
  cookies().set(COOKIE.session, "", { ...base(), maxAge: 0 });
}

/* ---------- weekly device trust ---------- */

export async function trustDevice(user: User) {
  const days = config.otpReverifyDays;
  const now = Date.now();
  const payload: DevicePayload = { uid: user.id, did: randomId("DEV", 12), ver: user.tokenVersion, verifiedAt: now, exp: now + days * 86_400_000 };
  cookies().set(COOKIE.device, await signToken(payload, sessionSecret(), "device"), { ...base(), maxAge: days * 86_400 });
}

/** True if this browser passed OTP for this user within OTP_REVERIFY_DAYS (and nothing was revoked since). */
export async function deviceIsTrusted(user: User): Promise<boolean> {
  const d = await verifyToken<DevicePayload>(cookies().get(COOKIE.device)?.value, sessionSecret(), "device");
  return Boolean(d && d.uid === user.id && d.ver === user.tokenVersion && Date.now() - d.verifiedAt < config.otpReverifyDays * 86_400_000);
}

/* ---------- short-lived step cookies ---------- */

export async function setPending(p: Omit<PendingPayload, "exp">) {
  const exp = Date.now() + config.otpTtlSec * 1000;
  cookies().set(COOKIE.pending, await signToken({ ...p, exp }, sessionSecret(), "pending"), {
    ...base(),
    path: "/api/auth",
    maxAge: config.otpTtlSec,
  });
}

export async function readPending(): Promise<PendingPayload | null> {
  return verifyToken<PendingPayload>(cookies().get(COOKIE.pending)?.value, sessionSecret(), "pending");
}

export function clearPending() {
  cookies().set(COOKIE.pending, "", { ...base(), path: "/api/auth", maxAge: 0 });
}

export async function setActivation(uid: string) {
  cookies().set(COOKIE.activate, await signToken({ uid, exp: Date.now() + 600_000 }, sessionSecret(), "activate"), {
    ...base(),
    path: "/api/auth",
    maxAge: 600,
  });
}

export async function readActivation(): Promise<{ uid: string } | null> {
  return verifyToken<{ uid: string; exp: number }>(cookies().get(COOKIE.activate)?.value, sessionSecret(), "activate");
}

export function clearActivation() {
  cookies().set(COOKIE.activate, "", { ...base(), path: "/api/auth", maxAge: 0 });
}
