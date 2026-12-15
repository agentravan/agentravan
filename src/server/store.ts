import "server-only";
import { ConfigError, config } from "./env";

/**
 * Minimal key-value store used for users, sessions, OTP challenges, rate
 * limits, registrations and the audit log.
 *
 * - Upstash Redis / Vercel KV (REST) when UPSTASH_REDIS_REST_URL + TOKEN
 *   (or KV_REST_API_URL + KV_REST_API_TOKEN) are set. Required on Vercel,
 *   because serverless instances do not share memory.
 * - In-memory map for local development and single-process demos.
 */
export interface Store {
  get(key: string): Promise<string | null>;
  set(key: string, value: string, ttlSec?: number): Promise<void>;
  /** Set only if absent. Returns true when the key was written. */
  setNX(key: string, value: string, ttlSec?: number): Promise<boolean>;
  del(key: string): Promise<void>;
  /** Atomic increment; sets the TTL on the first increment. */
  incr(key: string, ttlSec: number): Promise<number>;
  ttl(key: string): Promise<number>;
  sadd(key: string, member: string): Promise<void>;
  srem(key: string, member: string): Promise<void>;
  smembers(key: string): Promise<string[]>;
  lpush(key: string, value: string, maxLen: number): Promise<void>;
  lrange(key: string, start: number, stop: number): Promise<string[]>;
}

/* ------------------------------------------------------------------ */

type Entry = { v: unknown; exp: number | null };

class MemoryStore implements Store {
  private m = new Map<string, Entry>();

  private live(key: string): Entry | null {
    const e = this.m.get(key);
    if (!e) return null;
    if (e.exp !== null && e.exp <= Date.now()) {
      this.m.delete(key);
      return null;
    }
    return e;
  }
  async get(key: string) {
    const e = this.live(key);
    return typeof e?.v === "string" ? e.v : null;
  }
  async set(key: string, value: string, ttlSec?: number) {
    this.m.set(key, { v: value, exp: ttlSec ? Date.now() + ttlSec * 1000 : null });
  }
  async setNX(key: string, value: string, ttlSec?: number) {
    if (this.live(key)) return false;
    await this.set(key, value, ttlSec);
    return true;
  }
  async del(key: string) {
    this.m.delete(key);
  }
  async incr(key: string, ttlSec: number) {
    const e = this.live(key);
    const n = (typeof e?.v === "string" ? Number(e.v) : 0) + 1;
    this.m.set(key, { v: String(n), exp: e?.exp ?? Date.now() + ttlSec * 1000 });
    return n;
  }
  async ttl(key: string) {
    const e = this.live(key);
    if (!e) return -2;
    return e.exp === null ? -1 : Math.ceil((e.exp - Date.now()) / 1000);
  }
  async sadd(key: string, member: string) {
    const e = this.live(key);
    const set = e?.v instanceof Set ? (e.v as Set<string>) : new Set<string>();
    set.add(member);
    this.m.set(key, { v: set, exp: null });
  }
  async srem(key: string, member: string) {
    const e = this.live(key);
    if (e?.v instanceof Set) (e.v as Set<string>).delete(member);
  }
  async smembers(key: string) {
    const e = this.live(key);
    return e?.v instanceof Set ? Array.from(e.v as Set<string>) : [];
  }
  async lpush(key: string, value: string, maxLen: number) {
    const e = this.live(key);
    const list = Array.isArray(e?.v) ? (e.v as string[]) : [];
    list.unshift(value);
    if (list.length > maxLen) list.length = maxLen;
    this.m.set(key, { v: list, exp: null });
  }
  async lrange(key: string, start: number, stop: number) {
    const e = this.live(key);
    const list = Array.isArray(e?.v) ? (e.v as string[]) : [];
    return list.slice(start, stop < 0 ? undefined : stop + 1);
  }
}

/* ------------------------------------------------------------------ */

class UpstashStore implements Store {
  constructor(
    private url: string,
    private token: string,
  ) {}

  private async cmd<T = unknown>(...args: (string | number)[]): Promise<T> {
    const res = await fetch(this.url, {
      method: "POST",
      headers: { Authorization: `Bearer ${this.token}`, "Content-Type": "application/json" },
      body: JSON.stringify(args.map(String)),
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`Store error ${res.status}`);
    const data = (await res.json()) as { result?: T; error?: string };
    if (data.error) throw new Error("Store command failed");
    return data.result as T;
  }

  async get(key: string) {
    return (await this.cmd<string | null>("GET", key)) ?? null;
  }
  async set(key: string, value: string, ttlSec?: number) {
    if (ttlSec) await this.cmd("SET", key, value, "EX", ttlSec);
    else await this.cmd("SET", key, value);
  }
  async setNX(key: string, value: string, ttlSec?: number) {
    const r = ttlSec ? await this.cmd("SET", key, value, "NX", "EX", ttlSec) : await this.cmd("SET", key, value, "NX");
    return r === "OK";
  }
  async del(key: string) {
    await this.cmd("DEL", key);
  }
  async incr(key: string, ttlSec: number) {
    const n = await this.cmd<number>("INCR", key);
    if (n === 1) await this.cmd("EXPIRE", key, ttlSec);
    return n;
  }
  async ttl(key: string) {
    return this.cmd<number>("TTL", key);
  }
  async sadd(key: string, member: string) {
    await this.cmd("SADD", key, member);
  }
  async srem(key: string, member: string) {
    await this.cmd("SREM", key, member);
  }
  async smembers(key: string) {
    return (await this.cmd<string[]>("SMEMBERS", key)) ?? [];
  }
  async lpush(key: string, value: string, maxLen: number) {
    await this.cmd("LPUSH", key, value);
    await this.cmd("LTRIM", key, 0, maxLen - 1);
  }
  async lrange(key: string, start: number, stop: number) {
    return (await this.cmd<string[]>("LRANGE", key, start, stop)) ?? [];
  }
}

/* ------------------------------------------------------------------ */

const g = globalThis as unknown as { __vfStore?: Store };

export function getStore(): Store {
  if (g.__vfStore) return g.__vfStore;
  const url = process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN;
  if (url && token) {
    g.__vfStore = new UpstashStore(url, token);
  } else {
    if (config.onVercel && !config.showcase) {
      // Memory is per serverless instance: OTPs, sessions and lockouts would silently break.
      throw new ConfigError("A Redis store is required on Vercel. Add the Upstash Redis integration.");
    }
    g.__vfStore = new MemoryStore();
  }
  return g.__vfStore;
}

export async function getJSON<T>(key: string): Promise<T | null> {
  const raw = await getStore().get(key);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export async function setJSON(key: string, value: unknown, ttlSec?: number) {
  await getStore().set(key, JSON.stringify(value), ttlSec);
}
