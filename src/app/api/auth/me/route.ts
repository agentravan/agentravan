import { ROLE_HOME, ROLE_LABEL } from "@/lib/security/rbac";
import { config } from "@/server/env";
import { json, requireSession, route } from "@/server/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = route(async () => {
  const { user, session } = await requireSession();
  return json({
    user: {
      id: user.id,
      name: user.name,
      loginId: user.loginId,
      role: user.role,
      roleLabel: ROLE_LABEL[user.role],
      studentId: user.role === "parent" || user.role === "student" ? user.studentId : undefined,
      classKey: user.classKey,
      busNumber: user.busNumber,
    },
    home: ROLE_HOME[user.role],
    sessionExpiresAt: session.exp,
    policy: { otpReverifyDays: config.otpReverifyDays, demoMode: config.demoMode, showcase: config.showcase },
  });
});
