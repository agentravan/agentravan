"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import type { AppRole } from "@/lib/security/rbac";

export interface SessionUser {
  id: string;
  name: string;
  loginId: string;
  role: AppRole;
  roleLabel: string;
  studentId?: string;
  classKey?: string;
  busNumber?: number;
}

interface SessionValue {
  user: SessionUser;
  home: string;
  policy: { otpReverifyDays: number; demoMode: boolean; showcase?: boolean };
  signOut: () => Promise<void>;
}

const Ctx = React.createContext<SessionValue | null>(null);

export function useSession(): SessionValue {
  const v = React.useContext(Ctx);
  if (!v) throw new Error("useSession must be used inside <SessionGate>");
  return v;
}

/**
 * Loads the server session. Renders children only for an authenticated user;
 * anything else goes back to the campus gate. The server remains the source of
 * truth: every API call re-checks the session and role.
 */
export function SessionGate({ children, fallback }: { children: React.ReactNode; fallback: React.ReactNode }) {
  const router = useRouter();
  const [value, setValue] = React.useState<Omit<SessionValue, "signOut"> | null>(null);

  React.useEffect(() => {
    let alive = true;
    api<{ user: SessionUser; home: string; policy: SessionValue["policy"] }>("/api/auth/me").then((r) => {
      if (!alive) return;
      if (!r.ok) router.replace("/?signin=1");
      else setValue({ user: r.data.user, home: r.data.home, policy: r.data.policy });
    });
    return () => {
      alive = false;
    };
  }, [router]);

  const signOut = React.useCallback(async () => {
    await api("/api/auth/logout", { body: {} });
    router.replace("/");
    router.refresh();
  }, [router]);

  if (!value) return <>{fallback}</>;
  return <Ctx.Provider value={{ ...value, signOut }}>{children}</Ctx.Provider>;
}
