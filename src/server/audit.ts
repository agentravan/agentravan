import "server-only";
import { getStore } from "./store";

export type AuditEvent =
  | "login.success"
  | "login.failure"
  | "login.locked"
  | "otp.sent"
  | "otp.verified"
  | "otp.failed"
  | "otp.exhausted"
  | "otp.delivery_failed"
  | "session.logout"
  | "account.activated"
  | "account.password_reset"
  | "user.created"
  | "user.updated"
  | "registration.submitted"
  | "registration.decision"
  | "registration.provisioned"
  | "access.denied"
  | "ratelimit.hit"
  | "integration.updated"
  | "integration.sent"
  | "demo.switch"
  | "permissions.updated";

export interface AuditEntry {
  at: string;
  event: AuditEvent;
  actor: string; // user id or "anonymous"
  ip: string;
  detail: string; // never contains OTPs, passwords or full mobile numbers
}

const KEY = "audit:log";
const MAX = 2000;

export async function audit(event: AuditEvent, actor: string, ip: string, detail = "") {
  const entry: AuditEntry = { at: new Date().toISOString(), event, actor, ip: maskIp(ip), detail: detail.slice(0, 300) };
  try {
    await getStore().lpush(KEY, JSON.stringify(entry), MAX);
  } catch {
    /* audit must never break the request */
  }
}

export async function readAudit(limit = 200): Promise<AuditEntry[]> {
  const rows = await getStore().lrange(KEY, 0, Math.min(limit, MAX) - 1);
  return rows.map((r) => JSON.parse(r) as AuditEntry);
}

export function maskMobile(m: string): string {
  const d = m.replace(/\D/g, "").slice(-10);
  return d.length === 10 ? `${d.slice(0, 2)}XXXXXX${d.slice(8)}` : "unknown";
}

function maskIp(ip: string): string {
  if (ip.includes(".")) return ip.split(".").slice(0, 3).join(".") + ".x";
  if (ip.includes(":")) return ip.split(":").slice(0, 3).join(":") + "::x";
  return ip;
}
