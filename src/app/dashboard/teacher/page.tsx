"use client";

import * as React from "react";
import {
  BarChart3,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Clock3,
  GraduationCap,
  Megaphone,
  MessageSquare,
  ClipboardCheck,
  Cloud,
  CloudOff,
  DoorOpen,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { useEnsureRole } from "@/components/shared/useEnsureRole";
import { Button } from "@/components/ui/button";
import { Badge, Card, Empty, Input, Label, Mono, Select, Textarea } from "@/components/ui/primitives";
import { Switch } from "@/components/ui/radix";
import { useSchool } from "@/context/SchoolContext";
import { useSession } from "@/context/SessionContext";
import { GlassButton, GlassKpi, KpiRow, Panel } from "@/components/shell/Glass";
import { useScrollToHash } from "@/components/shell/useHash";
import { GRADING_QUEUE, PARENT_MESSAGES, STAFF_NOTICES, TEACHER_SCHEDULE } from "@/data/panelData";
import { api } from "@/lib/api";
import { DEMO_TEACHER, DEMO_TODAY, SCHOOL, classLabel } from "@/data/mockSchoolData";
import type { GatePass } from "@/data/types";
import { cn, formatDate, formatTime, initials } from "@/lib/utils";


export default function TeacherPage() {
  useEnsureRole("teacher");
  useScrollToHash();
  const conn = useConnectivity();
  const { students, state } = useSchool();
  const { user } = useSession();
  const classKey = user.classKey ?? DEMO_TEACHER.classKey;
  const classStudents = students.filter((s) => `${s.classLevel}-${s.section}` === classKey);
  const sheet = state.attendance.find((a) => a.classKey === classKey);
  const presentPct = sheet ? (classStudents.length - sheet.absentIds.length) / classStudents.length : null;
  const nowMin = new Date().getHours() * 60 + new Date().getMinutes();
  const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
  const current = TEACHER_SCHEDULE.findIndex((p) => nowMin >= toMin(p.start) && nowMin < toMin(p.end));
  const next = TEACHER_SCHEDULE.find((p) => toMin(p.start) > nowMin);
  const hwCount = state.homework.filter((h) => h.classKey === classKey).length;

  return (
    <OfflineCtx.Provider value={conn}>
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-[12.5px] text-slate-200">
            Class: <b className="text-white">{classLabel(Number(classKey.split("-")[0]), classKey.split("-")[1])} (Science)</b>
          </span>
          <span className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-[12.5px] text-slate-200">{classStudents.length} Students</span>
          <span className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-[12.5px] text-slate-200">
            Period: <b className="text-white">{current >= 0 ? `Period ${current + 1} (In Progress)` : next ? `Next at ${next.slot.split(" – ")[0]}` : "Day complete"}</b>
          </span>
          <SyncBadge />
          <div className="ml-auto flex gap-2">
            <GlassButton tone="blue" onClick={() => (window.location.hash = "attendance")}>
              <ClipboardCheck /> Mark Attendance
            </GlassButton>
            <GlassButton onClick={() => (window.location.hash = "homework")}>
              <BookOpen /> Add Assignment
            </GlassButton>
          </div>
        </div>

        <div id="overview" className="scroll-mt-28">
          <KpiRow>
            <GlassKpi
              title={`Class Attendance (${classLabel(Number(classKey.split("-")[0]), classKey.split("-")[1])})`}
              value={presentPct === null ? "Not marked" : `${(presentPct * 100).toFixed(1)}%`}
              icon={ClipboardCheck}
              tone="blue"
              sub={sheet ? `${classStudents.length - sheet.absentIds.length} present • ${sheet.absentIds.length} absent today` : "Tap Mark Attendance (30 seconds)"}
              href="#attendance"
            />
            <GlassKpi title="Assignments Pending" value="28 / 38 Submitted" valueTone="amber" icon={BookOpen} tone="amber" progress={28 / 38} sub={`Science Ch 11 Exercise • ${hwCount} posts this week`} href="#homework" />
            <GlassKpi title="Average Class Performance" value="84.6% (A)" valueTone="green" icon={BarChart3} tone="green" sub="Top: 98% • Subject: General Science" />
            <GlassKpi
              title="Today's Periods"
              value={`${TEACHER_SCHEDULE.filter((p) => !p.title.includes("Recess") && !p.title.includes("Preparation")).length} Periods`}
              valueTone="blue"
              icon={Clock3}
              tone="violet"
              sub={next ? `Next: ${next.title} at ${next.slot.split(" – ")[0]}` : "All periods done for today"}
              href="#schedule"
            />
          </KpiRow>
        </div>

        <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <Panel id="attendance" title={`Today's Class Attendance & Activity (${classLabel(Number(classKey.split("-")[0]), classKey.split("-")[1])})`} icon={ClipboardCheck}>
            <Attendance />
          </Panel>
          <div className="space-y-4">
            <Panel id="schedule" title="Daily Teaching Schedule & Live Lecture" icon={CalendarDays}>
              <ul className="space-y-1.5">
                {TEACHER_SCHEDULE.map((p, i) => {
                  const done = nowMin >= toMin(p.end);
                  const live = i === current;
                  return (
                    <li
                      key={p.slot}
                      className={cn(
                        "flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-[13px]",
                        live ? "border-amber-300/50 bg-amber-400/15" : "border-white/10 bg-white/5",
                      )}
                    >
                      <span className="w-36 shrink-0 font-mono text-[12px] text-slate-300">{p.slot}</span>
                      <span className="flex-1 text-slate-100">{p.title}</span>
                      {live ? (
                        <span className="rounded-md border border-amber-300/50 px-2 py-0.5 text-[11px] text-amber-200">In Progress • Live</span>
                      ) : done ? (
                        <span className="rounded-md border border-emerald-400/40 px-2 py-0.5 text-[11px] text-emerald-200">Completed ✓</span>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
              <p className="mt-3 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-[12.5px] text-slate-300">
                Topic today: Newton&apos;s laws of motion demonstrations. Check lab equipment before 11:30 AM.
              </p>
            </Panel>
            <Panel id="gatepass" title="Gate Pass Verification" icon={DoorOpen}>
              <GatePasses />
            </Panel>
          </div>
        </div>

        <div className="grid items-start gap-4 lg:grid-cols-3">
          <Panel id="homework" title="Assignments & Homework" icon={BookOpen}>
            <HomeworkForm />
          </Panel>
          <div className="space-y-4">
            <Panel id="tasks" title="Pending Tasks & Grading Queue" icon={GraduationCap}>
              <ul className="space-y-2.5 text-[13px]">
                {GRADING_QUEUE.map((g) => (
                  <li key={g.title}>
                    <p className="text-white">{g.title}</p>
                    <p className="text-[12px] text-slate-400">{g.sub}</p>
                  </li>
                ))}
              </ul>
            </Panel>
            <Panel title="Circulars & Staff Notices" icon={Megaphone}>
              <ul className="space-y-2 text-[13px] text-slate-200">
                {STAFF_NOTICES.map((n) => (
                  <li key={n}>{n}</li>
                ))}
              </ul>
            </Panel>
          </div>
          <Panel id="messages" title="Parent-Teacher Messages" icon={MessageSquare}>
            <ParentMessages />
          </Panel>
        </div>
      </div>
    </OfflineCtx.Provider>
  );
}

function ParentMessages() {
  const [done, setDone] = React.useState<Record<string, string>>({});
  return (
    <ul className="space-y-3">
      {PARENT_MESSAGES.map((m) => (
        <li key={m.from} className="flex items-start justify-between gap-2 text-[13px]">
          <span>
            <span className="block font-medium text-white">{m.from}</span>
            <span className="block text-slate-400">{m.text}</span>
          </span>
          {done[m.from] ? (
            <span className="shrink-0 text-[12px] text-emerald-300">{done[m.from]}</span>
          ) : (
            <GlassButton
              tone={m.action === "Approve" ? "green" : "neutral"}
              className="shrink-0 px-2.5 py-1"
              onClick={() => setDone((d) => ({ ...d, [m.from]: m.action === "Approve" ? "Approved ✓" : "Replied ✓" }))}
            >
              {m.action}
            </GlassButton>
          )}
        </li>
      ))}
    </ul>
  );
}

/* ---------- Online / offline ---------- */

const OfflineCtx = React.createContext<{ online: boolean; simulateOffline: boolean; setSimulateOffline: (v: boolean) => void }>({
  online: true,
  simulateOffline: false,
  setSimulateOffline: () => undefined,
});

function useConnectivity() {
  const [browserOnline, setBrowserOnline] = React.useState(true);
  const [simulateOffline, setSimulateOffline] = React.useState(false);
  React.useEffect(() => {
    const set = () => setBrowserOnline(navigator.onLine);
    set();
    window.addEventListener("online", set);
    window.addEventListener("offline", set);
    return () => {
      window.removeEventListener("online", set);
      window.removeEventListener("offline", set);
    };
  }, []);
  return { online: browserOnline && !simulateOffline, simulateOffline, setSimulateOffline };
}

function SyncBadge() {
  const conn = React.useContext(OfflineCtx);
  const { state } = useSchool();
  const pending = state.attendance.some((a) => !a.synced);
  if (!conn.online || pending)
    return (
      <Badge tone="due">
        <CloudOff className="size-3" /> {pending ? "Saved locally – will sync" : "Offline"}
      </Badge>
    );
  return (
    <Badge tone="paid">
      <Cloud className="size-3" /> Synced
    </Badge>
  );
}

/* ---------- Attendance ---------- */

function Attendance() {
  const { students, state, submitAttendance, syncPendingAttendance } = useSchool();
  const conn = React.useContext(OfflineCtx);
  const classStudents = React.useMemo(
    () => students.filter((s) => s.classLevel === 8 && s.section === "B").sort((a, b) => a.roll - b.roll),
    [students],
  );
  const existing = state.attendance.find((a) => a.classKey === DEMO_TEACHER.classKey);
  const [absent, setAbsent] = React.useState<Set<string>>(() => new Set(existing?.absentIds ?? []));
  const [editing, setEditing] = React.useState(!existing);
  const [startedAt] = React.useState(() => Date.now());
  const [tookSeconds, setTookSeconds] = React.useState<number | null>(null);

  // Auto-sync once connectivity returns.
  React.useEffect(() => {
    if (conn.online && state.attendance.some((a) => !a.synced)) syncPendingAttendance();
  }, [conn.online, state.attendance, syncPendingAttendance]);

  const toggle = (id: string) =>
    setAbsent((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  if (!editing && existing) {
    const absentees = classStudents.filter((s) => existing.absentIds.includes(s.id));
    return (
      <Card className="p-4 animate-slide-up">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="mt-0.5 size-6 shrink-0 text-paid" />
          <div>
            <p className="font-semibold">
              {classStudents.length - existing.absentIds.length}/{classStudents.length} present
            </p>
            <p className="text-xs text-ink-muted">
              Submitted <Mono>{formatTime(existing.submittedAt)}</Mono>
              {tookSeconds !== null ? ` · done in ${tookSeconds}s` : ""}
            </p>
          </div>
        </div>
        {absentees.length ? (
          <div className="mt-4">
            <p className="mb-1.5 text-xs font-medium text-ink-soft">
              {existing.synced ? "WhatsApp absence alert sent to" : "Alerts will be sent on sync to"}
            </p>
            <ul className="space-y-2">
              {absentees.map((s) => (
                <li key={s.id} className="rounded-md bg-[#ECE5DD] p-2">
                  <div className="rounded bg-white p-2 text-[12px] leading-snug shadow-card">
                    Namaste {s.parentName.split(" ")[0]} ji, <b>{s.name}</b> is marked ABSENT today ({classLabel(8, "B")},{" "}
                    {existing.submittedAt.slice(11, 16)}). If this is unexpected, please call the school at {SCHOOL.phone}.
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="mt-3 text-sm text-ink-soft">Full attendance today. No alerts sent.</p>
        )}
        <Button variant="secondary" className="mt-4 h-11 w-full" onClick={() => setEditing(true)}>
          <RotateCcw /> Edit attendance
        </Button>
      </Card>
    );
  }

  return (
    <>
      <div className="mb-2 flex items-center justify-between text-[13px]">
        <span className="text-ink-soft">
          Tap only the <b className="text-overdue">absent</b> students
        </span>
        <span className="font-mono num">
          <span className="text-paid">{classStudents.length - absent.size}P</span> ·{" "}
          <span className="text-overdue">{absent.size}A</span>
        </span>
      </div>
      <div className="grid grid-cols-3 gap-1.5 min-[400px]:grid-cols-4">
        {classStudents.map((s) => {
          const isAbsent = absent.has(s.id);
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => toggle(s.id)}
              aria-pressed={isAbsent}
              className={cn(
                "flex min-h-[64px] flex-col items-start justify-between rounded-md border p-2 text-left transition-colors active:scale-[0.97]",
                isAbsent ? "border-overdue bg-overdue text-white" : "border-paid-100 bg-paid-50 text-paid-700",
              )}
            >
              <span className="font-mono text-[11px] opacity-80">{String(s.roll).padStart(2, "0")}</span>
              <span className="w-full truncate text-[13px] font-medium leading-tight">{s.name.split(" ")[0]} {s.name.split(" ")[1]?.[0]}.</span>
              <span className="text-[10px] font-semibold uppercase tracking-wide opacity-90">{isAbsent ? "Absent" : "Present"}</span>
            </button>
          );
        })}
      </div>
      <label className="mt-4 flex items-center justify-between rounded-md border border-dashed border-line px-3 py-2 text-xs text-ink-muted">
        Simulate no network (test offline mode)
        <Switch checked={conn.simulateOffline} onCheckedChange={conn.setSimulateOffline} aria-label="Simulate offline" />
      </label>

      <div className="sticky bottom-3 z-10 mt-4 rounded-xl border border-white/10 bg-[#0F172A]/90 p-3 backdrop-blur">
        <div>
          <Button
            size="lg"
            variant={absent.size ? "danger" : "success"}
            className="h-12 w-full text-[15px]"
            onClick={() => {
              submitAttendance(DEMO_TEACHER.classKey, [...absent], conn.online);
              setTookSeconds(Math.round((Date.now() - startedAt) / 1000));
              setEditing(false);
            }}
          >
            {absent.size ? `Submit & notify ${absent.size} parent${absent.size > 1 ? "s" : ""}` : "Submit: all present"}
          </Button>
        </div>
      </div>
    </>
  );
}

/* ---------- Homework ---------- */

function HomeworkForm() {
  const { state, postHomework } = useSchool();
  const [subject, setSubject] = React.useState("Mathematics");
  const [text, setText] = React.useState("");
  const [msg, setMsg] = React.useState("");
  const list = state.homework.filter((h) => h.classKey === DEMO_TEACHER.classKey);

  return (
    <div className="space-y-4">
      <Card className="p-4">
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (!text.trim()) return;
            const hw = postHomework({ classKey: DEMO_TEACHER.classKey, subject, text: text.trim() });
            setText("");
            setMsg(
              hw.status === "published"
                ? "Posted. Parents get one push notification; no WhatsApp group chat."
                : "Outside 7 AM–8 PM. Queued for 7:00 AM tomorrow.",
            );
          }}
        >
          <div>
            <Label htmlFor="hw-sub">Subject</Label>
            <Select id="hw-sub" className="h-11 w-full" value={subject} onChange={(e) => setSubject(e.target.value)}>
              {["Mathematics", "Science", "English", "Hindi", "Social Science", "Sanskrit", "Computer"].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="hw-text">Today&apos;s homework or class note</Label>
            <Textarea
              id="hw-text"
              rows={3}
              maxLength={280}
              placeholder="Ex. 8.2 Q1–Q5 (Comparing Quantities) in fair notebook."
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
          </div>
          <Button type="submit" className="h-11 w-full" disabled={!text.trim()}>
            Post to Class {classLabel(8, "B")} parents
          </Button>
          <p className="text-2xs text-ink-muted">
            One-way broadcast only. Parents cannot reply here. Broadcast window 7:00 AM–8:00 PM.
          </p>
          {msg ? <p className="rounded-md bg-paid-50 px-2.5 py-1.5 text-xs text-paid-700 animate-slide-up">{msg}</p> : null}
        </form>
      </Card>
      <div>
        <p className="mb-2 text-xs font-medium text-ink-soft">Recent posts</p>
        <ul className="space-y-2">
          {list.map((h) => (
            <li key={h.id} className="rounded-lg border border-line bg-white p-3 text-[13px] shadow-card">
              <div className="mb-1 flex items-center gap-2">
                <Badge tone="brand">{h.subject}</Badge>
                {h.status === "queued" ? <Badge tone="due">Queued</Badge> : null}
                <Mono className="ml-auto text-ink-faint">
                  {formatDate(h.postedAt)} {formatTime(h.postedAt)}
                </Mono>
              </div>
              {h.text}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/* ---------- Gate pass ---------- */

function GatePasses() {
  const { state } = useSchool();
  const pending = state.gatePasses.filter((g) => g.status === "pending");
  const done = state.gatePasses.filter((g) => g.status !== "pending");
  return (
    <div className="space-y-3">
      {pending.length === 0 ? (
        <Card>
          <Empty>No pending early-pickup requests.</Empty>
        </Card>
      ) : (
        pending.map((g) => <GatePassCard key={g.id} gp={g} />)
      )}
      {done.length ? (
        <div>
          <p className="mb-2 mt-4 text-xs font-medium text-ink-soft">Today&apos;s log</p>
          <ul className="divide-y divide-line rounded-lg border border-line bg-white text-[13px]">
            {done.map((g) => (
              <GateLogRow key={g.id} gp={g} />
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

function GateLogRow({ gp }: { gp: GatePass }) {
  const { studentMap } = useSchool();
  const s = studentMap.get(gp.studentId);
  return (
    <li className="flex items-center gap-2 px-3 py-2">
      {gp.status === "approved" ? <ShieldCheck className="size-4 text-paid" /> : <ShieldAlert className="size-4 text-overdue" />}
      <span className="flex-1">
        {s?.name} → {gp.guardianName}
        <span className="block text-2xs text-ink-muted">
          {gp.status === "approved" ? `Released ${gp.verifiedAt ? formatTime(gp.verifiedAt) : ""} · ${gp.verifiedBy}` : "Rejected – not released"}
        </span>
      </span>
      <Mono className="text-ink-faint">{gp.id}</Mono>
    </li>
  );
}

function GatePassCard({ gp }: { gp: GatePass }) {
  const { studentMap, markGatePassVerified, rejectGatePass } = useSchool();
  const s = studentMap.get(gp.studentId);
  const [otp, setOtp] = React.useState("");
  const [photoOk, setPhotoOk] = React.useState(false);
  const [error, setError] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [challenge, setChallenge] = React.useState<{ id: string; masked: string } | null>(null);
  if (!s) return null;

  // The code is generated and checked on the server and sent to the guardian's mobile on file.
  const send = async () => {
    setBusy(true);
    setError("");
    const r = await api<{ challengeId: string; masked: string }>("/api/gatepass/otp/send", { body: { studentId: s.id } });
    setBusy(false);
    if (!r.ok) return setError(r.data.error ?? "Could not send the code");
    setChallenge({ id: r.data.challengeId, masked: r.data.masked });
  };

  const verify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!photoOk) return setError("Confirm the photo match first.");
    if (!challenge) return;
    setBusy(true);
    const r = await api<{ ok: boolean }>("/api/gatepass/otp/verify", { body: { studentId: s.id, challengeId: challenge.id, code: otp } });
    setBusy(false);
    setOtp("");
    if (!r.ok) {
      if ((r.data as { restart?: boolean }).restart) setChallenge(null);
      return setError(r.data.error ?? "OTP does not match. Do not release the student.");
    }
    markGatePassVerified(gp.id);
  };

  return (
    <Card className="p-4">
      <div className="flex items-center justify-between">
        <Mono className="text-ink-faint">{gp.id}</Mono>
        <Badge tone="due">Requested {formatTime(gp.requestedAt)}</Badge>
      </div>
      <p className="mt-2 font-semibold">
        {s.name} <span className="font-normal text-ink-muted">· {classLabel(s.classLevel, s.section)}</span>
      </p>
      <p className="text-xs text-ink-muted">{gp.reason}</p>
      <div className="mt-3 flex items-center gap-3 rounded-md border border-line p-2.5">
        <div className="flex size-14 shrink-0 flex-col items-center justify-center rounded-md bg-slate-100 text-ink-soft">
          <span className="text-base font-semibold">{initials(gp.guardianName)}</span>
          <span className="text-[9px] text-ink-faint">photo on file</span>
        </div>
        <div className="min-w-0 flex-1 text-[13px]">
          <p className="font-medium">{gp.guardianName}</p>
          <p className="text-xs text-ink-muted">{gp.relation} · registered guardian</p>
          <label className="mt-1.5 flex items-center gap-2 text-xs">
            <input type="checkbox" className="size-4 accent-brand" checked={photoOk} onChange={(e) => setPhotoOk(e.target.checked)} />
            Face matches photo on file
          </label>
        </div>
      </div>
      {!challenge ? (
        <Button className="mt-3 h-11 w-full" variant="secondary" disabled={busy} onClick={send}>
          Send OTP to guardian&apos;s registered mobile
        </Button>
      ) : (
        <form className="mt-3" onSubmit={verify}>
          <Label htmlFor={`otp-${gp.id}`}>OTP the guardian received on {challenge.masked}</Label>
          <div className="flex gap-2">
            <Input
              id={`otp-${gp.id}`}
              inputMode="numeric"
              autoComplete="off"
              maxLength={6}
              className="h-11 text-center font-mono text-lg tracking-[0.4em] num"
              value={otp}
              onChange={(e) => {
                setOtp(e.target.value.replace(/\D/g, ""));
                setError("");
              }}
            />
            <Button type="submit" className="h-11 px-5" disabled={busy || otp.length !== 6}>
              Verify
            </Button>
          </div>
        </form>
      )}
      {error ? <p className="mt-1.5 text-xs text-overdue">{error}</p> : null}
      <Button variant="ghost" size="sm" className="mt-2 text-overdue hover:bg-overdue-50 hover:text-overdue" onClick={() => rejectGatePass(gp.id)}>
        Reject & keep student in school
      </Button>
    </Card>
  );
}
