"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, LogOut, RotateCcw, ShieldCheck } from "lucide-react";
import { Logo } from "@/components/shared/Logo";
import { Button } from "@/components/ui/button";
import { useSchool } from "@/context/SchoolContext";
import { useSession } from "@/context/SessionContext";
import { DEMO_TODAY, SCHOOL } from "@/data/mockSchoolData";
import { PANEL_ACCESS, ROLE_LABEL } from "@/lib/security/rbac";
import { cn, formatDate } from "@/lib/utils";

const PANEL_NAMES: Record<string, string> = {
  "/dashboard/superadmin": "Super Admin",
  "/dashboard/trustee": "Trustee",
  "/dashboard/admin": "Admin",
  "/dashboard/teacher": "Teacher",
  "/dashboard/parent": "Parent",
};

/** Workspace header. Panel tabs show only the panels the signed-in role may open (server-enforced too). */
export function DemoHeader() {
  const pathname = usePathname();
  const { resetDemo } = useSchool();
  const { user, signOut, policy } = useSession();
  const panels = PANEL_ACCESS.filter((p) => p.roles.includes(user.role));

  return (
    <header className="no-print sticky top-0 z-40 border-b border-line bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/85">
      <div className="flex h-12 items-center gap-3 px-3 sm:px-5">
        <Logo href={panels[0]?.prefix ?? "/"} />
        <span className="hidden h-5 w-px bg-line md:block" />
        <span className="hidden truncate text-[13px] text-ink-muted md:block">{SCHOOL.name}</span>
        <div className="ml-auto flex items-center gap-1.5">
          {policy.demoMode ? (
            <span className="hidden items-center gap-1 rounded border border-line px-2 py-1 text-2xs text-ink-muted lg:inline-flex">
              <CalendarDays className="size-3" /> Demo data · <span className="font-mono num text-ink">{formatDate(DEMO_TODAY)}</span>
            </span>
          ) : null}
          <span className="hidden items-center gap-1.5 rounded-md bg-slate-50 px-2 py-1 text-[12px] sm:inline-flex">
            <ShieldCheck className="size-3.5 text-paid" />
            <span className="font-medium">{user.name}</span>
            <span className="text-ink-muted">· {ROLE_LABEL[user.role]}</span>
          </span>
          {policy.demoMode && user.role !== "parent" ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                if (window.confirm("Reset the synthetic demo data in this browser (payments, attendance)?")) resetDemo();
              }}
              title="Reset demo data in this browser"
            >
              <RotateCcw /> <span className="hidden sm:inline">Reset</span>
            </Button>
          ) : null}
          <Button variant="ghost" size="sm" onClick={() => void signOut()} title="Sign out">
            <LogOut /> <span className="hidden sm:inline">Sign out</span>
          </Button>
        </div>
      </div>
      {panels.length > 1 ? (
        <nav className="flex gap-1 overflow-x-auto border-t border-line px-2 scrollbar-thin sm:px-4" aria-label="Panels">
          <span className="hidden shrink-0 items-center pr-2 text-2xs font-medium uppercase tracking-wide text-ink-faint sm:flex">
            Panels
          </span>
          {panels.map((p) => {
            const active = pathname.startsWith(p.prefix);
            return (
              <Link
                key={p.prefix}
                href={p.prefix}
                className={cn(
                  "-mb-px inline-flex shrink-0 items-center border-b-2 px-2.5 py-2 text-[13px] font-medium transition-colors",
                  active ? "border-brand text-ink" : "border-transparent text-ink-muted hover:text-ink",
                )}
              >
                {PANEL_NAMES[p.prefix]}
              </Link>
            );
          })}
        </nav>
      ) : null}
    </header>
  );
}
