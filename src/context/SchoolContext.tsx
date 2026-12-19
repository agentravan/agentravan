"use client";

import * as React from "react";
import { resetDemoState } from "@/components/shared/useDemoState";
import {
  BUDGETS,
  DEFAULT_REMINDER_STEPS,
  DEMO_PARENT_STUDENT_ID,
  DEMO_TEACHER,
  DEMO_TODAY,
  MONTH_MESSAGE_BASELINE,
  QUARTERS,
  SCHOOL,
  SEED_BUSES,
  SEED_CIRCULARS,
  SEED_EXPENSES,
  SEED_HOMEWORK,
  SEED_SAFETY_EVENTS,
  addDaysSimple,
  classLabel,
  getSeed,
  quarterAmount,
  receiptId,
  seedAttendance,
  seedConsent,
  seedGatePasses,
} from "@/data/mockSchoolData";
import { BUS4_STOPS } from "@/data/panelData";
import { busManifest } from "@/data/transport";
import type {
  AttendanceSheet,
  Bus,
  Circular,
  ConsentRecord,
  Department,
  Expense,
  FeeStatus,
  GatePass,
  Homework,
  InstalmentRequest,
  MessageLog,
  MessageTemplate,
  Payment,
  PaymentMode,
  Quarter,
  ReminderStep,
  Role,
  SafetyEvent,
  SchoolSettings,
  Student,
} from "@/data/types";
import { daysBetween, formatINR } from "@/lib/utils";
import { feeMessage } from "@/utils/messages";
import { buildTallyXml } from "@/utils/tallyExport";

const STORAGE_KEY = "vidyaflow-demo-v1";
const STATE_VERSION = 4;

/* ------------------------------------------------------------------ */
/* Persisted state: only what users change. Seed data is regenerated.  */
/* ------------------------------------------------------------------ */

interface DueSplit {
  firstAmount: number;
  firstDue: string;
  secondDue: string;
}

interface PersistedState {
  version: number;
  role: Role | null;
  extraPayments: Payment[];
  tallyExportedIds: string[];
  importedStudents: Student[];
  messages: MessageLog[];
  monthMessages: { utility: number; service: number };
  reminderSteps: ReminderStep[];
  autopilotOn: boolean;
  lastAutopilotRun: string | null;
  attendance: AttendanceSheet[];
  consentOverrides: Record<string, ConsentRecord>;
  circulars: Circular[];
  homework: Homework[];
  gatePasses: GatePass[];
  expenses: Expense[];
  instalmentRequests: InstalmentRequest[];
  dueSplits: Record<string, DueSplit>;
  safetyEvents: SafetyEvent[];
  activityFeed: { id: string; text: string; at: string; tone: "paid" | "overdue" | "brand" | "neutral" }[];
  settings: SchoolSettings;
  /** Festival simulator: ISO date that overrides the device date on the gate. */
  calendarOverride: string | null;
  skipIntro: boolean;
  /** Bus #4 return trip (driver console), shared with parent and principal views. */
  trip: { status: "boarding" | "in-transit" | "completed"; progress: number; startedAt: string | null };
  boarded: Record<string, { at: string; via: "RFID" | "Manual" }>;
  dropped: string[];
  alerts: { id: string; kind: "SOS" | "Breakdown" | "Delay"; bus: number; at: string; ack: boolean; by?: string }[];
  approvals: Record<string, "approved" | "rejected" | "reviewed">;
}

function initialState(): PersistedState {
  const { students } = getSeed();
  return {
    version: STATE_VERSION,
    role: null,
    extraPayments: [],
    tallyExportedIds: [],
    importedStudents: [],
    messages: [],
    monthMessages: { ...MONTH_MESSAGE_BASELINE },
    reminderSteps: DEFAULT_REMINDER_STEPS,
    autopilotOn: true,
    lastAutopilotRun: `${addDaysSimple(DEMO_TODAY, -1)}T09:00:00`,
    attendance: seedAttendance(students),
    consentOverrides: {},
    circulars: SEED_CIRCULARS,
    homework: SEED_HOMEWORK,
    gatePasses: seedGatePasses(students),
    expenses: SEED_EXPENSES,
    instalmentRequests: [],
    dueSplits: {},
    safetyEvents: SEED_SAFETY_EVENTS,
    activityFeed: [],
    settings: { festivalThemes: true, dailyThoughts: true, thoughtSource: "both" },
    calendarOverride: null,
    skipIntro: false,
    trip: { status: "boarding", progress: 0, startedAt: null },
    boarded: {},
    dropped: [],
    alerts: [],
    approvals: {},
  };
}

/** Demo clock: fixed date, real time of day. */
export function nowISO(): string {
  const d = new Date();
  // Before 9 AM real time, pin to 9 AM so new events always follow the seeded 7:42/8:15 bus events.
  const hh = String(Math.max(9, d.getHours())).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  const ss = String(d.getSeconds()).padStart(2, "0");
  return `${DEMO_TODAY}T${hh}:${mm}:${ss}`;
}

function uid(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`.toUpperCase();
}

const key = (studentId: string, q: Quarter) => `${studentId}|${q}`;

function logMessages(s: PersistedState, logs: MessageLog[]): PersistedState {
  return {
    ...s,
    messages: [...logs, ...s.messages].slice(0, 300),
    monthMessages: {
      ...s.monthMessages,
      utility: s.monthMessages.utility + logs.filter((l) => l.channel === "WhatsApp").length,
    },
  };
}

function feed(s: PersistedState, text: string, tone: PersistedState["activityFeed"][number]["tone"]): PersistedState {
  return {
    ...s,
    activityFeed: [{ id: uid("AF"), text, at: nowISO(), tone }, ...s.activityFeed].slice(0, 40),
  };
}

/* ------------------------------------------------------------------ */
/* Context shape                                                       */
/* ------------------------------------------------------------------ */

export interface Kpis {
  target: number;
  collected: number;
  overdue: number;
  overdueStudents: number;
  autopilotRecovered: number;
  recoveryRate: number;
  attendancePct: number | null;
  attendanceClassesSubmitted: number;
  attendanceClassesTotal: number;
}

export interface QuarterStat {
  quarter: Quarter;
  label: string;
  expected: number;
  collected: number;
}

interface SchoolContextValue {
  hydrated: boolean;
  state: PersistedState;
  students: Student[];
  studentMap: Map<string, Student>;
  payments: Payment[];
  buses: Bus[];
  kpis: Kpis;
  quarterStats: QuarterStat[];
  budgets: Record<Department, number>;
  paidFor: (studentId: string, q: Quarter) => number;
  feeStatus: (student: Student) => FeeStatus;
  outstandingFor: (studentId: string, q: Quarter) => { amount: number; due: string; split: DueSplit | null };
  consentFor: (studentId: string) => ConsentRecord;
  isTallySynced: (p: Payment) => boolean;
  /* actions */
  setRole: (role: Role | null) => void;
  payFee: (studentId: string, q: Quarter, amount: number, mode: PaymentMode) => Payment;
  requestInstalment: (studentId: string, q: Quarter, reason: string) => void;
  decideInstalment: (id: string, approve: boolean) => void;
  runAutopilot: () => { sent: number; cost: number };
  sendReminder: (studentId: string) => MessageLog | null;
  toggleReminderStep: (k: ReminderStep["key"]) => void;
  setAutopilotOn: (on: boolean) => void;
  importStudents: (rows: Student[]) => void;
  exportTally: () => { xml: string; count: number; total: number };
  submitAttendance: (classKey: string, absentIds: string[], online: boolean) => void;
  syncPendingAttendance: () => number;
  setConsent: (studentId: string, media: boolean) => void;
  sendCircular: (c: Omit<Circular, "id" | "sentAt" | "delivered" | "read" | "total">) => void;
  postHomework: (h: Omit<Homework, "id" | "postedAt" | "status">) => Homework;
  /** Called only after the server has verified the guardian OTP. */
  markGatePassVerified: (id: string) => void;
  rejectGatePass: (id: string) => void;
  decideExpense: (id: string, approval: Expense["approval"]) => void;
  addSafetyEvent: (studentId: string, kind: SafetyEvent["kind"], text: string) => void;
  scanBoarding: (studentIds: string[], via: "RFID" | "Manual") => void;
  startTrip: () => void;
  setTripProgress: (progress: number) => void;
  raiseAlert: (kind: "SOS" | "Breakdown" | "Delay", bus: number) => void;
  ackAlert: (id: string, by: string) => void;
  broadcast: (text: string) => void;
  decideApproval: (id: string, d: "approved" | "rejected" | "reviewed") => void;
  resetDemo: () => void;
  updateSettings: (patch: Partial<SchoolSettings>) => void;
  setCalendarOverride: (iso: string | null) => void;
  setSkipIntro: (v: boolean) => void;
}

const SchoolContext = React.createContext<SchoolContextValue | null>(null);

export function useSchool() {
  const ctx = React.useContext(SchoolContext);
  if (!ctx) throw new Error("useSchool must be used inside <SchoolProvider>");
  return ctx;
}

/* ------------------------------------------------------------------ */
/* Provider                                                            */
/* ------------------------------------------------------------------ */

export function SchoolProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = React.useState<PersistedState>(initialState);
  const [hydrated, setHydrated] = React.useState(false);
  const skipNextWrite = React.useRef(false);

  // Load from localStorage once, and keep tabs in sync.
  React.useEffect(() => {
    const load = () => {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as PersistedState;
          if (parsed.version === STATE_VERSION) {
            skipNextWrite.current = true;
            setState(parsed);
          }
        }
      } catch {
        /* corrupted storage: fall back to seed */
      }
    };
    load();
    setHydrated(true);
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) load();
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  React.useEffect(() => {
    if (!hydrated) return;
    if (skipNextWrite.current) {
      skipNextWrite.current = false;
      return;
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* quota exceeded: demo keeps working in memory */
    }
  }, [state, hydrated]);

  /* ---------- derived data ---------- */
  const seed = React.useMemo(() => getSeed(), []);

  const students = React.useMemo(
    () => [...seed.students, ...state.importedStudents],
    [seed.students, state.importedStudents],
  );
  const studentMap = React.useMemo(() => new Map(students.map((s) => [s.id, s])), [students]);

  const payments = React.useMemo(() => [...seed.payments, ...state.extraPayments], [seed.payments, state.extraPayments]);

  const exportedSet = React.useMemo(() => new Set(state.tallyExportedIds), [state.tallyExportedIds]);
  const isTallySynced = React.useCallback((p: Payment) => p.tallySynced || exportedSet.has(p.id), [exportedSet]);

  const paidMap = React.useMemo(() => {
    const m = new Map<string, number>();
    for (const p of payments) m.set(key(p.studentId, p.quarter), (m.get(key(p.studentId, p.quarter)) ?? 0) + p.amount);
    return m;
  }, [payments]);

  const paidFor = React.useCallback((id: string, q: Quarter) => paidMap.get(key(id, q)) ?? 0, [paidMap]);

  const outstandingFor = React.useCallback(
    (studentId: string, q: Quarter) => {
      const s = studentMap.get(studentId);
      const quarter = QUARTERS.find((x) => x.q === q)!;
      if (!s) return { amount: 0, due: quarter.due, split: null };
      const total = quarterAmount(s, q);
      const paid = paidFor(studentId, q);
      const split = state.dueSplits[key(studentId, q)] ?? null;
      if (split && paid < split.firstAmount) return { amount: split.firstAmount - paid, due: split.firstDue, split };
      if (split) return { amount: Math.max(0, total - paid), due: split.secondDue, split };
      return { amount: Math.max(0, total - paid), due: quarter.due, split: null };
    },
    [studentMap, paidFor, state.dueSplits],
  );

  const feeStatus = React.useCallback(
    (s: Student): FeeStatus => {
      for (const { q } of QUARTERS) {
        const o = outstandingFor(s.id, q);
        if (o.amount <= 0) continue;
        const days = daysBetween(DEMO_TODAY, o.due);
        if (days < 0) return { kind: "overdue", days: -days, amount: o.amount, quarter: q };
        if (days <= 30) return { kind: "due", days, amount: o.amount, quarter: q };
        return { kind: "paid" };
      }
      return { kind: "paid" };
    },
    [outstandingFor],
  );

  const consentSeed = React.useMemo(() => seedConsent(seed.students), [seed.students]);
  const consentFor = React.useCallback(
    (id: string): ConsentRecord =>
      state.consentOverrides[id] ?? consentSeed[id] ?? { media: false, verifiedVia: "—", updatedAt: DEMO_TODAY },
    [state.consentOverrides, consentSeed],
  );

  const kpis = React.useMemo<Kpis>(() => {
    let target = 0;
    let overdue = 0;
    let overdueStudents = 0;
    for (const s of students) {
      target += s.annualFee;
      let hasOverdue = false;
      for (const { q } of QUARTERS) {
        const o = outstandingFor(s.id, q);
        if (o.amount > 0 && o.due < DEMO_TODAY) {
          overdue += o.amount;
          hasOverdue = true;
        }
      }
      if (hasOverdue) overdueStudents++;
    }
    const collected = payments.reduce((sum, p) => sum + p.amount, 0);
    const autopilotRecovered = payments.filter((p) => p.viaAutopilot).reduce((sum, p) => sum + p.amount, 0);
    const recoveryRate = autopilotRecovered + overdue > 0 ? autopilotRecovered / (autopilotRecovered + overdue) : 0;

    const classes = new Set(students.map((s) => `${s.classLevel}-${s.section}`));
    let present = 0;
    let counted = 0;
    for (const sheet of state.attendance) {
      const size = students.filter((s) => `${s.classLevel}-${s.section}` === sheet.classKey).length;
      counted += size;
      present += size - sheet.absentIds.length;
    }
    return {
      target,
      collected,
      overdue,
      overdueStudents,
      autopilotRecovered,
      recoveryRate,
      attendancePct: counted ? present / counted : null,
      attendanceClassesSubmitted: state.attendance.length,
      attendanceClassesTotal: classes.size,
    };
  }, [students, payments, outstandingFor, state.attendance]);

  const quarterStats = React.useMemo<QuarterStat[]>(
    () =>
      QUARTERS.map(({ q, label }) => ({
        quarter: q,
        label: `${q} · ${label}`,
        expected: students.reduce((sum, s) => sum + quarterAmount(s, q), 0),
        collected: payments.filter((p) => p.quarter === q).reduce((sum, p) => sum + p.amount, 0),
      })),
    [students, payments],
  );

  const buses = React.useMemo<Bus[]>(
    () => SEED_BUSES.map((b) => ({ ...b, students: students.filter((s) => s.bus === b.number).length })),
    [students],
  );

  /* ---------- helpers ---------- */
  const update = React.useCallback((fn: (s: PersistedState) => PersistedState) => setState(fn), []);

  /* ---------- actions ---------- */
  const setRole = React.useCallback((role: Role | null) => update((s) => ({ ...s, role })), [update]);

  const paymentsCountRef = React.useRef(0);
  paymentsCountRef.current = payments.length;

  const payFee = React.useCallback(
    (studentId: string, q: Quarter, amount: number, mode: PaymentMode): Payment => {
      const s = studentMap.get(studentId)!;
      const o = outstandingFor(studentId, q);
      const wasOverdue = o.due < DEMO_TODAY;
      const at = nowISO();
      const payment: Payment = {
        id: receiptId(paymentsCountRef.current + 1),
        studentId,
        quarter: q,
        amount,
        mode,
        ref:
          mode === "UPI"
            ? `UTR ${Math.floor(1e11 + Math.random() * 9e11)}`
            : mode === "Cash"
              ? "Counter"
              : `REF ${Math.floor(1e5 + Math.random() * 9e5)}`,
        paidAt: at,
        viaAutopilot: wasOverdue || state.messages.some((m) => m.studentId === studentId && m.template.startsWith("fee_")),
        tallySynced: false,
      };
      paymentsCountRef.current += 1;
      update((prev) => {
        let next: PersistedState = { ...prev, extraPayments: [...prev.extraPayments, payment] };
        next = logMessages(next, [
          {
            id: uid("WA"),
            studentId,
            to: s.parentPhone,
            template: "payment_receipt",
            channel: "WhatsApp",
            body: `Received ${formatINR(amount)} for ${s.name} (${q}). Receipt ${payment.id}. Thank you! – ${SCHOOL.name}`,
            sentAt: at,
            status: "delivered",
          },
        ]);
        return feed(next, `${s.name} (${classLabel(s.classLevel, s.section)}) paid ${formatINR(amount)} via ${mode}`, "paid");
      });
      return payment;
    },
    [studentMap, outstandingFor, state.messages, update],
  );

  const requestInstalment = React.useCallback(
    (studentId: string, q: Quarter, reason: string) => {
      const s = studentMap.get(studentId)!;
      const total = quarterAmount(s, q) - paidFor(studentId, q);
      const req: InstalmentRequest = {
        id: uid("IR"),
        studentId,
        quarter: q,
        firstAmount: Math.round(total / 2),
        firstDue: DEMO_TODAY,
        secondDue: "2026-12-31",
        reason,
        requestedAt: nowISO(),
        status: "pending",
      };
      update((prev) =>
        feed(
          { ...prev, instalmentRequests: [req, ...prev.instalmentRequests.filter((r) => !(r.studentId === studentId && r.quarter === q && r.status === "pending"))] },
          `${s.parentName} requested a 2-part plan for ${s.name}'s ${q} fee`,
          "brand",
        ),
      );
    },
    [studentMap, paidFor, update],
  );

  const decideInstalment = React.useCallback(
    (id: string, approve: boolean) =>
      update((prev) => {
        const req = prev.instalmentRequests.find((r) => r.id === id);
        if (!req) return prev;
        const next: PersistedState = {
          ...prev,
          instalmentRequests: prev.instalmentRequests.map((r) =>
            r.id === id ? { ...r, status: approve ? "approved" : "rejected" } : r,
          ),
          dueSplits: approve
            ? {
                ...prev.dueSplits,
                [key(req.studentId, req.quarter)]: {
                  firstAmount: req.firstAmount,
                  firstDue: req.firstDue,
                  secondDue: req.secondDue,
                },
              }
            : prev.dueSplits,
        };
        return next;
      }),
    [update],
  );

  const runAutopilot = React.useCallback(() => {
    const steps = state.reminderSteps.filter((s) => s.enabled);
    const logs: MessageLog[] = [];
    const at = nowISO();
    const reminded: string[] = [];
    for (const s of students) {
      const st = feeStatus(s);
      if (st.kind === "paid") continue;
      const signed = st.kind === "overdue" ? st.days : -st.days;
      // Pick the latest enabled step the student has reached.
      const step = [...steps].reverse().find((x) => signed >= x.offset);
      if (!step || (st.kind === "due" && st.days > 7)) continue;
      const o = outstandingFor(s.id, st.quarter);
      logs.push({
        id: uid("WA"),
        studentId: s.id,
        to: s.parentPhone,
        template: step.template as MessageTemplate,
        channel: "WhatsApp",
        body: feeMessage(step.template, s, st.quarter, st.amount, o.due),
        sentAt: at,
        status: "delivered",
      });
      reminded.push(s.id);
    }
    update((prev) => feed({ ...logMessages(prev, logs), lastAutopilotRun: at }, `Autopilot sent ${logs.length} WhatsApp fee reminders`, "brand"));

    // Simulate parents paying from the WhatsApp link over the next few seconds.
    const payers = reminded.filter((id) => id !== DEMO_PARENT_STUDENT_ID && Math.random() < 0.07).slice(0, 18);
    payers.forEach((id, i) => {
      window.setTimeout(() => {
        const s = studentMap.get(id);
        if (!s) return;
        const st = feeStatus(s);
        if (st.kind === "paid") return;
        payFee(id, st.quarter, st.amount, "UPI");
      }, 1200 + i * 650);
    });
    return { sent: logs.length, cost: logs.length * 0.145 };
  }, [state.reminderSteps, students, feeStatus, outstandingFor, update, studentMap, payFee]);

  const sendReminder = React.useCallback(
    (studentId: string): MessageLog | null => {
      const s = studentMap.get(studentId);
      if (!s) return null;
      const st = feeStatus(s);
      if (st.kind === "paid") return null;
      const signed = st.kind === "overdue" ? st.days : -st.days;
      const step =
        [...state.reminderSteps].reverse().find((x) => signed >= x.offset) ?? state.reminderSteps[0]!;
      const o = outstandingFor(s.id, st.quarter);
      const log: MessageLog = {
        id: uid("WA"),
        studentId: s.id,
        to: s.parentPhone,
        template: step.template,
        channel: "WhatsApp",
        body: feeMessage(step.template, s, st.quarter, st.amount, o.due),
        sentAt: nowISO(),
        status: "delivered",
      };
      update((prev) => feed(logMessages(prev, [log]), `Manual ${step.key} reminder sent to ${s.parentName}`, "brand"));
      return log;
    },
    [studentMap, feeStatus, state.reminderSteps, outstandingFor, update],
  );

  const toggleReminderStep = React.useCallback(
    (k: ReminderStep["key"]) =>
      update((prev) => ({
        ...prev,
        reminderSteps: prev.reminderSteps.map((s) => (s.key === k ? { ...s, enabled: !s.enabled } : s)),
      })),
    [update],
  );

  const setAutopilotOn = React.useCallback((on: boolean) => update((prev) => ({ ...prev, autopilotOn: on })), [update]);

  const importStudents = React.useCallback(
    (rows: Student[]) =>
      update((prev) => {
        const existing = new Set([...seed.students, ...prev.importedStudents].map((s) => s.id));
        const fresh = rows.filter((r) => !existing.has(r.id));
        return feed({ ...prev, importedStudents: [...prev.importedStudents, ...fresh] }, `${fresh.length} students imported from CSV`, "brand");
      }),
    [update, seed.students],
  );

  const exportTally = React.useCallback(() => {
    const pending = payments.filter((p) => !isTallySynced(p));
    const xml = buildTallyXml(pending, studentMap);
    const total = pending.reduce((s, p) => s + p.amount, 0);
    update((prev) =>
      feed(
        { ...prev, tallyExportedIds: [...prev.tallyExportedIds, ...pending.map((p) => p.id)] },
        `Tally XML exported: ${pending.length} receipt vouchers (${formatINR(total)})`,
        "neutral",
      ),
    );
    return { xml, count: pending.length, total };
  }, [payments, isTallySynced, studentMap, update]);

  const submitAttendance = React.useCallback(
    (classKey: string, absentIds: string[], online: boolean) => {
      const at = nowISO();
      const classStudents = students.filter((s) => `${s.classLevel}-${s.section}` === classKey);
      update((prev) => {
        const sheet: AttendanceSheet = {
          classKey,
          absentIds,
          submittedAt: at,
          submittedBy: DEMO_TEACHER.name,
          synced: online,
        };
        let next: PersistedState = {
          ...prev,
          attendance: [...prev.attendance.filter((a) => a.classKey !== classKey), sheet],
        };
        // Replace any earlier attendance events for this class today.
        const ids = new Set(classStudents.map((s) => s.id));
        const kept = next.safetyEvents.filter(
          (e) => !(ids.has(e.studentId) && (e.kind.startsWith("attendance") || e.kind === "mismatch")),
        );
        const events: SafetyEvent[] = [];
        for (const s of classStudents) {
          const absent = absentIds.includes(s.id);
          events.push({
            id: uid("EV"),
            studentId: s.id,
            kind: absent ? "attendance-absent" : "attendance-present",
            text: absent
              ? `Marked ABSENT in Class ${classLabel(s.classLevel, s.section)} by ${DEMO_TEACHER.name}`
              : `Attendance marked Present in Class ${classLabel(s.classLevel, s.section)}`,
            at,
          });
          const enteredGate = kept.some((e) => e.studentId === s.id && e.kind === "gate-in");
          if (absent && enteredGate) {
            events.push({
              id: uid("EV"),
              studentId: s.id,
              kind: "mismatch",
              text: "Safety check: entered the school gate but marked absent in class. Class teacher and front desk alerted.",
              at,
            });
          }
        }
        next = { ...next, safetyEvents: [...kept, ...events] };
        if (online) {
          next = logMessages(
            next,
            classStudents
              .filter((s) => absentIds.includes(s.id))
              .map((s) => ({
                id: uid("WA"),
                studentId: s.id,
                to: s.parentPhone,
                template: "absence_alert" as const,
                channel: "WhatsApp" as const,
                body: `Namaste ${s.parentName.split(" ")[0]} ji, ${s.name} is marked ABSENT today (${classLabel(s.classLevel, s.section)}, ${at.slice(11, 16)}). If this is unexpected, please call the school at ${SCHOOL.phone}.`,
                sentAt: at,
                status: "delivered" as const,
              })),
          );
        }
        return feed(
          next,
          `Class ${classKey.replace(/^(\d+)/, (m) => classLabel(Number(m)))} attendance: ${classStudents.length - absentIds.length}/${classStudents.length} present${online ? "" : " (saved offline)"}`,
          "neutral",
        );
      });
    },
    [students, update],
  );

  const syncPendingAttendance = React.useCallback(() => {
    const pending = state.attendance.filter((a) => !a.synced);
    if (!pending.length) return 0;
    update((prev) => {
      let next: PersistedState = { ...prev, attendance: prev.attendance.map((a) => ({ ...a, synced: true })) };
      for (const sheet of pending) {
        next = logMessages(
          next,
          sheet.absentIds
            .map((id) => studentMap.get(id))
            .filter((s): s is Student => Boolean(s))
            .map((s) => ({
              id: uid("WA"),
              studentId: s.id,
              to: s.parentPhone,
              template: "absence_alert" as const,
              channel: "WhatsApp" as const,
              body: `Namaste ${s.parentName.split(" ")[0]} ji, ${s.name} is marked ABSENT today (${classLabel(s.classLevel, s.section)}). If this is unexpected, please call the school at ${SCHOOL.phone}.`,
              sentAt: nowISO(),
              status: "delivered" as const,
            })),
        );
      }
      return next;
    });
    return pending.length;
  }, [state.attendance, studentMap, update]);

  const setConsent = React.useCallback(
    (studentId: string, media: boolean) => {
      const s = studentMap.get(studentId);
      update((prev) =>
        feed(
          {
            ...prev,
            consentOverrides: { ...prev.consentOverrides, [studentId]: { media, verifiedVia: "OTP", updatedAt: nowISO() } },
          },
          `${s?.parentName ?? "Parent"} ${media ? "granted" : "revoked"} media consent for ${s?.name ?? studentId} (OTP verified)`,
          media ? "paid" : "overdue",
        ),
      );
    },
    [studentMap, update],
  );

  const sendCircular = React.useCallback(
    (c: Omit<Circular, "id" | "sentAt" | "delivered" | "read" | "total">) => {
      const total = c.audience === "All parents" ? students.length : c.audience.startsWith("Class") ? 38 : 320;
      const circular: Circular = {
        ...c,
        id: `CIR-${119 + state.circulars.length - SEED_CIRCULARS.length}`,
        sentAt: nowISO(),
        total,
        delivered: Math.round(total * 0.976),
        read: Math.round(total * 0.41),
      };
      update((prev) =>
        feed(
          {
            ...prev,
            circulars: [circular, ...prev.circulars],
            monthMessages: { ...prev.monthMessages, utility: prev.monthMessages.utility + total },
          },
          `Circular sent: ${c.title} (${total} parents)`,
          "brand",
        ),
      );
      // Read receipts trickle in.
      window.setTimeout(
        () =>
          update((prev) => ({
            ...prev,
            circulars: prev.circulars.map((x) => (x.id === circular.id ? { ...x, read: Math.round(total * 0.73) } : x)),
          })),
        4000,
      );
    },
    [students.length, state.circulars.length, update],
  );

  const postHomework = React.useCallback(
    (h: Omit<Homework, "id" | "postedAt" | "status">) => {
      const hour = new Date().getHours();
      const inWindow = hour >= 7 && hour < 20;
      const hw: Homework = { ...h, id: uid("HW"), postedAt: nowISO(), status: inWindow ? "published" : "queued" };
      update((prev) => ({ ...prev, homework: [hw, ...prev.homework] }));
      return hw;
    },
    [update],
  );

  const markGatePassVerified = React.useCallback(
    (id: string) => {
      const gp = state.gatePasses.find((g) => g.id === id);
      if (!gp) return;
      const s = studentMap.get(gp.studentId);
      const at = nowISO();
      update((prev) =>
        feed(
          {
            ...prev,
            gatePasses: prev.gatePasses.map((g) =>
              g.id === id ? { ...g, status: "approved", verifiedAt: at, verifiedBy: DEMO_TEACHER.name } : g,
            ),
            safetyEvents: [
              ...prev.safetyEvents,
              {
                id: uid("EV"),
                studentId: gp.studentId,
                kind: "gate-pass",
                text: `Early pickup by ${gp.guardianName} (${gp.relation}) – OTP & photo verified`,
                at,
              },
            ],
          },
          `Gate pass ${gp.id}: ${s?.name ?? ""} released to ${gp.guardianName}`,
          "neutral",
        ),
      );
    },
    [state.gatePasses, studentMap, update],
  );

  const rejectGatePass = React.useCallback(
    (id: string) =>
      update((prev) => ({
        ...prev,
        gatePasses: prev.gatePasses.map((g) => (g.id === id ? { ...g, status: "rejected" } : g)),
      })),
    [update],
  );

  const decideExpense = React.useCallback(
    (id: string, approval: Expense["approval"]) =>
      update((prev) => ({ ...prev, expenses: prev.expenses.map((e) => (e.id === id ? { ...e, approval } : e)) })),
    [update],
  );

  const addSafetyEvent = React.useCallback(
    (studentId: string, kind: SafetyEvent["kind"], text: string) =>
      update((prev) => ({
        ...prev,
        safetyEvents: [...prev.safetyEvents, { id: uid("EV"), studentId, kind, text, at: nowISO() }],
      })),
    [update],
  );


  const updateSettings = React.useCallback(
    (patch: Partial<SchoolSettings>) => update((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } })),
    [update],
  );
  const setCalendarOverride = React.useCallback(
    (iso: string | null) => update((prev) => ({ ...prev, calendarOverride: iso })),
    [update],
  );
  const setSkipIntro = React.useCallback((v: boolean) => update((prev) => ({ ...prev, skipIntro: v })), [update]);

  const manifest = React.useMemo(() => busManifest(students, 4), [students]);

  const scanBoarding = React.useCallback(
    (ids: string[], via: "RFID" | "Manual") => {
      const at = nowISO();
      update((prev) => {
        const fresh = ids.filter((id) => !prev.boarded[id]);
        if (!fresh.length) return prev;
        const boarded = { ...prev.boarded };
        fresh.forEach((id) => (boarded[id] = { at, via }));
        const events: SafetyEvent[] = fresh.map((id) => ({
          id: uid("EV"),
          studentId: id,
          kind: "bus-board",
          text: `Boarded Bus #4 for the return trip (${via === "RFID" ? "RFID card scanned" : "manual check by attendant"})`,
          at,
        }));
        const next = { ...prev, boarded, safetyEvents: [...prev.safetyEvents, ...events] };
        return fresh.length > 1 || Object.keys(boarded).length === manifest.length
          ? feed(next, `Bus #4: ${Object.keys(boarded).length}/${manifest.length} students boarded`, "brand")
          : next;
      });
    },
    [update, manifest.length],
  );

  const startTrip = React.useCallback(
    () =>
      update((prev) =>
        feed(
          { ...prev, trip: { status: "in-transit", progress: 0, startedAt: nowISO() } },
          `Bus #4 left school with ${Object.keys(prev.boarded).length} students (driver Ramesh Yadav)`,
          "brand",
        ),
      ),
    [update],
  );

  const setTripProgress = React.useCallback(
    (progress: number) =>
      update((prev) => {
        if (prev.trip.status !== "in-transit") return prev;
        const at = nowISO();
        const p = Math.min(1, progress);
        const reached = BUS4_STOPS.filter((st, i) => i > 0 && st.at <= p).map((st) => st.name);
        const dropNow = manifest.filter((m) => reached.includes(m.stop) && prev.boarded[m.student.id] && !prev.dropped.includes(m.student.id));
        let next: PersistedState = { ...prev, trip: { ...prev.trip, progress: p, status: p >= 1 ? "completed" : "in-transit" } };
        if (dropNow.length) {
          next = {
            ...next,
            dropped: [...prev.dropped, ...dropNow.map((m) => m.student.id)],
            safetyEvents: [
              ...next.safetyEvents,
              ...dropNow.map((m) => ({
                id: uid("EV"),
                studentId: m.student.id,
                kind: "bus-drop" as const,
                text: `Dropped at ${m.stop} from Bus #4 (attendant: Sunita Bai)`,
                at,
              })),
            ],
          };
        }
        if (p >= 1) next = feed(next, "Bus #4 completed the return trip. All students dropped.", "paid");
        return next;
      }),
    [update, manifest],
  );

  const raiseAlert = React.useCallback(
    (kind: "SOS" | "Breakdown" | "Delay", bus: number) =>
      update((prev) =>
        feed(
          { ...prev, alerts: [{ id: uid("AL"), kind, bus, at: nowISO(), ack: false }, ...prev.alerts] },
          `${kind === "SOS" ? "EMERGENCY SOS" : kind === "Breakdown" ? "Breakdown / hazard" : "Delay"} reported by Bus #${bus}`,
          "overdue",
        ),
      ),
    [update],
  );

  const ackAlert = React.useCallback(
    (id: string, by: string) =>
      update((prev) => ({ ...prev, alerts: prev.alerts.map((a) => (a.id === id ? { ...a, ack: true, by } : a)) })),
    [update],
  );

  const broadcast = React.useCallback((text: string) => update((prev) => feed(prev, text, "brand")), [update]);

  const decideApproval = React.useCallback(
    (id: string, d: "approved" | "rejected" | "reviewed") =>
      update((prev) => ({ ...prev, approvals: { ...prev.approvals, [id]: d } })),
    [update],
  );

  const resetDemo = React.useCallback(() => {
    setState((prev) => ({ ...initialState(), role: prev.role, skipIntro: prev.skipIntro }));
    resetDemoState();
  }, []);

  const value: SchoolContextValue = {
    hydrated,
    state,
    students,
    studentMap,
    payments,
    buses,
    kpis,
    quarterStats,
    budgets: BUDGETS,
    paidFor,
    feeStatus,
    outstandingFor,
    consentFor,
    isTallySynced,
    setRole,
    payFee,
    requestInstalment,
    decideInstalment,
    runAutopilot,
    sendReminder,
    toggleReminderStep,
    setAutopilotOn,
    importStudents,
    exportTally,
    submitAttendance,
    syncPendingAttendance,
    setConsent,
    sendCircular,
    postHomework,
    markGatePassVerified,
    rejectGatePass,
    decideExpense,
    addSafetyEvent,
    scanBoarding,
    startTrip,
    setTripProgress,
    raiseAlert,
    ackAlert,
    broadcast,
    decideApproval,
    resetDemo,
    updateSettings,
    setCalendarOverride,
    setSkipIntro,
  };

  return <SchoolContext.Provider value={value}>{children}</SchoolContext.Provider>;
}
