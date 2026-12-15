import "server-only";
import { headers } from "next/headers";
import { NextResponse } from "next/server";
import type { AppRole } from "@/lib/security/rbac";
import { audit } from "./audit";
import { ConfigError, config } from "./env";
import { readSession, type SessionPayload } from "./session";
import type { User } from "./users";

export class HttpError extends Error {
  constructor(
    public status: number,
    public publicMessage: string,
    public extra?: Record<string, unknown>,
  ) {
    super(publicMessage);
  }
}

export function json(data: unknown, status = 200, init?: { retryAfter?: number }) {
  const res = NextResponse.json(data, { status });
  res.headers.set("Cache-Control", "no-store");
  if (init?.retryAfter) res.headers.set("Retry-After", String(init.retryAfter));
  return res;
}

/** Client IP. X-Forwarded-For is trusted only behind Vercel / a configured proxy. */
export function clientIp(): string {
  const h = headers();
  if (config.trustProxy) {
    const xff = h.get("x-forwarded-for");
    if (xff) return xff.split(",")[0]!.trim().slice(0, 64);
    const real = h.get("x-real-ip");
    if (real) return real.slice(0, 64);
  }
  return "local";
}

/** JSON body with a size cap and content-type check (blocks form-post CSRF and oversized payloads). */
export async function readJson<T = Record<string, unknown>>(req: Request, maxBytes = 8 * 1024): Promise<T> {
  const type = req.headers.get("content-type") ?? "";
  if (!type.toLowerCase().startsWith("application/json")) throw new HttpError(415, "Expected application/json");
  const len = Number(req.headers.get("content-length") ?? 0);
  if (len > maxBytes) throw new HttpError(413, "Request too large");
  const text = await req.text();
  if (text.length > maxBytes) throw new HttpError(413, "Request too large");
  try {
    const v = JSON.parse(text) as unknown;
    if (!v || typeof v !== "object" || Array.isArray(v)) throw new Error();
    return v as T;
  } catch {
    throw new HttpError(400, "Invalid JSON");
  }
}

export function str(v: unknown, max = 200): string {
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

export async function requireSession(roles?: AppRole[]): Promise<{ user: User; session: SessionPayload }> {
  const s = await readSession();
  if (!s) throw new HttpError(401, "Please sign in again");
  if (roles && !roles.includes(s.user.role)) {
    await audit("access.denied", s.user.id, clientIp(), `role ${s.user.role} -> needs ${roles.join("|")}`);
    throw new HttpError(403, "You do not have access to this");
  }
  return s;
}

/** Wraps a route handler: maps known errors to safe messages, hides stack traces. */
export function route<A extends unknown[]>(handler: (...args: A) => Promise<Response>) {
  return async (...args: A): Promise<Response> => {
    try {
      return await handler(...args);
    } catch (e) {
      if (e instanceof HttpError) return json({ error: e.publicMessage, ...e.extra }, e.status);
      if (e instanceof ConfigError) {
        console.error("[vidyaflow] configuration error:", e.message);
        return json({ error: config.isProd ? "Service is not configured yet. Please contact the school office." : e.message }, 503);
      }
      console.error("[vidyaflow] unhandled error:", e instanceof Error ? e.name : "unknown");
      return json({ error: "Something went wrong. Please try again." }, 500);
    }
  };
}
