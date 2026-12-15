import { audit } from "@/server/audit";
import { finishLogin } from "@/server/authFlow";
import { HttpError, clientIp, json, readJson, route, str } from "@/server/http";
import { verifyOtp } from "@/server/otp";
import { hit } from "@/server/rateLimit";
import { clearPending, readPending, setActivation } from "@/server/session";
import { getUser } from "@/server/users";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const POST = route(async (req: Request) => {
  const ip = clientIp();
  const body = await readJson(req);
  const code = str(body.code, 12);
  const pending = await readPending();
  if (!pending) throw new HttpError(401, "Your sign-in step expired. Please start again.");

  const limit = await hit(`rl:otpverify:ip:${ip}`, 40, 900);
  if (!limit.ok) return json({ error: "Too many attempts. Try again later." }, 429, { retryAfter: limit.retryAfterSec });

  const res = await verifyOtp(pending.cid, pending.purpose, code, ip);
  if (!res.ok) {
    if (res.error === "invalid") return json({ error: "Incorrect code. Check the SMS and try again." }, 400);
    clearPending();
    return json({ error: "This code is no longer valid. Please start again.", restart: true }, 401);
  }
  if (res.subject !== pending.uid) throw new HttpError(401, "Please start again.");

  const user = await getUser(pending.uid);
  clearPending();
  if (!user || user.status === "disabled") throw new HttpError(401, "Please start again.");

  if (pending.purpose === "activate") {
    await setActivation(user.id);
    return json({ next: "set-password" });
  }
  if (user.status !== "active") throw new HttpError(401, "Please start again.");
  await audit("login.success", user.id, ip, "password + OTP");
  return json(await finishLogin(user));
});
