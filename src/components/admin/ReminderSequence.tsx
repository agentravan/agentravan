"use client";

import * as React from "react";
import { CheckCheck, ExternalLink, Play, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge, Card, CardHeader, Empty, Mono } from "@/components/ui/primitives";
import { Switch } from "@/components/ui/radix";
import { useSchool } from "@/context/SchoolContext";
import { DEMO_PARENT_STUDENT_ID, QUARTERS, WA_UTILITY_RATE, addDaysSimple } from "@/data/mockSchoolData";
import type { ReminderStep } from "@/data/types";
import { cn, formatDateTime, formatINR, formatTime, maskPhone } from "@/lib/utils";
import { TEMPLATE_META, feeMessage, shortPayLink, upiIntent } from "@/utils/messages";

export function ReminderSequence() {
  const {
    state,
    studentMap,
    toggleReminderStep,
    setAutopilotOn,
    runAutopilot,
    kpis,
  } = useSchool();
  const [active, setActive] = React.useState<ReminderStep["key"]>("T+10");
  const [lastRun, setLastRun] = React.useState<{ sent: number; cost: number } | null>(null);

  const sample = studentMap.get(DEMO_PARENT_STUDENT_ID)!;
  const q3 = QUARTERS.find((q) => q.q === "Q3")!;
  const amount = Math.round(sample.annualFee * 0.25);
  const step = state.reminderSteps.find((s) => s.key === active)!;
  const sendDate = addDaysSimple(q3.due, step.offset);
  const meta = TEMPLATE_META[step.template];
  const monthCost = state.monthMessages.utility * WA_UTILITY_RATE;
  const recent = state.messages.filter((m) => m.template.startsWith("fee_")).slice(0, 6);

  return (
    <Card>
      <CardHeader
        title="WhatsApp reminder sequence"
        description="Meta-approved Utility templates. Each message carries a 1-tap UPI pay button."
        action={
          <label className="flex items-center gap-2 text-[13px] font-medium">
            Autopilot
            <Switch checked={state.autopilotOn} onCheckedChange={setAutopilotOn} aria-label="Autopilot on" />
          </label>
        }
      />

      {/* Timeline */}
      <div className="border-b border-line px-4 pb-4 pt-5">
        <ol className="relative grid grid-cols-4 gap-2">
          <span className="absolute left-[12.5%] right-[12.5%] top-[11px] h-px bg-line" aria-hidden />
          {state.reminderSteps.map((s) => (
            <li key={s.key} className="relative flex flex-col items-center text-center">
              <button
                type="button"
                onClick={() => setActive(s.key)}
                className={cn(
                  "relative z-10 flex size-6 items-center justify-center rounded-full border-2 bg-white font-mono text-[9px] font-semibold transition-colors",
                  !s.enabled && "border-slate-300 text-ink-faint",
                  s.enabled && s.key === "T+10" && "border-overdue text-overdue",
                  s.enabled && s.key === "T+3" && "border-due text-due",
                  s.enabled && (s.key === "T0" || s.key === "T-7") && "border-brand text-brand",
                  active === s.key && "ring-4 ring-brand/15",
                )}
                aria-label={`Preview ${s.label}`}
              >
                {s.offset > 0 ? `+${s.offset}` : s.offset}
              </button>
              <button type="button" onClick={() => setActive(s.key)} className="mt-2 text-[12px] font-medium text-ink">
                {s.key === "T0" ? "Due date" : `${s.key.replace("T", "T ")} days`}
              </button>
              <span className="text-2xs text-ink-muted">{s.label}</span>
              <div className="mt-2 flex items-center gap-1.5">
                <Switch
                  checked={s.enabled}
                  onCheckedChange={() => toggleReminderStep(s.key)}
                  aria-label={`Enable ${s.label}`}
                  className="scale-90"
                />
              </div>
              {s.escalateToPrincipal ? <span className="mt-1 text-[10px] text-overdue">+ Principal call list</span> : null}
            </li>
          ))}
        </ol>
      </div>

      <div className="grid lg:grid-cols-[1fr_1fr]">
        {/* WhatsApp preview */}
        <div className="border-b border-line p-4 lg:border-b-0 lg:border-r">
          <div className="mb-2 flex flex-wrap items-center gap-1.5 text-2xs">
            <Mono className="rounded bg-slate-100 px-1.5 py-0.5 text-ink-soft">{meta.name}</Mono>
            <Badge tone="paid">{meta.category}</Badge>
            <Badge tone="neutral">hi_IN + en_IN</Badge>
            {!step.enabled ? <Badge tone="overdue">Disabled</Badge> : null}
          </div>
          <div className="rounded-lg bg-[#ECE5DD] p-3">
            <div className="max-w-[340px] rounded-md bg-white p-3 text-[13px] leading-snug shadow-card">
              <p className="mb-1 text-[11px] font-semibold text-[#075E54]">Shri Vidya Niketan ✓</p>
              {feeMessage(step.template, sample, "Q3", amount, q3.due)}
              <p className="mt-1.5 text-right font-mono text-[10px] text-ink-faint">{formatDateTime(`${sendDate}T09:00:00`)}</p>
              <div className="mt-2 grid divide-y divide-line border-t border-line text-center text-[13px] font-medium text-[#027EB5]">
                <a href={upiIntent(sample, "Q3", amount)} className="flex items-center justify-center gap-1 py-1.5">
                  <ExternalLink className="size-3" /> Pay {formatINR(amount)} via UPI
                </a>
                {step.key === "T+3" || step.key === "T+10" ? <span className="py-1.5">Request instalment plan</span> : null}
              </div>
            </div>
          </div>
          <dl className="mt-3 space-y-1 text-2xs">
            <div className="flex gap-2">
              <dt className="w-20 shrink-0 text-ink-muted">Button URL</dt>
              <dd>
                <Mono className="break-all text-[11px]">{shortPayLink(sample, "Q3")}</Mono>
              </dd>
            </div>
            <div className="flex gap-2">
              <dt className="w-20 shrink-0 text-ink-muted">Redirects to</dt>
              <dd>
                <Mono className="break-all text-[11px] text-ink-soft">{upiIntent(sample, "Q3", amount)}</Mono>
              </dd>
            </div>
          </dl>
        </div>

        {/* Run + cost */}
        <div className="flex flex-col p-4">
          <div className="grid grid-cols-2 gap-px overflow-hidden rounded-md border border-line bg-line">
            <div className="bg-white px-3 py-2.5">
              <p className="text-2xs text-ink-muted">WhatsApp sent (Dec)</p>
              <p className="font-mono text-base font-semibold num">{state.monthMessages.utility.toLocaleString("en-IN")}</p>
            </div>
            <div className="bg-white px-3 py-2.5">
              <p className="text-2xs text-ink-muted">Meta cost @ ₹{WA_UTILITY_RATE}/msg</p>
              <p className="font-mono text-base font-semibold num">{formatINR(monthCost)}</p>
            </div>
          </div>
          <p className="mt-2 text-2xs text-ink-muted">
            Last run: <Mono>{state.lastAutopilotRun ? formatDateTime(state.lastAutopilotRun) : "never"}</Mono> · Daily at 9:00 AM ·{" "}
            {kpis.overdueStudents} students overdue
          </p>
          <Button className="mt-3" disabled={!state.autopilotOn} onClick={() => setLastRun(runAutopilot())}>
            <Play /> Run Autopilot now
          </Button>
          {!state.autopilotOn ? <p className="mt-1 text-2xs text-overdue">Autopilot is paused. Turn it on to send.</p> : null}
          {lastRun ? (
            <p className="mt-2 flex items-center gap-1.5 rounded-md bg-paid-50 px-2.5 py-1.5 text-[12px] text-paid-700 animate-slide-up">
              <Zap className="size-3.5" /> {lastRun.sent} reminders delivered · cost {formatINR(lastRun.cost)}. Payments
              will appear as parents tap the link.
            </p>
          ) : null}

          <p className="mb-1 mt-4 text-xs font-medium text-ink-soft">Recent fee messages</p>
          <ul className="flex-1 divide-y divide-line rounded-md border border-line text-[12px]">
            {recent.length === 0 ? (
              <Empty>No reminders sent in this session yet.</Empty>
            ) : (
              recent.map((m) => {
                const s = m.studentId ? studentMap.get(m.studentId) : null;
                return (
                  <li key={m.id} className="flex items-center gap-2 px-2.5 py-1.5">
                    <Mono className="text-ink-faint">{formatTime(m.sentAt)}</Mono>
                    <span className="truncate">{s?.name}</span>
                    <Mono className="text-ink-faint">{maskPhone(m.to)}</Mono>
                    <span className="ml-auto flex shrink-0 items-center gap-0.5 text-[#34B7F1]">
                      <CheckCheck className="size-3.5" />
                    </span>
                  </li>
                );
              })
            )}
          </ul>
        </div>
      </div>
    </Card>
  );
}
