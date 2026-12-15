import { audit, maskMobile } from "@/server/audit";
import { HttpError, clientIp, json, readJson, requireSession, route, str } from "@/server/http";
import { hit } from "@/server/rateLimit";
import { createRegistration, forReviewer, listRegistrations } from "@/server/registrations";
import { findByMobile } from "@/server/users";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NAME = /^[\p{L} .'-]{3,60}$/u;

/** Public: a parent asks for portal access. Creates a pending request only; grants nothing. */
export const POST = route(async (req: Request) => {
  const ip = clientIp();
  const b = await readJson(req);

  // Honeypot field, invisible to people. Bots that fill it get a fake success.
  if (str(b.website)) return json({ id: "REG-PENDING000", status: "pending" }, 201);

  const parentName = str(b.parentName, 60);
  const relation = str(b.relation, 10);
  const mobile = str(b.mobile, 20).replace(/\D/g, "").replace(/^91(?=\d{10}$)/, "");
  const studentName = str(b.studentName, 60);
  const classLevel = Number(b.classLevel);
  const section = str(b.section, 1).toUpperCase();
  const admissionNo = str(b.admissionNo, 20).toUpperCase();

  const errors: Record<string, string> = {};
  if (!NAME.test(parentName)) errors.parentName = "Enter the full name (letters only)";
  if (!["Father", "Mother", "Guardian"].includes(relation)) errors.relation = "Choose a relation";
  if (!/^[6-9]\d{9}$/.test(mobile)) errors.mobile = "Enter a 10-digit Indian mobile number";
  if (!NAME.test(studentName)) errors.studentName = "Enter the student's full name";
  if (!Number.isInteger(classLevel) || classLevel < 1 || classLevel > 12) errors.classLevel = "Choose a class";
  if (!["A", "B", "C"].includes(section)) errors.section = "Choose a section";
  if (!/^[A-Z]{2,5}\/\d{4}\/\d{3,5}$/.test(admissionNo)) errors.admissionNo = "Format: SVN/2019/0412";
  if (b.consent !== true) errors.consent = "Consent is required to verify your request";
  if (Object.keys(errors).length) return json({ error: "Please fix the highlighted fields.", errors }, 422);

  const perIp = await hit(`rl:reg:ip:${ip}`, 5, 3600);
  const perMobile = await hit(`rl:reg:mobile:${mobile}`, 3, 86_400);
  if (!perIp.ok || !perMobile.ok) {
    await audit("ratelimit.hit", "anonymous", ip, "registration");
    throw new HttpError(429, "Too many requests. Please try again later or contact the school office.");
  }

  const existing = await findByMobile(mobile);
  const reg = await createRegistration({
    parentName,
    relation: relation as "Father" | "Mother" | "Guardian",
    mobile,
    studentName,
    classLevel,
    section: section as "A" | "B" | "C",
    admissionNo,
  }, existing ? "Mobile already has a portal account" : undefined);
  await audit("registration.submitted", "anonymous", ip, `${reg.id} from ${maskMobile(mobile)}`);
  // The requester gets only the id and status: no school data, no match result.
  return json({ id: reg.id, status: reg.status }, 201);
});

/** Staff: review queue. Principal (trustee), School Admin and Super Admin only. */
export const GET = route(async () => {
  await requireSession(["trustee", "admin", "superadmin"]);
  const list = await listRegistrations();
  return json({ requests: list.map(forReviewer) });
});
