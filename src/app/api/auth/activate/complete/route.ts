import { passwordProblems } from "@/lib/security/passwordPolicy";
import { audit } from "@/server/audit";
import { finishLogin } from "@/server/authFlow";
import { hashPassword } from "@/server/crypto";
import { HttpError, clientIp, json, readJson, route } from "@/server/http";
import { clearActivation, readActivation } from "@/server/session";
import { getUser, saveUser } from "@/server/users";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const POST = route(async (req: Request) => {
  const ip = clientIp();
  const act = await readActivation();
  if (!act) throw new HttpError(401, "This step expired. Please verify your mobile again.");
  const body = await readJson(req);
  const password = typeof body.password === "string" ? body.password : "";
  const user = await getUser(act.uid);
  if (!user || user.status === "disabled") throw new HttpError(401, "Please start again.");

  const problems = passwordProblems(password, { loginId: user.loginId, mobile: user.mobile, name: user.name });
  if (problems.length) return json({ error: "Choose a stronger password.", problems }, 422);

  const wasActive = user.status === "active";
  user.passwordHash = await hashPassword(password);
  user.status = "active";
  user.tokenVersion += 1; // signs out every other session and device
  await saveUser(user);
  clearActivation();
  await audit(wasActive ? "account.password_reset" : "account.activated", user.id, ip, user.loginId);
  return json(await finishLogin(user));
});
