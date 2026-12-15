"use client";

import * as React from "react";
import { Bus, CheckCircle2, ClipboardList, Download, GraduationCap, IndianRupee, Megaphone, Plus, Send, UserPlus, UsersRound } from "lucide-react";
import { GlassButton, GlassKpi, KpiRow, Panel } from "@/components/shell/Glass";
import { SafetyAlerts } from "@/components/principal/PrincipalOverview";
import { useSchool } from "@/context/SchoolContext";
import { DEPARTMENTS, PENDING_APPROVALS, STAFF, STAFF_TOTALS } from "@/data/panelData";
import { api } from "@/lib/api";
import { cn, downloadBlob, formatDate, formatINRCompact } from "@/lib/utils";

type Filter = "All Staff" | "Teaching" | "Non-Teaching" | "On Leave";

export function AdminOverview() {
  const { students, kpis, buses, state, decideApproval, broadcast } = useSchool();
  const [filter, setFilter] = React.useState<Filter>("All Staff");
  const [onboarded, setOnboarded] = React.useState<{ name: string; loginId: string; cls: string }[]>([]);
  const [msg, setMsg] = React.useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = React.useState(false);

  const present = Math.round(students.length * (kpis.attendancePct ?? 0.973));
  const staff = STAFF.filter((s) =>
    filter === "All Staff" ? true : filter === "On Leave" ? s.status === "On Leave" : filter === "Teaching" ? s.cls !== "—" : s.cls === "—",
  );
  const collectedPct = kpis.collected / kpis.target;
  const fleetOnRoute = buses.filter((b) => b.morning !== "completed").length + (state.trip.status === "in-transit" ? 1 : 0);

  async function addTeacher(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const name = String(f.get("name") ?? "");
    const loginId = String(f.get("loginId") ?? "");
    const cls = String(f.get("classKey") ?? "").toUpperCase();
    setBusy(true);
    setMsg(null);
    // Server-side: School Admins may onboard teachers only; the teacher activates by OTP and sets their own password.
    const r = await api<{ user: { loginId: string } }>("/api/users", {
      body: { role: "teacher", name, loginId, mobile: f.get("mobile"), classKey: cls },
    });
    setBusy(false);
    if (!r.ok) return setMsg({ ok: false, text: r.data.error ?? "Could not add teacher" });
    form.reset();
    setOnboarded((o) => [{ name, loginId: r.data.user.loginId, cls }, ...o]);
    setMsg({ ok: true, text: `${name} added. They activate their account by OTP on first login.` });
  }

  const exportAttendance = () => {
    const rows = ["name,department,class,status,check_in", ...STAFF.map((s) => [s.name, s.dept, s.cls, s.status, s.time].map((v) => `"${v}"`).join(","))];
    downloadBlob(rows.join("\n"), "staff-attendance-15-dec-2026.csv", "text/csv");
  };

  return (
    <div className="space-y-4">
      <SafetyAlerts />
      <KpiRow>
        <GlassKpi title="Total Students" value={students.length.toLocaleString("en-IN")} icon={GraduationCap} tone="blue" sub={`${present.toLocaleString("en-IN")} present today • ${(students.length - present).toLocaleString("en-IN")} absent`} />
        <GlassKpi
          title="Teaching & Admin Staff"
          value={`${STAFF_TOTALS.total} Staff • ${STAFF_TOTALS.present} Present`}
          valueTone="amber"
          icon={UsersRound}
          tone="amber"
          progress={STAFF_TOTALS.present / STAFF_TOTALS.total}
          sub={`${STAFF_TOTALS.onLeave} on leave • 0 unexcused`}
        />
        <GlassKpi
          title="Fee Collection (2026-27)"
          value={`${(collectedPct * 100).toFixed(1)}%`}
          valueTone="green"
          icon={IndianRupee}
          tone="green"
          sub={`${formatINRCompact(kpis.collected)} collected • Target ${formatINRCompact(kpis.target)}`}
          href="#fees"
        />
        <GlassKpi title="Active Bus Fleet" value={`${buses.length} Buses • ${fleetOnRoute} on route`} valueTone="blue" icon={Bus} tone="violet" sub="All vehicles tracked • trip-scoped GPS" />
      </KpiRow>

      <div className="grid gap-4 xl:grid-cols-[1.15fr_1fr]">
        <Panel
          title="Staff & Teacher Attendance Overview"
          icon={ClipboardList}
          action={
            <div className="hidden gap-1 sm:flex">
              {(["All Staff", "Teaching", "Non-Teaching", "On Leave"] as Filter[]).map((f) => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={cn("rounded-md px-2 py-1 text-[11.5px]", filter === f ? "bg-white/15 text-white" : "text-slate-400 hover:text-white")}
                >
                  {f}
                </button>
              ))}
            </div>
          }
        >
          <table className="w-full text-[13px]">
            <thead>
              <tr className="text-left text-[12px] text-slate-400">
                <th className="pb-2 font-medium">Staff</th>
                <th className="pb-2 font-medium">Status</th>
                <th className="pb-2 text-right font-medium">RFID check-in</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {staff.map((s) => (
                <tr key={s.name}>
                  <td className="py-2 text-slate-100">
                    {s.name} <span className="text-slate-400">({s.dept}{s.cls !== "—" ? `, ${s.cls}` : ""})</span>
                  </td>
                  <td className={cn("py-2", s.status === "Present" ? "text-emerald-300" : s.status === "Late" ? "text-amber-300" : "text-sky-300")}>
                    {s.status} {s.status === "Present" ? "✓" : s.status === "Late" ? "⚠" : ""}
                  </td>
                  <td className="py-2 text-right font-mono text-slate-300">{s.time}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="mt-3 flex flex-wrap gap-2">
            <GlassButton onClick={() => broadcast("Notice broadcast to all faculty: PTM duty roster for 19 Dec published")}>
              <Megaphone /> Broadcast Notice to Faculty
            </GlassButton>
            <GlassButton onClick={exportAttendance}>
              <Download /> Download Attendance Report
            </GlassButton>
          </div>
        </Panel>

        <Panel title="Quick Add New Teacher & Onboarding" icon={UserPlus}>
          <form onSubmit={addTeacher} className="grid gap-3 sm:grid-cols-2">
            <Field name="name" label="Full Name" placeholder="e.g., Dr. Amit Deshmukh" required />
            <Field name="loginId" label="Login ID" placeholder="e.g., svn.amit.d" required />
            <Field name="classKey" label="Assigned Class" placeholder="e.g., 9-B" />
            <Field name="mobile" label="Mobile (for OTP activation)" placeholder="98260 12345" required />
            <button
              disabled={busy}
              className="flex h-11 items-center justify-center gap-2 rounded-lg bg-gradient-to-b from-amber-300 to-amber-500 text-[13.5px] font-semibold text-amber-950 hover:brightness-105 disabled:opacity-60 sm:col-span-2"
            >
              <Plus className="size-4" /> {busy ? "Adding…" : "Add Teacher"}
            </button>
          </form>
          {msg ? <p className={cn("mt-2 text-[12.5px]", msg.ok ? "text-emerald-300" : "text-red-300")}>{msg.text}</p> : null}
          <p className="mb-1 mt-4 text-[12px] font-medium text-slate-400">Recent Faculty Onboarding Queue</p>
          <ul className="space-y-1.5 text-[13px]">
            {onboarded.map((o) => (
              <li key={o.loginId} className="flex justify-between">
                <span className="text-slate-100">
                  {o.name} <span className="font-mono text-[11px] text-slate-400">{o.loginId}</span>
                </span>
                <span className="text-amber-300">Awaiting OTP activation</span>
              </li>
            ))}
            <li className="flex justify-between">
              <span className="text-slate-100">Ms. Neha Kapoor (English)</span>
              <span className="text-emerald-300">Document Verification ✓</span>
            </li>
            <li className="flex justify-between">
              <span className="text-slate-100">Mr. Vikas Singh (Physics)</span>
              <span className="text-emerald-300">Class Assigned ✓</span>
            </li>
          </ul>
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel title="Departmental Performance" icon={GraduationCap}>
          <ul className="space-y-3">
            {DEPARTMENTS.map((d) => (
              <li key={d.name}>
                <div className="flex justify-between text-[13px]">
                  <span className="text-slate-100">{d.name}</span>
                  <span className="text-slate-300">
                    {d.avg}% avg <span className="text-slate-500">({d.staff} staff)</span>
                  </span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/10">
                  <div className={cn("h-full origin-left rounded-full bg-gradient-to-r", d.color)} style={{ transform: `scaleX(${d.avg / 100})` }} />
                </div>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title="School Announcements & Circulars" icon={Megaphone} action={<a href="#circulars" className="text-[12px] text-sky-300 hover:underline">+ Publish</a>}>
          <ul className="space-y-2.5">
            {state.circulars.slice(0, 4).map((c, i) => (
              <li key={c.id} className="flex items-start justify-between gap-2 text-[13px]">
                <span className="min-w-0">
                  <span className="block truncate font-medium text-white">{c.title}</span>
                  <span className="block text-[12px] text-slate-400">{formatDate(c.sentAt)} • {c.audience}</span>
                </span>
                <span className={cn("shrink-0 rounded-md border px-2 py-0.5 text-[11px]", i === 0 ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-200" : "border-sky-400/40 bg-sky-500/15 text-sky-200")}>
                  {i === 0 ? "Active" : "Published"}
                </span>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title="Pending Admin Approvals" icon={CheckCircle2}>
          <ul className="space-y-3">
            {PENDING_APPROVALS.map((a) => {
              const d = state.approvals[a.id];
              return (
                <li key={a.id} className="flex items-start justify-between gap-2 text-[13px]">
                  <span>
                    <span className="block font-medium text-white">{a.title}</span>
                    <span className="block text-[12px] text-slate-400">{a.sub}</span>
                  </span>
                  {d ? (
                    <span className={cn("shrink-0 text-[12px]", d === "rejected" ? "text-red-300" : "text-emerald-300")}>
                      {d === "approved" ? "Approved ✓" : d === "rejected" ? "Rejected" : "Reviewed ✓"}
                    </span>
                  ) : (
                    <span className="flex shrink-0 gap-1">
                      {a.kind === "review" ? (
                        <GlassButton tone="gold" className="px-2 py-1" onClick={() => decideApproval(a.id, "reviewed")}>
                          Review
                        </GlassButton>
                      ) : (
                        <GlassButton tone="green" className="px-2 py-1" onClick={() => decideApproval(a.id, "approved")}>
                          Approve
                        </GlassButton>
                      )}
                      {a.kind === "approve-reject" ? (
                        <GlassButton tone="red" className="px-2 py-1" onClick={() => decideApproval(a.id, "rejected")}>
                          Reject
                        </GlassButton>
                      ) : null}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
          <p className="mt-3 flex items-center gap-1.5 text-[12px] text-amber-300">
            <Send className="size-3.5" /> {PENDING_APPROVALS.filter((a) => !state.approvals[a.id]).length} pending approvals requiring action
          </p>
        </Panel>
      </div>
    </div>
  );
}

function Field({ name, label, placeholder, required }: { name: string; label: string; placeholder: string; required?: boolean }) {
  return (
    <label className="block text-[12.5px] text-slate-300">
      {label}
      <input
        name={name}
        required={required}
        placeholder={placeholder}
        className="mt-1 h-10 w-full rounded-lg border border-white/10 bg-white/5 px-3 text-[13px] text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
      />
    </label>
  );
}
