import "server-only";
import { getSeed } from "@/data/mockSchoolData";
import type { AppRole } from "@/lib/security/rbac";
import { audit } from "./audit";
import { randomId } from "./crypto";
import { HttpError } from "./http";
import { getJSON, getStore, setJSON } from "./store";
import { createUser, findByLoginOrMobile, UserConflictError, type User } from "./users";

export interface Approval {
  by: string; // user id
  name: string;
  role: AppRole;
  at: string;
}

export interface Registration {
  id: string;
  parentName: string;
  relation: "Father" | "Mother" | "Guardian";
  mobile: string;
  studentName: string;
  classLevel: number;
  section: "A" | "B" | "C";
  admissionNo: string;
  consent: { given: true; at: string; version: string };
  submittedAt: string;
  status: "pending" | "approved" | "rejected" | "hold";
  approvals: { principal?: Approval; admin?: Approval };
  history: { at: string; by: string; action: string; note?: string }[];
  /** Server-computed match against school records. Never taken from the client. */
  matchedStudentId: string | null;
  checks: { name: boolean; class: boolean; phoneOnFile: boolean };
  parentLoginId?: string;
}

export const CONSENT_VERSION = "dpdp-2025-v1";
const k = { reg: (id: string) => `reg:${id}`, index: "reg:index" };

function matchStudent(admissionNo: string, studentName: string, classLevel: number, section: string, mobile: string) {
  const s = getSeed().students.find((x) => x.id.toUpperCase() === admissionNo.toUpperCase());
  if (!s) return { matchedStudentId: null, checks: { name: false, class: false, phoneOnFile: false } };
  const norm = (v: string) => v.toLowerCase().replace(/[^a-z]/g, "");
  return {
    matchedStudentId: s.id,
    checks: {
      name: norm(s.name) === norm(studentName),
      class: s.classLevel === classLevel && s.section === section,
      phoneOnFile: s.parentPhone === mobile,
    },
  };
}

export async function createRegistration(
  input: Omit<Registration, "id" | "submittedAt" | "status" | "approvals" | "history" | "matchedStudentId" | "checks" | "consent">,
  flag?: string,
): Promise<Registration> {
  const now = new Date().toISOString();
  const reg: Registration = {
    ...input,
    id: randomId("REG", 10),
    consent: { given: true, at: now, version: CONSENT_VERSION },
    submittedAt: now,
    status: "pending",
    approvals: {},
    history: [
      { at: now, by: "parent", action: "submitted" },
      ...(flag ? [{ at: now, by: "system", action: "flag", note: flag }] : []),
    ],
    ...matchStudent(input.admissionNo, input.studentName, input.classLevel, input.section, input.mobile),
  };
  await setJSON(k.reg(reg.id), reg);
  await getStore().sadd(k.index, reg.id);
  return reg;
}

export async function getRegistration(id: string): Promise<Registration | null> {
  if (!/^REG-[A-Z0-9]{10}$/.test(id)) return null;
  return getJSON<Registration>(k.reg(id));
}

export async function listRegistrations(): Promise<Registration[]> {
  const ids = await getStore().smembers(k.index);
  const all = await Promise.all(ids.map((id) => getJSON<Registration>(k.reg(id))));
  return all.filter((r): r is Registration => Boolean(r)).sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
}

export async function hasOpenRequest(mobile: string): Promise<boolean> {
  return (await listRegistrations()).some((r) => r.mobile === mobile && (r.status === "pending" || r.status === "hold"));
}

/**
 * Dual control: a parent account is provisioned only after BOTH the Principal
 * (trustee) and the School Admin approve. One person can never fill both slots.
 */
export async function decide(
  id: string,
  actor: User,
  decision: "approve" | "reject" | "hold",
  ip: string,
  note = "",
): Promise<Registration> {
  const reg = await getRegistration(id);
  if (!reg) throw new HttpError(404, "Request not found");
  if (reg.status === "approved" || reg.status === "rejected") throw new HttpError(409, "This request is already closed");

  const now = new Date().toISOString();
  const mine = Object.values(reg.approvals).some((a) => a?.by === actor.id);

  if (decision === "approve") {
    if (!reg.matchedStudentId || !reg.checks.name || !reg.checks.class)
      throw new HttpError(422, "Details do not match school records. Hold or reject, and ask the parent to resubmit.");
    if (mine) throw new HttpError(409, "You have already approved this request. A second approver is required.");
    let slot: "principal" | "admin" | null = null;
    if (actor.role === "trustee") slot = "principal";
    else if (actor.role === "admin") slot = "admin";
    else if (actor.role === "superadmin") slot = !reg.approvals.admin ? "admin" : !reg.approvals.principal ? "principal" : null;
    if (!slot) throw new HttpError(403, "You cannot approve parent registrations");
    if (reg.approvals[slot]) throw new HttpError(409, `The ${slot === "principal" ? "Principal" : "Admin"} approval is already recorded.`);
    reg.approvals[slot] = { by: actor.id, name: actor.name, role: actor.role, at: now };
    reg.history.push({ at: now, by: actor.name, action: `approved (${slot})`, note });
    if (reg.status === "hold") reg.status = "pending";

    if (reg.approvals.principal && reg.approvals.admin) {
      try {
        const parent = await provisionParent(reg, actor);
        reg.status = "approved";
        reg.parentLoginId = parent.loginId;
        reg.history.push({ at: now, by: "system", action: `parent account ${parent.loginId} created` });
        await audit("registration.provisioned", actor.id, ip, `${reg.id} -> ${parent.id}`);
      } catch (e) {
        if (!(e instanceof UserConflictError)) throw e;
        reg.status = "hold";
        reg.history.push({ at: now, by: "system", action: "on hold", note: "Mobile already linked to another account" });
      }
    }
  } else {
    reg.status = decision === "reject" ? "rejected" : "hold";
    reg.history.push({ at: now, by: actor.name, action: decision === "reject" ? "rejected" : "put on hold", note });
  }

  await setJSON(k.reg(reg.id), reg);
  await audit("registration.decision", actor.id, ip, `${reg.id} ${decision}`);
  return reg;
}

async function provisionParent(reg: Registration, actor: User): Promise<User> {
  const base = `PAR-SVN-${reg.matchedStudentId!.split("/").pop()}`;
  let loginId = base;
  for (let i = 2; (await findByLoginOrMobile(loginId)) && i < 20; i++) loginId = `${base}-${i}`;
  return createUser({
    loginId,
    name: reg.parentName,
    role: "parent",
    mobile: reg.mobile,
    studentId: reg.matchedStudentId!,
    status: "pending_activation",
    createdBy: actor.id,
  });
}

/** What a staff reviewer sees. */
export function forReviewer(r: Registration) {
  const s = r.matchedStudentId ? getSeed().students.find((x) => x.id === r.matchedStudentId) : null;
  return {
    ...r,
    record: s ? { name: s.name, classLevel: s.classLevel, section: s.section, parentName: s.parentName } : null,
  };
}

/** What the requesting parent sees: status only, no school data. */
export function forRequester(r: Registration) {
  return {
    id: r.id,
    status: r.status,
    approvals: { principal: Boolean(r.approvals.principal), admin: Boolean(r.approvals.admin) },
    parentLoginId: r.status === "approved" ? r.parentLoginId : undefined,
  };
}
