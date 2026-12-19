"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export function Table({ head, children, minWidth = 520 }: { head: string[]; children: React.ReactNode; minWidth?: number }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-[12.5px]" style={{ minWidth }}>
        <thead className="text-slate-400">
          <tr>
            {head.map((h) => (
              <th key={h} className="px-2 py-2 font-normal">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="text-slate-200 [&_td]:px-2 [&_td]:py-2 [&_tr]:border-t [&_tr]:border-white/5">{children}</tbody>
      </table>
    </div>
  );
}

const PILL = {
  green: "border-emerald-400/40 bg-emerald-500/15 text-emerald-200",
  amber: "border-amber-300/40 bg-amber-400/15 text-amber-200",
  red: "border-red-400/40 bg-red-500/15 text-red-200",
  blue: "border-sky-400/40 bg-sky-500/15 text-sky-200",
  grey: "border-white/15 bg-white/5 text-slate-300",
} as const;

export function Pill({ tone = "grey", children }: { tone?: keyof typeof PILL; children: React.ReactNode }) {
  return <span className={cn("inline-flex rounded-full border px-2 py-0.5 text-[11px]", PILL[tone])}>{children}</span>;
}

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block min-w-0 text-[12px] text-slate-300">
      <span className="mb-1 block">{label}</span>
      {children}
    </label>
  );
}

export const inputCls =
  "h-9 w-full rounded-lg border border-white/15 bg-white/5 px-2.5 text-[13px] text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-400/50";

/** Shown in place of an action button the role is not allowed to use. */
export function NoPerm() {
  return <span className="text-[11px] text-slate-500">No permission</span>;
}
