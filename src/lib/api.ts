/** Tiny same-origin JSON client. Never sends credentials cross-origin. */
export interface ApiResult<T> {
  ok: boolean;
  status: number;
  data: T & { error?: string; errors?: Record<string, string>; problems?: string[] };
}

export async function api<T = Record<string, unknown>>(
  path: string,
  opts: { method?: "GET" | "POST" | "PATCH"; body?: unknown } = {},
): Promise<ApiResult<T>> {
  if (!path.startsWith("/api/")) throw new Error("api() only calls same-origin /api routes");
  try {
    const res = await fetch(path, {
      method: opts.method ?? (opts.body === undefined ? "GET" : "POST"),
      headers: opts.body === undefined ? undefined : { "Content-Type": "application/json" },
      body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
      credentials: "same-origin",
      cache: "no-store",
    });
    const data = (await res.json().catch(() => ({}))) as ApiResult<T>["data"];
    return { ok: res.ok, status: res.status, data };
  } catch {
    return { ok: false, status: 0, data: { error: "Network error. Check your connection." } as ApiResult<T>["data"] };
  }
}
