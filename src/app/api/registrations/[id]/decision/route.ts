import { HttpError, clientIp, json, readJson, requireSession, route, str } from "@/server/http";
import { decide, forReviewer } from "@/server/registrations";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const POST = route(async (req: Request, { params }: { params: { id: string } }) => {
  const { user } = await requireSession(["trustee", "admin", "superadmin"]);
  const b = await readJson(req);
  const decision = str(b.decision, 10);
  if (decision !== "approve" && decision !== "reject" && decision !== "hold") throw new HttpError(400, "Unknown decision");
  const reg = await decide(params.id, user, decision, clientIp(), str(b.note, 200));
  return json({ request: forReviewer(reg) });
});
