"use client";

import * as React from "react";
import {
  CalendarCheck,
  MapPinned,
  MessageSquare,
  Sparkles,
  TrendingUp,
  AlertTriangle,
  BookOpen,
  Bus as BusIcon,
  Camera,
  CheckCircle2,
  DoorOpen,
  Download,
  IndianRupee,
  LogIn,
  Megaphone,
  Split,
  UserCheck,
  UserX,
} from "lucide-react";
import { useEnsureRole } from "@/components/shared/useEnsureRole";
import { FeeStatusBadge } from "@/components/shared/FeeStatusBadge";
import { ReceiptDialog } from "@/components/shared/ReceiptDialog";
import { PayDialog } from "@/components/parent/PayDialog";
import { BusTrip } from "@/components/parent/BusTrip";
import { RouteMap } from "@/components/shell/RouteMap";
import { Button } from "@/components/ui/button";
import { Badge, Card, CardHeader, Empty, Input, Label, Mono, Select } from "@/components/ui/primitives";
import { Dialog, DialogContent, Switch } from "@/components/ui/radix";
import { useSchool } from "@/context/SchoolContext";
import { useSession } from "@/context/SessionContext";
import { GlassButton, GlassKpi, KpiRow, Panel } from "@/components/shell/Glass";
import { useScrollToHash } from "@/components/shell/useHash";
import { ACADEMIC, ASSIGNMENTS } from "@/data/panelData";
import { api } from "@/lib/api";
import { DEMO_PARENT_STUDENT_ID, QUARTERS, SEED_BUSES, classLabel, quarterAmount, splitFeeHeads } from "@/data/mockSchoolData";
import type { Payment, Quarter, SafetyEvent } from "@/data/types";
import { cn, formatDate, formatDateTime, formatINR, formatTime, initials, maskPhone } from "@/lib/utils";
import { downloadReceiptPdf } from "@/utils/receiptPdf";

export default function ParentPage() {
  useEnsureRole("parent");
  useScrollToHash();
  const { state, feeStatus } = useSchool();
  const student = useParentStudent();
  const bus = SEED_BUSES.find((b) => b.number === student.bus);
  const fee = feeStatus(student);
  const myEvents = state.safetyEvents.filter((e) => e.studentId === student.id);
  const absentToday = myEvents.some((e) => e.kind === "attendance-absent");
  const tripLabel =
    !bus
      ? "Not a bus user"
      : state.trip.status === "in-transit"
        ? "In Transit • On Time"
        : state.trip.status === "completed"
          ? "Trip Completed"
          : "At School • Departs 02:10 PM";
  const [toast, setToast] = React.useState("");
  React.useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(""), 2800);
    return () => window.clearTimeout(t);
  }, [toast]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-[12.5px] text-slate-200">
          Child: <b className="text-white">{student.name} (Class {classLabel(student.classLevel, student.section)})</b>
        </span>
        <span className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-[12.5px] text-slate-300">
          Admission <span className="font-mono">{student.id}</span> • Signed in as {student.parentName} ({maskPhone(student.parentPhone)})
        </span>
        <GlassButton className="ml-auto" onClick={() => setToast("Message sent to Mrs. Kavita Malviya (Class Teacher)")}>
          <MessageSquare /> Message Teacher
        </GlassButton>
      </div>

      <div id="overview" className="scroll-mt-28">
        <KpiRow>
          <GlassKpi
            title={`${student.name.split(" ")[0]}'s Attendance`}
            value={`${ACADEMIC.attendance}%`}
            icon={CalendarCheck}
            tone="blue"
            sub={absentToday ? "Marked absent today • class teacher alerted" : "Present today • checked in 08:15 AM at Gate 1"}
            href="#safety"
          />
          <GlassKpi title="Academic Grade" value={`Grade: ${ACADEMIC.grade} (${ACADEMIC.pct}%)`} valueTone="amber" icon={TrendingUp} tone="amber" sub={`Class rank #${ACADEMIC.rank} • Term 1`} />
          <GlassKpi
            title="School Fees Due"
            value={fee.kind === "paid" ? "Paid (All Clear)" : `${formatINR(fee.amount)} ${fee.kind === "overdue" ? "overdue" : "due"}`}
            valueTone={fee.kind === "paid" ? "green" : fee.kind === "overdue" ? "red" : "amber"}
            icon={fee.kind === "paid" ? CheckCircle2 : IndianRupee}
            tone={fee.kind === "paid" ? "green" : "red"}
            sub={fee.kind === "paid" ? "Next: ₹12,500 due 05 Mar 2027" : "Pay in 1 tap via UPI below"}
            href="#fees"
          />
          <GlassKpi
            title={bus ? `Bus #${bus.number} Live Status` : "Transport"}
            value={tripLabel}
            valueTone="blue"
            icon={MapPinned}
            tone="violet"
            sub={bus ? (state.trip.status === "in-transit" ? `${Math.round(state.trip.progress * 100)}% of route covered` : "Driver: Ramesh Yadav • Attendant: Sunita Bai") : "Parent drop & pick-up"}
            href="#safety"
          />
        </KpiRow>
      </div>

      <div className="grid items-start gap-4 xl:grid-cols-[1.1fr_1fr]">
        <section id="safety" className="scroll-mt-28">
          <SafetyTimeline />
        </section>
        <Panel id="homework" title="Assignments, Homework & Tests" icon={BookOpen}>
          <ul className="space-y-3">
            {ASSIGNMENTS.map((a) => (
              <li key={a.title} className="flex items-start gap-3 border-b border-white/5 pb-3 last:border-0 last:pb-0">
                <span
                  className={cn(
                    "flex size-9 shrink-0 items-center justify-center rounded-lg ring-1",
                    a.tone === "amber" ? "bg-amber-400/15 text-amber-300 ring-amber-300/30" : a.tone === "green" ? "bg-emerald-500/15 text-emerald-300 ring-emerald-400/30" : a.tone === "blue" ? "bg-sky-500/15 text-sky-300 ring-sky-400/30" : "bg-violet-500/15 text-violet-300 ring-violet-400/30",
                  )}
                >
                  <BookOpen className="size-4" />
                </span>
                <span className="min-w-0">
                  <span className="block text-[13.5px] font-semibold text-white">{a.subject}</span>
                  <span className="block text-[13px] text-slate-200">{a.title}</span>
                  <span className={cn("block text-[12px]", a.tone === "amber" ? "text-amber-300" : a.tone === "green" ? "text-emerald-300" : "text-slate-400")}>
                    {a.status}
                    {a.note ? ` • ${a.note}` : ""}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <div className="grid items-start gap-4 xl:grid-cols-3">
        <section id="notices" className="scroll-mt-28">
          <Updates />
        </section>
        <section id="fees" className="scroll-mt-28">
          <span id="receipts" className="block scroll-mt-28" />
          <FeeCard />
        </section>
        <div className="space-y-4">
          <Panel title="Connect & Actions" icon={Sparkles}>
            <div className="space-y-2">
              {[
                { label: "Message Class Teacher", icon: MessageSquare, run: () => setToast("Message sent to Mrs. Kavita Malviya") },
                { label: "Request Leave / Absent Note", icon: CalendarCheck, run: () => setToast("Leave request sent to the class teacher for approval") },
                { label: "Track Bus Live", icon: MapPinned, run: () => (window.location.hash = "safety") },
                { label: "Download Progress Report Card", icon: Download, run: () => setToast("Term 1 report card will be shared at the PTM on 19 Dec") },
              ].map((a) => (
                <button key={a.label} onClick={a.run} className="flex w-full items-center gap-2.5 rounded-lg border border-white/10 bg-white/5 px-3 py-2.5 text-left text-[13px] text-slate-100 hover:bg-white/10">
                  <a.icon className="size-4 text-sky-300" /> {a.label}
                </button>
              ))}
            </div>
          </Panel>
          <section id="consent" className="scroll-mt-28">
            <ConsentCard />
          </section>
        </div>
      </div>

      {toast ? (
        <div className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-xl border border-white/10 bg-[#0F172A]/95 px-4 py-2.5 text-[13px] text-white shadow-2xl animate-slide-up">
          <CheckCircle2 className="mr-1.5 inline size-4 text-emerald-300" /> {toast}
        </div>
      ) : null}
    </div>
  );
}

/** The student comes from the server session, never from browser storage. */
function useParentStudent() {
  const { studentMap } = useSchool();
  const { user } = useSession();
  const s = user.studentId ? studentMap.get(user.studentId) : undefined;
  if (!s) throw new Error("No student linked to this parent account");
  return s;
}

/* ---------------- Fee ---------------- */

function FeeCard() {
  const { studentMap, feeStatus, outstandingFor, payments, requestInstalment, state } = useSchool();
  const student = useParentStudent();
  const st = feeStatus(student);
  const [payOpen, setPayOpen] = React.useState(false);
  const [payTarget, setPayTarget] = React.useState<{ quarter: Quarter; amount: number } | null>(null);
  const [planOpen, setPlanOpen] = React.useState(false);
  const [receipt, setReceipt] = React.useState<Payment | null>(null);
  const [reason, setReason] = React.useState("Business payment delayed this month");

  const myPayments = payments.filter((p) => p.studentId === student.id).sort((a, b) => b.paidAt.localeCompare(a.paidAt));
  const pendingQ = st.kind === "paid" ? null : st.quarter;
  const o = pendingQ ? outstandingFor(student.id, pendingQ) : null;
  const request = pendingQ
    ? state.instalmentRequests.find((r) => r.studentId === student.id && r.quarter === pendingQ)
    : undefined;
  const qMeta = pendingQ ? QUARTERS.find((q) => q.q === pendingQ)! : null;
  const fullQuarter = pendingQ ? quarterAmount(student, pendingQ) : 0;
  const nextQuarter = QUARTERS.find((q) => outstandingFor(student.id, q.q).amount > 0);

  return (
    <Card>
      <CardHeader title="School fees" description="Session 2026-27 · quarterly instalments" action={<FeeStatusBadge status={st} />} />
      {st.kind !== "paid" && o && qMeta ? (
        <div className="p-4">
          <div className="flex items-end justify-between gap-3">
            <div>
              <p className="text-xs text-ink-muted">
                {pendingQ} fee ({qMeta.label}){o.split ? ` · instalment ${o.amount === o.split.firstAmount ? "1" : "2"} of 2` : ""}
              </p>
              <p className={cn("font-mono text-[28px] font-semibold leading-tight num", st.kind === "overdue" ? "text-overdue" : "text-ink")}>
                {formatINR(st.amount)}
              </p>
              <p className="text-xs text-ink-muted">
                {st.kind === "overdue" ? `Was due ${formatDate(o.due)} (${st.days} days ago)` : `Due ${formatDate(o.due)}`}
              </p>
            </div>
          </div>
          <table className="mt-3 w-full text-[13px]">
            <tbody>
              {splitFeeHeads(fullQuarter).map((h) => (
                <tr key={h.head} className="border-b border-line">
                  <td className="py-1.5 text-ink-soft">{h.head}</td>
                  <td className="py-1.5 text-right">
                    <Mono>{formatINR(h.amount)}</Mono>
                  </td>
                </tr>
              ))}
              <tr>
                <td className="py-1.5 font-medium">Quarter total</td>
                <td className="py-1.5 text-right font-medium">
                  <Mono>{formatINR(fullQuarter)}</Mono>
                </td>
              </tr>
            </tbody>
          </table>
          <Button
            size="lg"
            className="mt-3 h-12 w-full text-[15px]"
            onClick={() => {
              setPayTarget({ quarter: pendingQ!, amount: st.amount });
              setPayOpen(true);
            }}
          >
            <IndianRupee /> Pay {formatINR(st.amount)} now via UPI
          </Button>
          {request ? (
            <p
              className={cn(
                "mt-2 rounded-md px-3 py-2 text-xs",
                request.status === "pending" && "bg-due-50 text-due",
                request.status === "approved" && "bg-paid-50 text-paid-700",
                request.status === "rejected" && "bg-overdue-50 text-overdue-700",
              )}
            >
              {request.status === "pending"
                ? "Instalment plan requested. The accounts office usually replies within a working day."
                : request.status === "approved"
                  ? `Plan approved: ${formatINR(request.firstAmount)} by ${formatDate(request.firstDue)}, balance by ${formatDate(request.secondDue)}.`
                  : "Instalment request declined. Please contact the accounts office."}
            </p>
          ) : (
            <Button variant="secondary" className="mt-2 h-11 w-full" onClick={() => setPlanOpen(true)}>
              <Split /> Request 2-part instalment plan
            </Button>
          )}
        </div>
      ) : (
        <div className="flex items-start gap-3 p-4">
          <CheckCircle2 className="mt-0.5 size-6 shrink-0 text-paid" />
          <div>
            <p className="font-semibold">All dues are clear. Thank you!</p>
            {nextQuarter ? (
              <p className="text-xs text-ink-muted">
                Next: {nextQuarter.q} fee of <Mono>{formatINR(quarterAmount(student, nextQuarter.q))}</Mono> due{" "}
                {formatDate(nextQuarter.due)}. We will remind you 7 days before.
              </p>
            ) : null}
          </div>
        </div>
      )}

      <div className="border-t border-line">
        <p className="px-4 pb-1 pt-3 text-xs font-medium text-ink-soft">Receipts</p>
        <ul className="divide-y divide-line">
          {myPayments.map((p) => (
            <li key={p.id} className="flex items-center gap-2 px-4 py-2 text-[13px] animate-slide-up">
              <div className="min-w-0 flex-1">
                <p className="font-medium">
                  {p.quarter} · <Mono>{formatINR(p.amount)}</Mono>
                </p>
                <Mono className="text-2xs text-ink-muted">
                  {p.id} · {formatDate(p.paidAt)}
                </Mono>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setReceipt(p)}>
                View
              </Button>
              <Button variant="ghost" size="icon" aria-label="Download PDF" onClick={() => void downloadReceiptPdf(p, student)}>
                <Download />
              </Button>
            </li>
          ))}
        </ul>
      </div>

      <Dialog open={planOpen} onOpenChange={setPlanOpen}>
        <DialogContent title="Request instalment plan" description="Split the pending quarter into two parts. No late fee while the plan is active.">
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (pendingQ) requestInstalment(student.id, pendingQ, reason);
              setPlanOpen(false);
            }}
          >
            <div className="rounded-md border border-line p-3 text-[13px]">
              <div className="flex justify-between">
                <span>Part 1 · today</span>
                <Mono>{formatINR(Math.round(st.kind === "paid" ? 0 : st.amount / 2))}</Mono>
              </div>
              <div className="mt-1 flex justify-between">
                <span>Part 2 · by 31 Dec 2026</span>
                <Mono>{formatINR(st.kind === "paid" ? 0 : st.amount - Math.round(st.amount / 2))}</Mono>
              </div>
            </div>
            <div>
              <Label htmlFor="plan-reason">Reason (visible only to the accounts office)</Label>
              <Select id="plan-reason" className="w-full" value={reason} onChange={(e) => setReason(e.target.value)}>
                <option>Business payment delayed this month</option>
                <option>Medical expense in the family</option>
                <option>Salary credited after the 10th</option>
                <option>Other</option>
              </Select>
            </div>
            <Button type="submit" className="w-full">
              Send request
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      {payTarget ? (
        <PayDialog
          open={payOpen}
          onOpenChange={setPayOpen}
          student={student}
          quarter={payTarget.quarter}
          amount={payTarget.amount}
          onPaid={setReceipt}
        />
      ) : null}
      <ReceiptDialog payment={receipt} student={student} open={Boolean(receipt)} onOpenChange={(o) => !o && setReceipt(null)} />
    </Card>
  );
}

/* ---------------- Safety ---------------- */

const EVENT_ICON: Record<SafetyEvent["kind"], { icon: typeof BusIcon; tone: string }> = {
  "bus-board": { icon: BusIcon, tone: "bg-brand-50 text-brand" },
  "gate-in": { icon: LogIn, tone: "bg-brand-50 text-brand" },
  "attendance-present": { icon: UserCheck, tone: "bg-paid-50 text-paid" },
  "attendance-absent": { icon: UserX, tone: "bg-overdue-50 text-overdue" },
  mismatch: { icon: AlertTriangle, tone: "bg-overdue text-white" },
  "gate-pass": { icon: DoorOpen, tone: "bg-due-50 text-due" },
  "bus-drop": { icon: BusIcon, tone: "bg-paid-50 text-paid" },
};

function SafetyTimeline() {
  const { state, studentMap } = useSchool();
  const student = useParentStudent();
  const events = state.safetyEvents
    .filter((e) => e.studentId === student.id)
    .sort((a, b) => a.at.localeCompare(b.at));
  const awaitingAttendance = !events.some((e) => e.kind.startsWith("attendance"));

  return (
    <Card>
      <CardHeader title="Today's safety timeline" description="Trip-scoped events only. No CCTV, no location outside trips." />
      <ol className="relative px-4 pb-2 pt-4">
        {events.map((e, i) => {
          const meta = EVENT_ICON[e.kind];
          const Icon = meta.icon;
          return (
            <li key={e.id} className="relative flex gap-3 pb-4 animate-slide-up">
              {i < events.length - 1 || awaitingAttendance ? (
                <span className="absolute left-[13px] top-7 h-[calc(100%-20px)] w-px bg-line" aria-hidden />
              ) : null}
              <span className={cn("relative z-10 flex size-7 shrink-0 items-center justify-center rounded-full", meta.tone)}>
                <Icon className="size-3.5" />
              </span>
              <div className="min-w-0 flex-1 pt-0.5">
                <p className={cn("text-[13px]", e.kind === "mismatch" ? "font-medium text-overdue-700" : "text-ink")}>{e.text}</p>
                <Mono className="text-2xs text-ink-muted">{formatTime(e.at)}</Mono>
              </div>
            </li>
          );
        })}
        {awaitingAttendance ? (
          <li className="relative flex gap-3 pb-3">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-full border border-dashed border-slate-300 text-ink-faint">
              <UserCheck className="size-3.5" />
            </span>
            <p className="pt-1 text-[13px] text-ink-muted">Waiting for class attendance (usually by 9:00 AM)</p>
          </li>
        ) : null}
      </ol>
      <div className="px-4 pb-4">
        {student.bus === 4 ? (
          <SharedTrip />
        ) : student.bus ? (
          <BusTrip student={student} />
        ) : (
          <p className="rounded-md border border-dashed border-line p-3 text-center text-xs text-ink-muted">
            Not enrolled for school transport. Gate entry and attendance events still appear here.
          </p>
        )}
      </div>
    </Card>
  );
}

/* ---------------- Consent ---------------- */

function ConsentCard() {
  const { consentFor, setConsent } = useSchool();
  const student = useParentStudent();
  const c = consentFor(student.id);
  const [pending, setPending] = React.useState<boolean | null>(null);
  const [challenge, setChallenge] = React.useState<{ id: string; masked: string } | null>(null);
  const [otp, setOtp] = React.useState("");
  const [error, setError] = React.useState("");
  const [busy, setBusy] = React.useState(false);

  // The OTP is generated, sent and checked on the server. The browser only relays what the parent types.
  const begin = async (media: boolean) => {
    setPending(media);
    setOtp("");
    setError("");
    setChallenge(null);
    setBusy(true);
    const r = await api<{ challengeId: string; masked: string }>("/api/consent/otp/send", { body: { media } });
    setBusy(false);
    if (!r.ok) return setError(r.data.error ?? "Could not send the code");
    setChallenge({ id: r.data.challengeId, masked: r.data.masked });
  };

  const confirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!challenge) return;
    setBusy(true);
    const r = await api<{ consent: { media: boolean } }>("/api/consent/otp/verify", { body: { challengeId: challenge.id, code: otp } });
    setBusy(false);
    setOtp("");
    if (!r.ok) return setError(r.data.error ?? "Incorrect code");
    setConsent(student.id, r.data.consent.media);
    setPending(null);
  };

  return (
    <Card>
      <CardHeader title="Privacy & consent" description="Under the DPDP Act 2023 you control how your child's data is used." />
      <div className="space-y-3 p-4">
        <div className="flex items-start gap-3">
          <Camera className="mt-0.5 size-4 shrink-0 text-ink-soft" />
          <div className="flex-1">
            <p className="text-[13px] font-medium">Photos & videos in school events</p>
            <p className="text-xs text-ink-muted">Website, social media, brochures and Annual Day videos.</p>
            <p className="mt-1 text-2xs text-ink-muted">
              {c.verifiedVia === "—"
                ? "Not recorded yet (treated as not allowed)"
                : `${c.media ? "Allowed" : "Not allowed"} · verified via ${c.verifiedVia} · ${formatDateTime(c.updatedAt)}`}
            </p>
          </div>
          <Switch checked={c.media} onCheckedChange={(v) => void begin(v)} aria-label="Media consent" />
        </div>
        <ul className="space-y-1.5 border-t border-line pt-3 text-xs text-ink-soft">
          <li className="flex gap-2">
            <CheckCircle2 className="size-3.5 shrink-0 text-paid" /> Fee, attendance and bus data used only for school purposes
          </li>
          <li className="flex gap-2">
            <CheckCircle2 className="size-3.5 shrink-0 text-paid" /> Never sold or used for advertising
          </li>
          <li className="flex gap-2">
            <CheckCircle2 className="size-3.5 shrink-0 text-paid" /> Bus location kept for 30 days, then deleted
          </li>
        </ul>
      </div>

      <Dialog open={pending !== null} onOpenChange={(o) => !o && setPending(null)}>
        <DialogContent
          title={pending ? "Allow photos & videos?" : "Withdraw photo consent?"}
          description={challenge ? `Enter the 6-digit code sent to ${challenge.masked}.` : "Sending a code to your registered mobile…"}
        >
          <form className="space-y-3" onSubmit={confirm}>
            <Input
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              autoFocus
              className="h-12 text-center font-mono text-lg tracking-[0.5em] num"
              value={otp}
              onChange={(e) => {
                setOtp(e.target.value.replace(/\D/g, ""));
                setError("");
              }}
              aria-label="OTP"
              disabled={!challenge}
            />
            {error ? <p className="text-xs text-overdue">{error}</p> : null}
            <Button type="submit" className="w-full" disabled={busy || otp.length !== 6 || !challenge}>
              Confirm
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

/* ---------------- Circulars + homework ---------------- */

function Updates() {
  const { state } = useSchool();
  const { studentMap } = useSchool();
  const st = useParentStudent();
  const key = st ? `${st.classLevel}-${st.section}` : "8-B";
  const hw = state.homework.filter((h) => h.classKey === key && h.status === "published").slice(0, 3);
  return (
    <Card>
      <CardHeader title="Circulars & homework" description="From the school. One-way, no group chats." />
      <ul className="divide-y divide-line">
        {hw.map((h) => (
          <li key={h.id} className="flex gap-3 px-4 py-3 text-[13px]">
            <BookOpen className="mt-0.5 size-4 shrink-0 text-brand" />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <Badge tone="brand">{h.subject}</Badge>
                <Mono className="ml-auto text-2xs text-ink-faint">{formatDateTime(h.postedAt)}</Mono>
              </div>
              <p className="mt-1 text-ink-soft">{h.text}</p>
            </div>
          </li>
        ))}
        {state.circulars.slice(0, 4).map((c) => (
          <li key={c.id} className="flex gap-3 px-4 py-3 text-[13px]">
            <Megaphone className="mt-0.5 size-4 shrink-0 text-ink-soft" />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="font-medium">{c.title}</span>
                <Mono className="ml-auto shrink-0 text-2xs text-ink-faint">{formatDate(c.sentAt)}</Mono>
              </div>
              <p className="mt-0.5 text-ink-soft">{c.body}</p>
            </div>
          </li>
        ))}
        {hw.length === 0 && state.circulars.length === 0 ? <Empty>No updates yet.</Empty> : null}
      </ul>
    </Card>
  );
}

/** Live view of the Bus #4 trip that the driver runs from the Driver Console. */
function SharedTrip() {
  const { state } = useSchool();
  const t = state.trip;
  if (t.status !== "in-transit")
    return (
      <div className="rounded-xl border border-dashed border-white/15 p-4 text-center text-[13px] text-slate-300">
        <BusIcon className="mx-auto mb-1 size-5 text-slate-400" />
        {t.status === "completed" ? "Return trip completed. Location sharing stopped." : "Return trip · Bus #4 · departs 02:10 PM"}
        <p className="mt-1 text-[11.5px] text-slate-500">Live location is visible only while the trip is running and is deleted after 30 days.</p>
      </div>
    );
  return (
    <div>
      <RouteMap progress={t.progress} />
      <p className="mt-1.5 text-[11.5px] text-slate-400">Driver app GPS • trip-scoped (DPDP Rules 2025 safety exemption)</p>
    </div>
  );
}
