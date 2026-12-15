"use client";

import * as React from "react";
import { CalendarDays, ChevronDown, X } from "lucide-react";
import { useSchool } from "@/context/SchoolContext";
import { festivalsInYear } from "@/data/calendarEngine";
import { cn, formatDate } from "@/lib/utils";
import type { HourMode } from "./useGateContext";

export function FestivalSimulator({
  activeDate,
  deviceDate,
  hourMode,
  onHourMode,
}: {
  activeDate: string | null;
  deviceDate: string | null;
  hourMode: HourMode;
  onHourMode: (m: HourMode) => void;
}) {
  const { state, setCalendarOverride } = useSchool();
  const [open, setOpen] = React.useState(false);
  const year = Number((activeDate ?? deviceDate ?? "2026").slice(0, 4));
  const list = React.useMemo(() => festivalsInYear(year === 2027 ? 2027 : 2026), [year]);
  const override = state.calendarOverride;

  const pick = (iso: string | null) => {
    setCalendarOverride(iso);
  };

  return (
    <div className="no-print fixed bottom-4 right-4 z-40">
      {open ? (
        <div className="mb-2 w-[300px] overflow-hidden rounded-lg border border-line bg-white shadow-pop animate-slide-up">
          <div className="flex items-center justify-between border-b border-line px-3 py-2">
            <p className="text-[13px] font-semibold">Demo date / festival simulator</p>
            <button className="rounded p-1 text-ink-muted hover:bg-slate-100" onClick={() => setOpen(false)} aria-label="Close simulator">
              <X className="size-3.5" />
            </button>
          </div>
          <div className="max-h-[300px] overflow-y-auto p-1.5 scrollbar-thin">
            <Option active={!override} onClick={() => pick(null)} label="Device date (today)" sub={deviceDate ? formatDate(deviceDate) : ""} />
            <Option
              active={override === "2026-12-16"}
              onClick={() => pick("2026-12-16")}
              label="Normal school day"
              sub="16 Dec 2026"
            />
            <p className="px-2 pb-1 pt-2 text-2xs font-medium uppercase tracking-wide text-ink-faint">Festivals & jayantis</p>
            {list.map(({ date, festival }) => (
              <Option
                key={date}
                active={override === date}
                onClick={() => pick(date)}
                label={festival.name}
                sub={formatDate(date)}
              />
            ))}
            <label className="mt-1 flex items-center justify-between gap-2 px-2 py-1.5 text-[12px] text-ink-soft">
              Any date
              <input
                type="date"
                className="h-8 rounded border border-line px-1.5 font-mono text-[12px]"
                value={override ?? ""}
                onChange={(e) => pick(e.target.value || null)}
              />
            </label>
          </div>
          <div className="border-t border-line px-3 py-2">
            <p className="mb-1 text-2xs text-ink-muted">Time of day</p>
            <div className="grid grid-cols-4 gap-1">
              {(["auto", "morning", "afternoon", "evening"] as const).map((m) => (
                <button
                  key={m}
                  onClick={() => onHourMode(m)}
                  className={cn(
                    "h-7 rounded text-[11px] font-medium capitalize",
                    hourMode === m ? "bg-brand text-white" : "bg-slate-100 text-ink-soft hover:bg-slate-200",
                  )}
                >
                  {m}
                </button>
              ))}
            </div>
            {!state.settings.festivalThemes ? (
              <p className="mt-2 text-2xs text-due">Festival themes are off in Admin › Settings.</p>
            ) : null}
          </div>
        </div>
      ) : null}
      <button
        onClick={() => setOpen((o) => !o)}
        className="ml-auto flex items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1.5 text-[12px] shadow-pop hover:bg-slate-50"
        aria-expanded={open}
      >
        <CalendarDays className="size-3.5 text-brand" />
        <span className="font-mono num">{activeDate ? formatDate(activeDate) : "—"}</span>
        {override ? <span className="rounded bg-due-50 px-1 text-[10px] font-medium text-due">SIMULATED</span> : null}
        <ChevronDown className={cn("size-3.5 text-ink-muted transition-transform", open && "rotate-180")} />
      </button>
    </div>
  );
}

function Option({ active, onClick, label, sub }: { active: boolean; onClick: () => void; label: string; sub: string }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex w-full items-center justify-between rounded px-2 py-1.5 text-left text-[13px]",
        active ? "bg-brand-50 text-brand" : "hover:bg-slate-50",
      )}
    >
      <span className="font-medium">{label}</span>
      <span className="font-mono text-[11px] text-ink-muted">{sub}</span>
    </button>
  );
}
