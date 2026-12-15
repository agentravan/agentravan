import { readAudit } from "@/server/audit";
import { json, requireSession, route } from "@/server/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = route(async () => {
  await requireSession(["superadmin"]);
  return json({ entries: await readAudit(300) });
});
