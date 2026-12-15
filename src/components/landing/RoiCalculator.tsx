"use client";

import * as React from "react";
import { Slider } from "@/components/ui/radix";
import { formatINR, formatINRCompact, formatNumber } from "@/lib/utils";

/** Conservative assumptions, shown to the visitor next to the result. */
const OVERDUE_SHARE = 0.22; // share of annual billing overdue at quarter-end in Tier-2 private schools
const AUTOPILOT_RECOVERY = 0.6; // share of that overdue amount pulled forward by the 4-step sequence
const PRICE_PER_STUDENT_YEAR = 15 * 12; // Fee Autopilot, annual prepaid

export function RoiCalculator() {
  const [students, setStudents] = React.useState(1200);
  const [fee, setFee] = React.useState(45_000);

  const billing = students * fee;
  const overdue = billing * OVERDUE_SHARE;
  const recovered = overdue * AUTOPILOT_RECOVERY;
  const cost = students * PRICE_PER_STUDENT_YEAR;
  const multiple = recovered / cost;

  return (
    <div className="grid overflow-hidden rounded-lg border border-line bg-white shadow-card md:grid-cols-[1.1fr_1fr]">
      <div className="space-y-7 p-6">
        <div>
          <div className="mb-2 flex items-baseline justify-between">
            <label className="text-sm font-medium text-ink">Total students</label>
            <span className="font-mono text-sm num text-ink">{formatNumber(students)}</span>
          </div>
          <Slider label="Total students" value={students} min={200} max={3000} step={50} onChange={setStudents} />
          <div className="mt-1 flex justify-between font-mono text-2xs text-ink-faint num">
            <span>200</span>
            <span>3,000</span>
          </div>
        </div>
        <div>
          <div className="mb-2 flex items-baseline justify-between">
            <label className="text-sm font-medium text-ink">Average annual fee per student</label>
            <span className="font-mono text-sm num text-ink">{formatINR(fee)}</span>
          </div>
          <Slider label="Average annual fee" value={fee} min={15_000} max={80_000} step={1_000} onChange={setFee} />
          <div className="mt-1 flex justify-between font-mono text-2xs text-ink-faint num">
            <span>₹15,000</span>
            <span>₹80,000</span>
          </div>
        </div>
        <p className="border-t border-line pt-4 text-xs leading-relaxed text-ink-muted">
          Assumes {Math.round(OVERDUE_SHARE * 100)}% of annual billing sits overdue at quarter-end (typical for Tier-2
          CBSE schools) and the 4-step WhatsApp sequence pulls {Math.round(AUTOPILOT_RECOVERY * 100)}% of it in before
          the next quarter. Cost uses the Fee Autopilot plan at ₹15/student/month, annual prepaid.
        </p>
      </div>
      <div className="border-t border-line bg-slate-50/70 p-6 md:border-l md:border-t-0">
        <dl className="space-y-4">
          <Row label="Annual fee billing" value={formatINRCompact(billing)} />
          <Row label="Typically overdue at any time" value={formatINRCompact(overdue)} tone="overdue" />
          <Row label="Recovered faster by Autopilot / year" value={formatINRCompact(recovered)} tone="paid" big />
          <Row label="Net annual SaaS cost" value={formatINR(cost)} />
        </dl>
        <div className="mt-5 rounded-md border border-paid-100 bg-paid-50 px-4 py-3">
          <p className="text-xs text-paid-700">Cash pulled forward per ₹1 spent</p>
          <p className="font-mono text-2xl font-semibold text-paid-700 num">{multiple.toFixed(0)}×</p>
        </div>
      </div>
    </div>
  );
}

function Row({ label, value, tone, big }: { label: string; value: string; tone?: "paid" | "overdue"; big?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className="text-[13px] text-ink-soft">{label}</dt>
      <dd
        className={
          "font-mono num " +
          (big ? "text-xl font-semibold " : "text-[15px] ") +
          (tone === "paid" ? "text-paid" : tone === "overdue" ? "text-overdue" : "text-ink")
        }
      >
        {value}
      </dd>
    </div>
  );
}
