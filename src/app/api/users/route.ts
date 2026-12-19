import { getSeed } from "@/data/mockSchoolData";
import { passwordProblems } from "@/lib/security/passwordPolicy";
import { STUDENT_BOUND, isRole } from "@/lib/security/rbac";
import { hashPassword } from "@/server/crypto";
import { config } from "@/server/env";
import { audit } from "@/server/audit";
import { HttpError, clientIp, json, readJson, requireSession, route, str } from "@/server/http";
import { UserConflictError, createUser, listUsers, toPublic } from "@/server/users";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = route(async () => {
  await requireSession(["superadmin"]);
  return json({ users: (await listUsers()).map(toPublic) });
});

/**
 * Super Admin creates staff (or parent) accounts. Accounts start as
 * "pending_activation": the person verifies their own mobile by OTP and sets
 * their own password. No password is ever chosen for, shown to or sent to anyone.
 */
export const POST = route(async (req: Request) => {
  // Super Admin creates any non-super-admin role; School Admin may onboard teachers and drivers only.
  const { user: actor } = await requireSession(["superadmin", "admin"]);
  const b = await readJson(req);
  const role = str(b.role, 20);
  const name = str(b.name, 60);
  const loginId = str(b.loginId, 32);
  const mobile = str(b.mobile, 20).replace(/\D/g, "").slice(-10);
  const studentId = str(b.studentId, 20).toUpperCase();
  const classKey = str(b.classKey, 5).toUpperCase();
  const busNumber = Number(b.busNumber);

  if (!isRole(role) || role === "superadmin") throw new HttpError(422, "Choose a valid role. Super Admins are configured only through environment variables.");
  if (actor.role === "admin" && role !== "teacher" && role !== "driver")
    throw new HttpError(403, "School Admins can onboard teachers and drivers only");
  if (!/^[\p{L} .'-]{3,60}$/u.test(name)) throw new HttpError(422, "Enter a valid name");
  if (!/^[A-Za-z0-9._-]{4,32}$/.test(loginId)) throw new HttpError(422, "Login ID: 4–32 letters, digits, dot, dash or underscore");
  if (!/^[6-9]\d{9}$/.test(mobile)) throw new HttpError(422, "Enter a 10-digit Indian mobile number");
  if (STUDENT_BOUND.includes(role) && !getSeed().students.some((s) => s.id === studentId))
    throw new HttpError(422, "Parent and student accounts need a valid admission number");
  if (role === "teacher" && classKey && !/^(1[0-2]|[1-9])-[ABC]$/.test(classKey)) throw new HttpError(422, "Class must look like 8-B");
  if (role === "driver" && !(Number.isInteger(busNumber) && busNumber >= 1 && busNumber <= 50)) throw new HttpError(422, "Drivers need a bus number");

  // Showcase link only: the creator may set a starting password so a visitor can try the new
  // account at once (no SMS provider exists there). Real deployments always use OTP activation.
  const password = typeof b.password === "string" ? b.password : "";
  let passwordHash: string | undefined;
  if (config.showcase && password) {
    const problems = passwordProblems(password, { loginId, mobile, name });
    if (problems.length) throw new HttpError(422, problems.join(" "));
    passwordHash = await hashPassword(password);
  }

  try {
    const u = await createUser({
      loginId,
      name,
      role,
      mobile,
      studentId: STUDENT_BOUND.includes(role) ? studentId : undefined,
      classKey: role === "teacher" && classKey ? classKey : undefined,
      busNumber: role === "driver" ? busNumber : undefined,
      passwordHash,
      status: passwordHash ? "active" : "pending_activation",
      createdBy: actor.id,
    });
    await audit("user.created", actor.id, clientIp(), `${u.id} ${role} ${loginId}${passwordHash ? " showcase-active" : ""}`);
    return json({ user: toPublic(u) }, 201);
  } catch (e) {
    if (e instanceof UserConflictError) throw new HttpError(409, e.message);
    throw e;
  }
});
