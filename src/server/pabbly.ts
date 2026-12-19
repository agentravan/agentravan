import "server-only";
import { getSeed, SCHOOL, SESSION } from "@/data/mockSchoolData";
import { config } from "./env";
import { getJSON, setJSON } from "./store";

/** Events the school can route to Pabbly Connect. */
export const PABBLY_EVENTS = [
  "fee_defaulter",
  "fee_paid",
  "attendance_absent",
  "admission_enquiry",
  "gate_pass_issued",
  "voice_call_reminder",
] as const;
export type PabblyEvent = (typeof PABBLY_EVENTS)[number];

export const PABBLY_EVENT_LABEL: Record<PabblyEvent, string> = {
  fee_defaulter: "Fee defaulter (reminder)",
  fee_paid: "Fee paid (receipt)",
  attendance_absent: "Student absent",
  admission_enquiry: "New admission enquiry",
  gate_pass_issued: "Gate pass issued",
  voice_call_reminder: "AI voice call reminder",
};

export interface PabblyHook {
  url: string;
  enabled: boolean;
  updatedAt: string;
  updatedBy: string;
  lastStatus?: number;
  lastSentAt?: string;
}
export type PabblyConfig = Partial<Record<PabblyEvent, PabblyHook>>;

const KEY = "integrations:pabbly";

export function isPabblyEvent(v: unknown): v is PabblyEvent {
  return typeof v === "string" && (PABBLY_EVENTS as readonly string[]).includes(v);
}

/**
 * Only Pabbly-hosted HTTPS webhook URLs are accepted. The server posts to this
 * URL, so an open URL would let staff make the server call internal addresses (SSRF).
 */
export function validPabblyUrl(raw: string): string | null {
  let u: URL;
  try {
    u = new URL(raw.trim());
  } catch {
    return null;
  }
  if (u.protocol !== "https:" || u.username || u.password || u.port) return null;
  const host = u.hostname.toLowerCase();
  if (host !== "pabbly.com" && !host.endsWith(".pabbly.com")) return null;
  return u.toString();
}

/**
 * Optional default webhook (PABBLY_WEBHOOK_URL, server-only env). Every event
 * that has no URL of its own goes there; one Pabbly workflow can route on
 * the "event" field. A URL saved in Automations overrides it per event.
 */
function defaultHook(): PabblyHook | null {
  const url = validPabblyUrl(process.env.PABBLY_WEBHOOK_URL ?? "");
  return url ? { url, enabled: true, updatedAt: "", updatedBy: "env" } : null;
}

export async function getPabbly(): Promise<PabblyConfig> {
  const saved = (await getJSON<PabblyConfig>(KEY)) ?? {};
  const def = defaultHook();
  if (!def) return saved;
  const out: PabblyConfig = {};
  for (const e of PABBLY_EVENTS) out[e] = saved[e] ?? { ...def };
  return out;
}

/** True when this event's URL comes from the env default, not from Automations. */
export async function isDefaultHook(event: PabblyEvent): Promise<boolean> {
  const saved = (await getJSON<PabblyConfig>(KEY)) ?? {};
  return !saved[event] && Boolean(defaultHook());
}

export async function savePabbly(cfg: PabblyConfig) {
  await setJSON(KEY, cfg);
}

/** Masks the secret part of the webhook path for display. */
export function maskUrl(url: string): string {
  try {
    const u = new URL(url);
    const parts = u.pathname.split("/");
    const last = parts.pop() ?? "";
    return `${u.host}${parts.join("/")}/${last.length > 6 ? `${last.slice(0, 3)}…${last.slice(-3)}` : "…"}`;
  } catch {
    return "…";
  }
}

/**
 * In DEMO_MODE the synthetic records hold real-looking mobiles, so every phone
 * number sent to Pabbly is replaced by the presenter's number.
 */
function safePhone(phone: string): string {
  if (config.demoMode) return config.otpRedirectTo ? `91${config.otpRedirectTo}` : "";
  return `91${phone}`;
}

export function sampleStudentPayload(studentId?: string) {
  const seed = getSeed();
  const s = seed.students.find((x) => x.id === studentId) ?? seed.students[0];
  return {
    student_id: s.id,
    student_name: s.name,
    class: `${s.classLevel}-${s.section}`,
    parent_name: s.parentName,
    parent_phone: safePhone(s.parentPhone),
  };
}

export function buildPayload(event: PabblyEvent, extra: Record<string, unknown> = {}) {
  return {
    event,
    school: SCHOOL.name,
    session: SESSION,
    currency: "INR",
    sent_at: new Date().toISOString(),
    demo: config.demoMode,
    ...extra,
  };
}

/** Posts one JSON payload to the configured hook. Never follows redirects. */
export async function sendToPabbly(event: PabblyEvent, payload: unknown): Promise<{ ok: boolean; status: number }> {
  const cfg = await getPabbly();
  const hook = cfg[event];
  if (!hook?.url || !hook.enabled) return { ok: false, status: 0 };
  let status = 0;
  try {
    const res = await fetch(hook.url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      redirect: "manual",
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    status = res.status;
  } catch {
    status = 0;
  }
  const fresh = (await getJSON<PabblyConfig>(KEY)) ?? {};
  if (fresh[event]) {
    fresh[event] = { ...fresh[event]!, lastStatus: status, lastSentAt: new Date().toISOString() };
    await savePabbly(fresh);
  }
  return { ok: status >= 200 && status < 300, status };
}
