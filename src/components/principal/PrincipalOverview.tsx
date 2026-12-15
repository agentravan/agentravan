"use client";

import * as React from "react";
import {
  BarChart3,
  BookOpen,
  CalendarCheck,
  CheckCircle2,
  Clock3,
  GraduationCap,
  IndianRupee,
  Send,
  Siren,
  Trophy,
  Users,
  UsersRound,
  Zap,
} from "lucide-react";
import { GlassButton, GlassKpi, KpiRow, Panel } from "@/components/shell/Glass";
import { useSchool } from "@/context/SchoolContext";
import { useSession } from "@/context/SessionContext";
import { CLASS_PERFORMANCE, STAFF_TOTALS, UPCOMING_EVENTS } from "@/data/panelData";
import { cn, formatDateTime, formatINRCompact } from "@/lib/utils";

const TONE: Record<string, string> = {
  violet: "border-violet-400/40 bg-violet-500/15 text-violet-200",
  blue: "border-sky-400/40 bg-sky-500/15 text-sky-200",
  green: "border-emerald-400/40 bg-emerald-500/15 text-emerald-200",
  amber: "border-amber-300/40 bg-amber-400/15 text-amber-200",
};

export function PrincipalOverview() {
  const { students, kpis, state, payments } = useSchool();
  const pct = kpis.attendancePct ?? 0.924;
  const present = Math.round(students.length * pct);
  const leave = Math.round(students.length * 0.017);
  const absent = students.length - present - leave;
  const monthCollected = payments.filter((p) => p.paidAt.startsWith("2026-12")).reduce((s, p) => s + p.amount, 0);

  const activities = [
    ...state.activityFeed.slice(0, 4).map((f) => ({ at: f.at, text: f.text, tone: f.tone })),
    { at: "2026-12-15T07:20:00", text: "Fee payments received from Class XII-A", tone: "paid" as const },
    { at: "2026-12-15T06:45:00", text: "Leave request approved – Ms. Neha Sharma", tone: "brand" as const },
    { at: "2026-12-14T20:30:00", text: "New timetable published for Session 2026-27", tone: "neutral" as const },
    { at: "2026-12-14T18:15:00", text: "Staff meeting report uploaded", tone: "neutral" as const },
  ].slice(0, 6);

  return (
    <div className="space-y-4">
      <SafetyAlerts />

      <div id="overview" className="scroll-mt-28">
        <KpiRow>
          <GlassKpi title="Total Students" value={students.length.toLocaleString("en-IN")} icon={GraduationCap} tone="blue" sub="↑ 2.5% vs last session · I–XII, 3 sections" />
          <GlassKpi title="Total Staff" value={STAFF_TOTALS.total} icon={UsersRound} tone="green" sub={`${STAFF_TOTALS.present} present today · ${STAFF_TOTALS.onLeave} on leave`} />
          <GlassKpi
            title="Attendance Today"
            value={`${(pct * 100).toFixed(1)}%`}
            valueTone="amber"
            icon={CalendarCheck}
            tone="amber"
            sub={`${kpis.attendanceClassesSubmitted}/${kpis.attendanceClassesTotal} classes submitted`}
          />
          <GlassKpi title="Fee Collection (This Month)" value={formatINRCompact(monthCollected)} icon={IndianRupee} tone="violet" sub={`${formatINRCompact(kpis.collected)} collected YTD`} href="#finance" />
        </KpiRow>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.25fr_1fr]">
        <Panel id="academic" title="Academic Overview" icon={BookOpen} action={<span className="rounded-lg border border-white/10 px-2.5 py-1 text-[12px] text-slate-300">Current Session</span>}>
          <div className="grid items-center gap-6 sm:grid-cols-[auto_1fr]">
            <div className="flex items-center gap-5">
              <Donut segments={[{ v: present, c: "#10B981" }, { v: absent, c: "#F59E0B" }, { v: leave, c: "#94A3B8" }]} label={`${(pct * 100).toFixed(1)}%`} sub="Overall attendance" />
              <ul className="space-y-2 text-[13px] text-slate-200">
                <Legend c="#10B981" k="Present" v={present} />
                <Legend c="#F59E0B" k="Absent" v={absent} />
                <Legend c="#94A3B8" k="Leave" v={leave} />
              </ul>
            </div>
            <div className="border-white/10 sm:border-l sm:pl-6">
              <p className="mb-2 text-[13px] font-medium text-slate-300">Class Performance</p>
              <div className="flex h-36 items-end justify-around gap-3">
                {CLASS_PERFORMANCE.map((c) => (
                  <div key={c.band} className="flex flex-1 flex-col items-center gap-1">
                    <span className="text-[12px] font-semibold text-white">{c.pct}%</span>
                    <div className="w-full max-w-[44px] origin-bottom rounded-t-md" style={{ height: `${(c.pct - 70) * 3.6}px`, background: c.color }} />
                    <span className="text-[11px] text-slate-400">{c.band}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Panel>

        <Panel title="Quick Actions" icon={Zap}>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {[
              { label: "View Attendance", icon: CalendarCheck, href: "#academic", c: "text-sky-300" },
              { label: "Approve Requests", icon: CheckCircle2, href: "#approvals", c: "text-emerald-300" },
              { label: "Fee Report", icon: BarChart3, href: "#finance", c: "text-emerald-300" },
              { label: "Defaulters", icon: Users, href: "#defaulters", c: "text-amber-300" },
              { label: "View Results", icon: Trophy, href: "#academic", c: "text-amber-300" },
              { label: "Send Notice", icon: Send, href: "/dashboard/admin#circulars", c: "text-sky-300" },
            ].map((q) => (
              <a key={q.label} href={q.href} className="flex flex-col items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-2 py-4 text-center text-[12.5px] font-medium text-slate-100 transition-colors hover:bg-white/10">
                <q.icon className={cn("size-6", q.c)} />
                {q.label}
              </a>
            ))}
          </div>
        </Panel>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <Panel title="Recent Activities" icon={Clock3}>
          <ul className="space-y-3">
            {activities.map((a, i) => (
              <li key={i} className="flex items-start gap-3 text-[13px]">
                <span
                  className={cn(
                    "mt-1.5 size-2.5 shrink-0 rounded-full",
                    a.tone === "paid" ? "bg-emerald-400" : a.tone === "overdue" ? "bg-red-400" : a.tone === "brand" ? "bg-sky-400" : "bg-violet-400",
                  )}
                />
                <span className="w-40 shrink-0 font-mono text-[12px] text-slate-400">{formatDateTime(a.at)}</span>
                <span className="text-slate-100">{a.text}</span>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel id="events" title="Upcoming Events" icon={CalendarCheck}>
          <ul className="space-y-2.5">
            {UPCOMING_EVENTS.map((e) => (
              <li key={e.title} className="flex items-center gap-3">
                <span className="flex w-12 shrink-0 flex-col items-center rounded-lg border border-white/10 bg-white/5 py-1">
                  <b className="text-[17px] leading-tight text-white">{e.day}</b>
                  <span className="text-[11px] text-slate-400">{e.mon}</span>
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13.5px] font-medium text-white">{e.title}</span>
                  <span className="block truncate text-[12px] text-slate-400">{e.meta}</span>
                </span>
                <span className={cn("shrink-0 rounded-full border px-2.5 py-0.5 text-[11px]", TONE[e.tone])}>{e.tag}</span>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </div>
  );
}

function Legend({ c, k, v }: { c: string; k: string; v: number }) {
  return (
    <li className="flex items-center gap-2">
      <span className="size-2.5 rounded-full" style={{ background: c }} />
      <span className="w-16">{k}</span>
      <b className="font-mono text-white">{v.toLocaleString("en-IN")}</b>
    </li>
  );
}

function Donut({ segments, label, sub }: { segments: { v: number; c: string }[]; label: string; sub: string }) {
  const total = segments.reduce((s, x) => s + x.v, 0) || 1;
  const r = 52;
  const C = 2 * Math.PI * r;
  let offset = 0;
  return (
    <div className="flex flex-col items-center">
      <svg width="132" height="132" viewBox="0 0 132 132" aria-label={`${label} ${sub}`}>
        <circle cx="66" cy="66" r={r} stroke="rgba(255,255,255,0.08)" strokeWidth="14" fill="none" />
        {segments.map((s, i) => {
          const len = (s.v / total) * C;
          const el = (
            <circle
              key={i}
              cx="66"
              cy="66"
              r={r}
              stroke={s.c}
              strokeWidth="14"
              fill="none"
              strokeDasharray={`${len} ${C - len}`}
              strokeDashoffset={-offset}
              transform="rotate(-90 66 66)"
            />
          );
          offset += len;
          return el;
        })}
        <text x="66" y="72" textAnchor="middle" fontSize="22" fontWeight="700" fill="#fff" fontFamily="Inter">
          {label}
        </text>
      </svg>
      <span className="text-[12px] text-slate-400">{sub}</span>
    </div>
  );
}

/** Unacknowledged SOS / breakdown alerts from drivers. Shown to Principal and Admin. */
export function SafetyAlerts() {
  const { state, ackAlert } = useSchool();
  const { user } = useSession();
  const open = state.alerts.filter((a) => !a.ack);
  if (!open.length) return null;
  return (
    <div className="space-y-2">
      {open.map((a) => (
        <div key={a.id} className="flex flex-wrap items-center gap-3 rounded-2xl border border-red-400/60 bg-red-600/25 px-4 py-3 text-red-50 shadow-xl backdrop-blur-xl animate-slide-up">
          <Siren className="size-5 animate-pulse" />
          <p className="flex-1 text-[14px]">
            <b>{a.kind === "SOS" ? "EMERGENCY SOS" : a.kind === "Breakdown" ? "Breakdown / hazard" : "Delay"}</b> from Bus #{a.bus} (Ramesh Yadav) at {formatDateTime(a.at)}.
            Transport manager notified.
          </p>
          <a href="tel:+917314042210" className="rounded-lg border border-white/30 px-3 py-1.5 text-[12.5px] hover:bg-white/10">
            Call driver
          </a>
          <GlassButton tone="neutral" onClick={() => ackAlert(a.id, user.name)}>
            <CheckCircle2 /> Acknowledge
          </GlassButton>
        </div>
      ))}

    </div>
  );
}
