"use client";

import { AppShell } from "@/components/shell/AppShell";
import { CampusBackdrop } from "@/components/shell/CampusBackdrop";
import { SessionGate } from "@/context/SessionContext";
import { useSchool } from "@/context/SchoolContext";

const Loading = (
  <div className="theme-glass flex min-h-screen items-center justify-center text-sm text-slate-300">
    <CampusBackdrop />
    Opening your workspace…
  </div>
);

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { hydrated } = useSchool();
  return (
    <SessionGate fallback={Loading}>
      <AppShell>{hydrated ? <div className="animate-workspace-in">{children}</div> : null}</AppShell>
    </SessionGate>
  );
}
