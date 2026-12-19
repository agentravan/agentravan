import "server-only";
import type { AppRole } from "@/lib/security/rbac";
import { config } from "./env";
import { randomId } from "./crypto";
import { getJSON, getStore, setJSON } from "./store";

export interface User {
  id: string;
  loginId: string;
  name: string;
  role: AppRole;
  mobile: string; // 10 digits
  /** Linked student for parent accounts. Fixed at provisioning; never taken from the client. */
  studentId?: string;
  /** Teachers: the class they may act on (e.g. "8-B"). */
  classKey?: string;
  /** Drivers: the bus they operate. */
  busNumber?: number;
  passwordHash?: string;
  status: "active" | "pending_activation" | "disabled";
  createdAt: string;
  createdBy: string;
  /** Bumped on password change / revoke: invalidates every existing session and device trust. */
  tokenVersion: number;
}

export type PublicUser = Omit<User, "passwordHash" | "tokenVersion">;

const k = {
  user: (id: string) => `user:${id}`,
  byLogin: (loginId: string) => `user:login:${loginId.toLowerCase()}`,
  byMobile: (m: string) => `user:mobile:${m}`,
  index: "users:index",
};

export function toPublic(u: User): PublicUser {
  const rest: Partial<User> = { ...u };
  delete rest.passwordHash;
  delete rest.tokenVersion;
  return rest as PublicUser;
}

export async function getUser(id: string): Promise<User | null> {
  await ensureBootstrap();
  return getJSON<User>(k.user(id));
}

export async function findByLoginOrMobile(identifier: string): Promise<User | null> {
  await ensureBootstrap();
  const id = identifier.trim();
  const digits = id.replace(/\D/g, "");
  const store = getStore();
  let uid = await store.get(k.byLogin(id));
  if (!uid && /^\+?\d[\d\s-]{9,14}$/.test(id)) uid = await store.get(k.byMobile(digits.slice(-10)));
  return uid ? getUser(uid) : null;
}

export async function findByMobile(mobile: string): Promise<User | null> {
  await ensureBootstrap();
  const uid = await getStore().get(k.byMobile(mobile.replace(/\D/g, "").slice(-10)));
  return uid ? getUser(uid) : null;
}

export async function listUsers(): Promise<User[]> {
  await ensureBootstrap();
  const ids = await getStore().smembers(k.index);
  const users = await Promise.all(ids.map((id) => getJSON<User>(k.user(id))));
  return users.filter((u): u is User => Boolean(u)).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export class UserConflictError extends Error {}

export async function createUser(input: Omit<User, "id" | "createdAt" | "tokenVersion">, fixedId?: string): Promise<User> {
  const store = getStore();
  const user: User = { ...input, id: fixedId ?? randomId("USR", 10), createdAt: new Date().toISOString(), tokenVersion: 1 };
  // Claim unique login ID and mobile atomically before writing the record.
  if (!(await store.setNX(k.byLogin(user.loginId), user.id))) throw new UserConflictError("Login ID already in use");
  if (!(await store.setNX(k.byMobile(user.mobile), user.id))) {
    await store.del(k.byLogin(user.loginId));
    throw new UserConflictError("Mobile number already linked to another account");
  }
  await setJSON(k.user(user.id), user);
  await store.sadd(k.index, user.id);
  return user;
}

export async function saveUser(user: User) {
  await setJSON(k.user(user.id), user);
}

/* ------------------------------------------------------------------ */
/* Bootstrap: Super Admin from env, optional demo staff                */
/* ------------------------------------------------------------------ */

const g = globalThis as unknown as { __vfBoot?: Promise<void> };

async function ensureBootstrap() {
  if (!g.__vfBoot) g.__vfBoot = bootstrap().catch((e) => {
    g.__vfBoot = undefined;
    throw e;
  });
  return g.__vfBoot;
}

async function bootstrap() {
  const store = getStore();
  // One bootstrap per store (Redis key), not per serverless instance.
  if (!(await store.setNX("bootstrap:v2", new Date().toISOString()))) return;

  const sa = config.superAdmin;
  // Showcase: deterministic IDs so every serverless instance agrees on who a session belongs to.
  const showcaseHash = config.showcase && config.showcasePasswordHash.startsWith("scrypt$") ? config.showcasePasswordHash : "";
  if (sa.loginId && /^[6-9]\d{9}$/.test(sa.mobile)) {
    const hash = sa.passwordHash || showcaseHash;
    await safeCreate(
      {
        loginId: sa.loginId,
        name: sa.name,
        role: "superadmin",
        mobile: sa.mobile,
        passwordHash: hash || undefined,
        status: hash ? "active" : "pending_activation",
        createdBy: "bootstrap",
      },
      config.showcase ? `USR-DEMO-${sa.loginId}` : undefined,
    );
  }

  // Demo staff accounts. They start "pending_activation": each person sets a
  // strong password through OTP on first login, so no password ships in code or env.
  if (config.demoSeedUsers && /^[6-9]\d{9}$/.test(config.demoUserMobile || (config.showcase ? "9000000100" : ""))) {
    const base = config.demoUserMobile || "9000000100";
    const demo: { loginId: string; name: string; role: AppRole; studentId?: string; classKey?: string; busNumber?: number }[] = [
      { loginId: "svn.principal", name: "Dr. Meenakshi Raghuvanshi", role: "trustee" },
      { loginId: "svn.accounts", name: "Pradeep Joshi", role: "admin" },
      { loginId: "svn.teacher8b", name: "Kavita Malviya", role: "teacher", classKey: "8-B" },
      { loginId: "svn.driver4", name: "Ramesh Yadav", role: "driver", busNumber: 4 },
      { loginId: "PAR-SVN-0412", name: "Rajesh Sharma", role: "parent", studentId: "SVN/2019/0412" },
      { loginId: "svn.frontdesk", name: "Neha Chouhan", role: "frontoffice" },
      { loginId: "svn.library", name: "Suresh Pandey", role: "librarian" },
      { loginId: "STU-SVN-0412", name: "Aarav Sharma", role: "student", studentId: "SVN/2019/0412" },
      { loginId: "svn.warden", name: "Mahesh Thakur", role: "warden" },
      { loginId: "svn.hr", name: "Anita Verma", role: "hr" },
    ];
    // Distinct synthetic mobiles derived from the demo number (all OTPs are redirected to it in DEMO_MODE).
    for (const [i, d] of demo.entries()) {
      const mobile = `${base.slice(0, 7)}${String((Number(base.slice(7)) + i + 1) % 1000).padStart(3, "0")}`;
      await safeCreate(
        showcaseHash
          ? { ...d, mobile, status: "active", passwordHash: showcaseHash, createdBy: "showcase-seed" }
          : { ...d, mobile, status: "pending_activation", createdBy: "demo-seed" },
        config.showcase ? `USR-DEMO-${d.loginId}` : undefined,
      );
    }
  }
}

async function safeCreate(input: Omit<User, "id" | "createdAt" | "tokenVersion">, fixedId?: string) {
  try {
    await createUser(input, fixedId);
  } catch (e) {
    if (!(e instanceof UserConflictError)) throw e;
  }
}
