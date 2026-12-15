"use client";

import * as React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertTriangle,
  Bus as BusIcon,
  CheckCircle2,
  DoorOpen,
  Flag,
  Phone,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { Kpi, KpiStrip, PageHeader } from "@/components/shared/Kpi";
import { FeeStatusBadge } from "@/components/shared/FeeStatusBadge";
import { useEnsureRole } from "@/components/shared/useEnsureRole";
import { useGateContext } from "@/components/gate/useGateContext";
import { ParentRequestQueue } from "@/components/shared/ParentRequestQueue";
import { PrincipalOverview } from "@/components/principal/PrincipalOverview";
import { useScrollToHash } from "@/components/shell/useHash";
import { Button } from "@/components/ui/button";
import { Badge, Card, CardHeader, Dot, Empty, Mono } from "@/components/ui/primitives";
import { Dialog, DialogContent } from "@/components/ui/radix";
import { useSchool } from "@/context/SchoolContext";
import { CLASS_ROMAN, SCHOOL, classLabel } from "@/data/mockSchoolData";
import type { Department, Expense, Student } from "@/data/types";
import { dpdpChecks, dpdpScore } from "@/lib/dpdp";
import { cn, formatDate, formatINR, formatINRCompact, formatPhone, formatTime } from "@/lib/utils";

export default function TrusteePage() {
  useEnsureRole("trustee");
  useScrollToHash();
  const { kpis, quarterStats, state } = useSchool();
  const { ctx } = useGateContext();
  const hello = ctx?.festival ? ctx.festival.greeting : (ctx?.greeting.en ?? "Namaste");

  return (
    <div className="space-y-4">
      <PrincipalOverview />

      <section id="finance" className="scroll-mt-28 space-y-4">
        <KpiStrip>
          <Kpi label="Total fee target (2026-27)" value={formatINRCompact(kpis.target)} sub={`${hello}, ${SCHOOL.principal.split(" ").slice(0, 2).join(" ")}`} />
          <Kpi
            label="Collected YTD"
            value={formatINRCompact(kpis.collected)}
            tone="paid"
            sub={`${((kpis.collected / kpis.target) * 100).toFixed(1)}% of annual target`}
          />
          <Kpi label="Overdue pending" value={formatINRCompact(kpis.overdue)} tone="overdue" sub={`${kpis.overdueStudents} students past due date`} />
          <Kpi
            label="Recovery rate via Autopilot"
            value={`${(kpis.recoveryRate * 100).toFixed(1)}%`}
            tone="brand"
            sub={`${formatINRCompact(kpis.autopilotRecovered)} paid after reminders`}
          />
          <Kpi
            label="Today's student attendance"
            value={kpis.attendancePct === null ? "—" : `${(kpis.attendancePct * 100).toFixed(1)}%`}
            sub={`${kpis.attendanceClassesSubmitted}/${kpis.attendanceClassesTotal} classes submitted`}
            className="col-span-2 md:col-span-1"
          />
        </KpiStrip>

        <div className="grid gap-4 xl:grid-cols-[1.45fr_1fr]">
          <Card>
            <CardHeader title="Expected vs collected fees" description="Quarter-wise, all classes. Q4 falls due on 05 Mar 2027." />
            <div className="h-[280px] px-2 pb-3 pt-4">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={quarterStats} barGap={4} margin={{ left: 8, right: 8 }}>
                  <CartesianGrid vertical={false} stroke="rgba(148,163,184,0.15)" />
                  <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: "#94A3B8" }} />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    width={64}
                    tick={{ fontSize: 11, fill: "#94A3B8", fontFamily: "JetBrains Mono" }}
                    tickFormatter={(v: number) => formatINRCompact(v)}
                  />
                  <Tooltip
                    cursor={{ fill: "rgba(148,163,184,0.08)" }}
                    formatter={(v: number) => formatINR(v)}
                    contentStyle={{ borderRadius: 8, border: "1px solid rgba(255,255,255,0.1)", background: "#0F172A", color: "#E2E8F0", fontSize: 12 }}
                  />
                  <Legend iconType="square" iconSize={9} wrapperStyle={{ fontSize: 12, color: "#CBD5E1" }} />
                  <Bar dataKey="expected" name="Expected" fill="#475569" radius={[3, 3, 0, 0]} maxBarSize={44} isAnimationActive={false} />
                  <Bar dataKey="collected" name="Collected" fill="#3B82F6" radius={[3, 3, 0, 0]} maxBarSize={44} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
          <LiveActivity feed={state.activityFeed} />
        </div>
      </section>

      <div className="grid items-start gap-4 xl:grid-cols-[1.45fr_1fr]">
        <section id="defaulters" className="scroll-mt-28">
          <DefaulterHeatmap />
        </section>
        <section id="safety" className="scroll-mt-28">
          <SafetyPulse />
        </section>
      </div>

      <div className="grid items-start gap-4 2xl:grid-cols-[1.45fr_1fr]">
        <section id="expenses" className="scroll-mt-28">
          <ExpenseControl />
        </section>
        <section id="approvals" className="scroll-mt-28">
          <ParentRequestQueue compact />
        </section>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */

function LiveActivity({ feed }: { feed: { id: string; text: string; at: string; tone: "paid" | "overdue" | "brand" | "neutral" }[] }) {
  return (
    <Card className="flex flex-col">
      <CardHeader
        title="Live activity"
        description="Updates from every panel as they happen"
        action={
          <span className="inline-flex items-center gap-1.5 text-2xs text-paid-700">
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-paid opacity-60" />
              <span className="relative inline-flex size-2 rounded-full bg-paid" />
            </span>
            Live
          </span>
        }
      />
      <ul className="max-h-[280px] flex-1 divide-y divide-line overflow-y-auto scrollbar-thin">
        {feed.length === 0 ? (
          <Empty>
            No activity yet today. Try paying Aarav&apos;s fee in the Parent panel or submitting attendance as the teacher.
          </Empty>
        ) : (
          feed.map((f) => (
            <li key={f.id} className="flex items-start gap-2.5 px-4 py-2.5 text-[13px] animate-slide-up">
              <span className="mt-1.5">
                <Dot tone={f.tone} />
              </span>
              <span className="flex-1 text-ink-soft">{f.text}</span>
              <Mono className="text-ink-faint">{formatTime(f.at)}</Mono>
            </li>
          ))
        )}
      </ul>
    </Card>
  );
}

/* ------------------------------------------------------------------ */

function DefaulterHeatmap() {
  const { students, feeStatus } = useSchool();
  const [selected, setSelected] = React.useState<string | null>(null);

  const grid = React.useMemo(() => {
    const map = new Map<string, { total: number; overdue: Student[]; amount: number }>();
    for (const s of students) {
      const k = `${s.classLevel}-${s.section}`;
      if (!map.has(k)) map.set(k, { total: 0, overdue: [], amount: 0 });
      const cell = map.get(k)!;
      cell.total++;
      const st = feeStatus(s);
      if (st.kind === "overdue") {
        cell.overdue.push(s);
        cell.amount += st.amount;
      }
    }
    return map;
  }, [students, feeStatus]);

  const color = (pct: number) => {
    if (pct < 0.08) return "bg-paid-50 text-paid-700";
    if (pct < 0.16) return "bg-due-50 text-due";
    if (pct < 0.24) return "bg-due-100 text-due";
    if (pct < 0.32) return "bg-overdue-100 text-overdue-700";
    return "bg-overdue text-white";
  };

  const sel = selected ? grid.get(selected) : null;

  return (
    <Card>
      <CardHeader
        title="Class-wise defaulter heatmap"
        description="% of students with an overdue instalment. Click a cell for the list."
        action={
          <div className="hidden items-center gap-1 text-2xs text-ink-muted sm:flex">
            <span className="size-2.5 rounded-sm bg-paid-50 ring-1 ring-paid-100" /> &lt;8%
            <span className="ml-1 size-2.5 rounded-sm bg-due-100" /> 16–24%
            <span className="ml-1 size-2.5 rounded-sm bg-overdue" /> 32%+
          </div>
        }
      />
      <div className="overflow-x-auto p-3">
        <table className="w-full min-w-[520px] border-separate border-spacing-1 text-[12px]">
          <thead>
            <tr className="text-2xs text-ink-muted">
              <th className="w-12 text-left font-medium">Sec.</th>
              {CLASS_ROMAN.slice(1).map((c) => (
                <th key={c} className="font-medium">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(["A", "B", "C"] as const).map((sec) => (
              <tr key={sec}>
                <td className="font-medium text-ink-muted">{sec}</td>
                {CLASS_ROMAN.slice(1).map((_, i) => {
                  const k = `${i + 1}-${sec}`;
                  const cell = grid.get(k);
                  if (!cell) return <td key={k} />;
                  const pct = cell.overdue.length / cell.total;
                  return (
                    <td key={k} className="p-0">
                      <button
                        type="button"
                        onClick={() => setSelected(k)}
                        className={cn(
                          "w-full rounded px-1 py-2 text-center font-mono num transition-transform hover:scale-[1.06]",
                          color(pct),
                        )}
                        title={`${classLabel(i + 1, sec)}: ${cell.overdue.length}/${cell.total} overdue, ${formatINR(cell.amount)}`}
                      >
                        {Math.round(pct * 100)}%
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Dialog open={Boolean(selected)} onOpenChange={(o) => !o && setSelected(null)}>
        {sel && selected ? (
          <DialogContent
            wide
            title={`Class ${classLabel(Number(selected.split("-")[0]), selected.split("-")[1])} defaulters`}
            description={`${sel.overdue.length} of ${sel.total} students · ${formatINR(sel.amount)} overdue`}
          >
            {sel.overdue.length === 0 ? (
              <Empty>Everyone in this section is up to date.</Empty>
            ) : (
              <table className="w-full text-[13px]">
                <thead>
                  <tr className="border-b border-line text-left text-xs text-ink-muted">
                    <th className="py-2 font-medium">Student</th>
                    <th className="py-2 font-medium">Parent</th>
                    <th className="py-2 text-right font-medium">Overdue</th>
                    <th className="py-2 text-right font-medium">Status</th>
                    <th className="py-2" />
                  </tr>
                </thead>
                <tbody>
                  {sel.overdue.map((s) => {
                    const st = feeStatus(s);
                    return (
                      <tr key={s.id} className="border-b border-line last:border-0">
                        <td className="py-2">
                          <div className="font-medium">{s.name}</div>
                          <Mono className="text-ink-muted">{s.id}</Mono>
                        </td>
                        <td className="py-2 text-ink-soft">{s.parentName}</td>
                        <td className="py-2 text-right">
                          <Mono>{st.kind === "overdue" ? formatINR(st.amount) : "—"}</Mono>
                        </td>
                        <td className="py-2 text-right">
                          <FeeStatusBadge status={st} />
                        </td>
                        <td className="py-2 text-right">
                          <Button asChild variant="ghost" size="sm">
                            <a href={`tel:+91${s.parentPhone}`} title={formatPhone(s.parentPhone)}>
                              <Phone /> Call
                            </a>
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </DialogContent>
        ) : null}
      </Dialog>
    </Card>
  );
}

/* ------------------------------------------------------------------ */

function SafetyPulse() {
  const { buses, state, students, consentFor, studentMap } = useSchool();
  const checks = React.useMemo(() => dpdpChecks(students, consentFor), [students, consentFor]);
  const coverage = students.filter((s) => consentFor(s.id).verifiedVia !== "—").length / students.length;
  const score = dpdpScore(checks, coverage);
  const onRoute = buses.filter((b) => b.morning !== "completed" || (b.number === 4 && state.trip.status === "in-transit"));
  const gp = state.gatePasses;
  const mismatches = state.safetyEvents.filter((e) => e.kind === "mismatch");

  return (
    <Card>
      <CardHeader title="Live safety pulse" description="Events only. No CCTV feeds leave the campus." />
      <div className="grid grid-cols-3 divide-x divide-line border-b border-line">
        <div className="px-4 py-3">
          <p className="flex items-center gap-1 text-2xs text-ink-muted">
            <BusIcon className="size-3" /> Buses on route
          </p>
          <p className="font-mono text-lg font-semibold num">
            {onRoute.length}
            <span className="text-xs font-normal text-ink-muted">/{buses.length}</span>
          </p>
        </div>
        <div className="px-4 py-3">
          <p className="flex items-center gap-1 text-2xs text-ink-muted">
            <DoorOpen className="size-3" /> Gate passes today
          </p>
          <p className="font-mono text-lg font-semibold num">
            {gp.filter((g) => g.status === "approved").length}
            <span className="text-xs font-normal text-ink-muted"> ok · {gp.filter((g) => g.status === "pending").length} pending</span>
          </p>
        </div>
        <div className="px-4 py-3">
          <p className="flex items-center gap-1 text-2xs text-ink-muted">
            <ShieldCheck className="size-3" /> DPDP readiness
          </p>
          <p className={cn("font-mono text-lg font-semibold num", score >= 85 ? "text-paid" : "text-due")}>{score}/100</p>
        </div>
      </div>
      <ul className="divide-y divide-line text-[13px]">
        {buses
          .filter((b) => b.morning !== "completed")
          .map((b) => (
            <li key={b.number} className="flex items-center gap-2 px-4 py-2">
              {b.morning === "gps-silent" ? (
                <AlertTriangle className="size-3.5 text-overdue" />
              ) : (
                <BusIcon className="size-3.5 text-brand" />
              )}
              <span className="whitespace-nowrap font-medium">Bus #{b.number}</span>
              <span className="truncate text-ink-muted">{b.route}</span>
              <span className="ml-auto shrink-0">
                {b.morning === "gps-silent" ? (
                  <Badge tone="overdue">GPS silent 6 min · in-charge alerted</Badge>
                ) : (
                  <Badge tone="due">ETA {b.eta}</Badge>
                )}
              </span>
            </li>
          ))}
        {mismatches.map((m) => {
          const s = studentMap.get(m.studentId);
          return (
            <li key={m.id} className="flex items-start gap-2 bg-overdue-50/60 px-4 py-2">
              <AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-overdue" />
              <span className="text-overdue-700">
                <b>{s?.name}</b>: entered gate but marked absent. Front desk alerted.
              </span>
            </li>
          );
        })}
        {checks.map((c) => (
          <li key={c.label} className="flex items-start gap-2 px-4 py-2">
            {c.ok ? (
              <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-paid" />
            ) : (
              <XCircle className="mt-0.5 size-3.5 shrink-0 text-due" />
            )}
            <span className="flex-1">
              {c.label}
              <span className="block text-2xs text-ink-muted">{c.detail}</span>
            </span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

/* ------------------------------------------------------------------ */

function ExpenseControl() {
  const { state, budgets, decideExpense } = useSchool();
  const expenses = state.expenses;

  const byDept = (Object.keys(budgets) as Department[]).map((d) => {
    const list = expenses.filter((e) => e.department === d && e.approval !== "flagged");
    const spent = list.reduce((s, e) => s + e.amount, 0);
    return { dept: d, spent, limit: budgets[d], pct: spent / budgets[d] };
  });

  const isRedFlag = (e: Expense) => e.mode === "Petty Cash" && e.amount >= 10_000 && e.approval === "pending";
  const flagged = expenses.filter((e) => e.approval !== "approved");

  return (
    <Card>
      <CardHeader
        title="Owner leakage & expense control"
        description="Private to the trustee. December 2026 spend against monthly limits."
        action={<Badge tone="brand">Visible only to you</Badge>}
      />
      <div className="grid gap-0 lg:grid-cols-[1fr_1.35fr]">
        <ul className="space-y-3.5 border-b border-line p-4 lg:border-b-0 lg:border-r">
          {byDept.map((d) => (
            <li key={d.dept}>
              <div className="flex items-baseline justify-between text-[13px]">
                <span className="font-medium">{d.dept}</span>
                <Mono className={cn(d.pct > 0.9 ? "text-overdue" : "text-ink-soft")}>
                  {formatINR(d.spent)} / {formatINR(d.limit)}
                </Mono>
              </div>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100">
                <div
                  className={cn("h-full rounded-full", d.pct > 0.9 ? "bg-overdue" : d.pct > 0.7 ? "bg-due" : "bg-brand")}
                  style={{ width: `${Math.min(100, d.pct * 100)}%` }}
                />
              </div>
              {d.pct > 0.9 ? (
                <p className="mt-1 flex items-center gap-1 text-2xs text-overdue">
                  <AlertTriangle className="size-3" /> {Math.round(d.pct * 100)}% of limit used with 16 days left
                </p>
              ) : null}
            </li>
          ))}
        </ul>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-[13px]">
            <thead>
              <tr className="border-b border-line text-left text-xs text-ink-muted">
                <th className="px-4 py-2 font-medium">Needs your decision</th>
                <th className="px-2 py-2 font-medium">Mode</th>
                <th className="px-2 py-2 text-right font-medium">Amount</th>
                <th className="px-4 py-2 text-right font-medium">Action</th>
              </tr>
            </thead>
            <tbody>
              {flagged.length === 0 ? (
                <tr>
                  <td colSpan={4}>
                    <Empty>All December expenses are approved.</Empty>
                  </td>
                </tr>
              ) : (
                flagged.map((e) => (
                  <tr key={e.id} className={cn("border-b border-line last:border-0", isRedFlag(e) && "bg-overdue-50/50")}>
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-1.5 font-medium">
                        {isRedFlag(e) ? <Flag className="size-3.5 text-overdue" /> : null}
                        {e.description}
                      </div>
                      <div className="text-2xs text-ink-muted">
                        {e.department} · {e.vendor} · {formatDate(e.date)} · raised by {e.raisedBy}
                      </div>
                    </td>
                    <td className="px-2 py-2.5">
                      <Badge tone={e.mode === "Petty Cash" ? "due" : "neutral"}>{e.mode}</Badge>
                    </td>
                    <td className="px-2 py-2.5 text-right">
                      <Mono>{formatINR(e.amount)}</Mono>
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      {e.approval === "flagged" ? (
                        <div className="flex items-center justify-end gap-2">
                          <Badge tone="overdue">Flagged for inquiry</Badge>
                          <Button variant="ghost" size="sm" onClick={() => decideExpense(e.id, "pending")}>
                            Undo
                          </Button>
                        </div>
                      ) : (
                        <div className="flex justify-end gap-1.5">
                          <Button variant="secondary" size="sm" onClick={() => decideExpense(e.id, "flagged")}>
                            Flag
                          </Button>
                          <Button variant="success" size="sm" onClick={() => decideExpense(e.id, "approved")}>
                            Approve
                          </Button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
          <p className="border-t border-line px-4 py-2 text-2xs text-ink-muted">
            Red flag rule: petty-cash spend of ₹10,000+ without approval. Flagged items are excluded from department
            totals until resolved.
          </p>
        </div>
      </div>
    </Card>
  );
}
