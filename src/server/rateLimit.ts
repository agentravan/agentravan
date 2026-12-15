import "server-only";
import { getStore } from "./store";

export interface Limit {
  ok: boolean;
  remaining: number;
  retryAfterSec: number;
}

/** Fixed-window counter. Key should include the scope, e.g. `rl:login:ip:1.2.3.4`. */
export async function hit(key: string, limit: number, windowSec: number): Promise<Limit> {
  const store = getStore();
  const n = await store.incr(key, windowSec);
  if (n <= limit) return { ok: true, remaining: limit - n, retryAfterSec: 0 };
  const ttl = await store.ttl(key);
  return { ok: false, remaining: 0, retryAfterSec: ttl > 0 ? ttl : windowSec };
}

export async function peek(key: string): Promise<number> {
  return Number((await getStore().get(key)) ?? 0);
}

export async function reset(key: string) {
  await getStore().del(key);
}
