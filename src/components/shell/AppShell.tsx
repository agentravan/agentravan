"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, ChevronDown, LogOut, Menu, RotateCcw, Shuffle, X } from "lucide-react";
import { api } from "@/lib/api";
import { LogoMark } from "@/components/shared/Logo";
import { useSchool } from "@/context/SchoolContext";
import { useSession } from "@/context/SessionContext";
import { SCHOOL, classLabel } from "@/data/mockSchoolData";
import { PANEL_ACCESS, ROLE_LABEL, type AppRole } from "@/lib/security/rbac";
import { cn, formatTime, initials } from "@/lib/utils";
import { CampusBackdrop } from "./CampusBackdrop";
import { NAV } from "./nav";
import { usePerms } from "@/components/shared/usePerms";
import { useHash } from "./useHash";

const PANEL_NAME: Record<string, string> = {
  "/dashboard/superadmin": "Super Admin",
  "/dashboard/trustee": "Principal",
  "/dashboard/admin": "Admin",
  "/dashboard/teacher": "Teacher",
  "/dashboard/driver": "Driver",
  "/dashboard/parent": "Parent",
  "/dashboard/frontoffice": "Front Office",
  "/dashboard/library": "Library",
  "/dashboard/student": "Student",
  "/dashboard/hostel": "Hostel",
  "/dashboard/hr": "HR & Payroll",
};

function roleOfPath(pathname: string): AppRole | null {
  const map: Record<string, AppRole> = {
    "/dashboard/superadmin": "superadmin",
    "/dashboard/trustee": "trustee",
    "/dashboard/admin": "admin",
    "/dashboard/teacher": "teacher",
    "/dashboard/driver": "driver",
    "/dashboard/parent": "parent",
    "/dashboard/frontoffice": "frontoffice",
    "/dashboard/library": "librarian",
    "/dashboard/student": "student",
    "/dashboard/hostel": "warden",
    "/dashboard/hr": "hr",
  };
  const k = Object.keys(map).find((p) => pathname.startsWith(p));
  return k ? map[k]! : null;
}

/** Dark glass workspace: campus backdrop, sidebar, top bar with live clock. */
export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, signOut, policy } = useSession();
  const { state, studentMap, resetDemo } = useSchool();
  const [hash] = useHash("overview");
  const [open, setOpen] = React.useState(false);
  const [bellOpen, setBellOpen] = React.useState(false);

  // Apply the glass theme to <body> so dialogs rendered in portals match.
  React.useEffect(() => {
    document.body.classList.add("theme-glass");
    return () => document.body.classList.remove("theme-glass");
  }, []);
  React.useEffect(() => setOpen(false), [pathname, hash]);

  const panelRole = roleOfPath(pathname) ?? user.role;
  const { can } = usePerms();
  const nav = { ...NAV[panelRole], items: NAV[panelRole].items.filter((i) => !i.module || can(i.module)) };
  const panels = PANEL_ACCESS.filter((p) => p.roles.includes(user.role));
  const student = user.studentId ? studentMap.get(user.studentId) : undefined;

  const context =
    user.role === "parent" && student
      ? `Parent Portal • ${student.name} (Class ${classLabel(student.classLevel, student.section)}, Roll No. ${String(student.roll).padStart(2, "0")})`
      : user.role === "teacher"
        ? `Class Teacher ${user.classKey ? classLabel(Number(user.classKey.split("-")[0]), user.classKey.split("-")[1]) : ""} • Science Department`
        : user.role === "driver"
          ? `Driver • Bus #${user.busNumber ?? 4} • Route: Vijay Nagar ⇄ School`
          : user.role === "trustee"
            ? `Principal • ${SCHOOL.name}`
            : user.role === "admin"
              ? "School Admin • Administrative Portal"
              : user.role === "student" && student
                ? `Student Portal • Class ${classLabel(student.classLevel, student.section)}, Roll No. ${String(student.roll).padStart(2, "0")}`
                : user.role !== "superadmin"
                  ? `${ROLE_LABEL[user.role]} • ${SCHOOL.name}`
                  : `Super Admin • viewing ${PANEL_NAME[Object.keys(PANEL_NAME).find((p) => pathname.startsWith(p)) ?? ""] ?? "workspace"}`;

  const sidebar = (
    <aside className="flex h-full w-[260px] flex-col rounded-2xl border border-white/10 bg-[#0B1324]/70 p-3 shadow-2xl backdrop-blur-xl">
      <div className="flex items-center gap-2.5 px-2 pb-4 pt-1">
        <span className="flex size-10 items-center justify-center rounded-xl bg-white/95 shadow">
          <LogoMark className="size-7" />
        </span>
        <div className="min-w-0">
          <p className="text-[17px] font-bold leading-tight tracking-tight text-white">VidyaFlow</p>
          <p className="truncate text-[11px] text-slate-400">{SCHOOL.name}</p>
        </div>
      </div>
      <nav className="flex-1 space-y-0.5 overflow-y-auto scrollbar-thin" aria-label={nav.title}>
        {nav.items.map((it) => {
          const Icon = it.icon;
          const active = hash === it.hash || (!hash && it.hash === "overview");
          return (
            <a
              key={it.label}
              href={`#${it.hash}`}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13.5px] font-medium transition-colors",
                active
                  ? "bg-gradient-to-r from-[#3B82F6]/35 to-[#3B82F6]/10 text-white ring-1 ring-inset ring-[#60A5FA]/40"
                  : "text-slate-300 hover:bg-white/5 hover:text-white",
              )}
            >
              <Icon className="size-[18px] shrink-0" />
              {it.label}
            </a>
          );
        })}
        {panels.length > 1 ? (
          <div className="pt-4">
            <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-widest text-slate-500">Panels</p>
            {panels.map((p) => (
              <Link
                key={p.prefix}
                href={p.prefix}
                className={cn(
                  "flex items-center justify-between rounded-lg px-3 py-1.5 text-[13px]",
                  pathname.startsWith(p.prefix) ? "text-white" : "text-slate-400 hover:text-white",
                )}
              >
                {PANEL_NAME[p.prefix]}
                {pathname.startsWith(p.prefix) ? <span className="size-1.5 rounded-full bg-emerald-400" /> : null}
              </Link>
            ))}
          </div>
        ) : null}
      </nav>
      <div className="mt-3 flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/5 p-2.5">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#3B82F6] to-[#10B981] text-[13px] font-bold text-white">
          {initials(user.name)}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-semibold text-white">{user.name}</p>
          <p className="truncate text-[11px] text-slate-400">{ROLE_LABEL[user.role]}</p>
        </div>
        <button onClick={() => void signOut()} className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white" aria-label="Sign out" title="Sign out">
          <LogOut className="size-4" />
        </button>
      </div>
    </aside>
  );

  return (
    <div className="relative min-h-screen text-ink">
      <CampusBackdrop />

      {/* Desktop sidebar */}
      <div className="fixed inset-y-3 left-3 z-30 hidden lg:block">{sidebar}</div>

      {/* Mobile drawer */}
      {open ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button className="absolute inset-0 bg-black/60" aria-label="Close menu" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-3 left-3 animate-slide-up">{sidebar}</div>
        </div>
      ) : null}

      <div className="lg:pl-[284px]">
        <header className="sticky top-0 z-20 px-3 pt-3 sm:px-4">
          <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-[#0B1324]/65 px-3 py-2.5 shadow-xl backdrop-blur-xl sm:px-4">
            <button className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu">
              {open ? <X className="size-5" /> : <Menu className="size-5" />}
            </button>
            <div className="min-w-0 flex-1">
              <p className="text-[12px] text-slate-400">Welcome back,</p>
              <p className="truncate text-[14px] font-semibold text-white sm:text-[15px]">
                {user.name} <span className="font-normal text-slate-300">• {context}</span>
              </p>
            </div>
            {policy.demoMode && user.role !== "parent" ? (
              <button
                onClick={() => window.confirm("Reset the synthetic demo data in this browser?") && resetDemo()}
                className="hidden items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1.5 text-[12px] text-slate-300 hover:bg-white/10 md:inline-flex"
                title="Reset demo data"
              >
                <RotateCcw className="size-3.5" /> Reset demo
              </button>
            ) : null}
            <div className="relative">
              <button
                onClick={() => setBellOpen((v) => !v)}
                className="relative rounded-lg border border-white/10 p-2 text-slate-200 hover:bg-white/10"
                aria-label="Notifications"
                aria-expanded={bellOpen}
              >
                <Bell className="size-4" />
                {state.activityFeed.length ? (
                  <span className="absolute -right-1 -top-1 flex size-4 items-center justify-center rounded-full bg-[#EF4444] text-[10px] font-bold text-white">
                    {Math.min(9, state.activityFeed.length)}
                  </span>
                ) : null}
              </button>
              {bellOpen ? (
                <div className="absolute right-0 top-11 w-80 rounded-xl border border-white/10 bg-[#0F172A]/95 p-2 shadow-2xl backdrop-blur-xl animate-slide-up">
                  <p className="px-2 py-1 text-[12px] font-semibold text-slate-300">Live activity</p>
                  {state.activityFeed.length === 0 ? (
                    <p className="px-2 py-4 text-[12px] text-slate-400">Nothing new yet.</p>
                  ) : (
                    <ul className="max-h-72 overflow-y-auto scrollbar-thin">
                      {state.activityFeed.slice(0, 12).map((f) => (
                        <li key={f.id} className="flex gap-2 rounded-lg px-2 py-1.5 text-[12px] text-slate-200 hover:bg-white/5">
                          <span className="font-mono text-slate-500">{formatTime(f.at)}</span>
                          <span>{f.text}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ) : null}
            </div>
            <LiveChip />
            {panels.length > 1 ? (
              <div className="relative hidden xl:block">
                <select
                  className="h-9 appearance-none rounded-lg border border-white/10 bg-white/5 pl-3 pr-8 text-[12px] text-slate-200"
                  value={panels.find((p) => pathname.startsWith(p.prefix))?.prefix ?? ""}
                  onChange={(e) => (window.location.href = e.target.value)}
                  aria-label="View panel"
                >
                  {panels.map((p) => (
                    <option key={p.prefix} value={p.prefix}>
                      View: {PANEL_NAME[p.prefix]}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-2 top-1/2 size-3.5 -translate-y-1/2 text-slate-400" />
              </div>
            ) : null}
          </div>
        </header>
        <main className="px-3 pb-10 pt-4 sm:px-4">
          {policy.showcase ? (
            <div className="mb-3 flex flex-wrap items-center gap-2 rounded-xl border border-amber-300/30 bg-amber-400/10 px-3 py-2 text-[12px] text-amber-100">
              <p className="min-w-[14rem] flex-1">
                Demo link: synthetic school data. The weekly SMS OTP step is switched off here because no SMS provider is connected.
              </p>
              {user.id.startsWith("USR-DEMO-") ? <DemoRoleSwitch current={user.role} /> : null}
            </div>
          ) : null}
          {children}
        </main>
      </div>
    </div>
  );
}

function LiveChip() {
  const [now, setNow] = React.useState<Date | null>(null);
  React.useEffect(() => {
    setNow(new Date());
    const t = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(t);
  }, []);
  if (!now) return <span className="hidden h-9 w-60 sm:block" />;
  const date = now.toLocaleDateString("en-IN", { weekday: "long", day: "2-digit", month: "short", year: "numeric" });
  const time = now.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }).toUpperCase();
  return (
    <span className="hidden items-center gap-2 rounded-lg border border-emerald-400/30 bg-emerald-500/10 px-3 py-1.5 text-[12px] text-emerald-100 sm:inline-flex">
      <span className="size-2 animate-pulse rounded-full bg-emerald-400" />
      <span className="hidden md:inline">{date} |</span> <span className="font-mono">{time}</span>
    </span>
  );
}

const DEMO_ROLES: { role: AppRole; label: string }[] = [
  { role: "superadmin", label: "Super Admin" },
  { role: "trustee", label: "Principal" },
  { role: "admin", label: "Admin / Accounts" },
  { role: "teacher", label: "Teacher" },
  { role: "driver", label: "Driver" },
  { role: "parent", label: "Parent" },
  { role: "frontoffice", label: "Front Office" },
  { role: "librarian", label: "Librarian" },
  { role: "student", label: "Student" },
  { role: "warden", label: "Hostel Warden" },
  { role: "hr", label: "HR & Payroll" },
];

/** Showcase only: signs in as another seeded demo account (the server checks it is a demo link). */
function DemoRoleSwitch({ current }: { current: AppRole }) {
  const [busy, setBusy] = React.useState(false);
  const [err, setErr] = React.useState("");
  async function go(role: string) {
    if (!role || role === current) return;
    setBusy(true);
    setErr("");
    const r = await api<{ home: string }>("/api/demo/switch", { body: { role } });
    if (r.ok) window.location.href = r.data.home;
    else {
      setBusy(false);
      setErr(r.data.error ?? "Could not switch");
    }
  }
  return (
    <label className="relative inline-flex items-center gap-1.5">
      <Shuffle className="size-3.5" aria-hidden />
      <span>Try another role</span>
      <select
        className="h-8 rounded-lg border border-amber-200/30 bg-[#0F172A]/70 px-2 text-[12px] text-amber-50"
        value={current}
        disabled={busy}
        onChange={(e) => void go(e.target.value)}
        aria-label="Switch demo role"
      >
        {DEMO_ROLES.map((r) => (
          <option key={r.role} value={r.role}>
            {r.label}
          </option>
        ))}
      </select>
      {err ? <span className="text-overdue-200">{err}</span> : null}
    </label>
  );
}
