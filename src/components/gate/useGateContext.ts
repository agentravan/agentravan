"use client";

import * as React from "react";
import { useSchool } from "@/context/SchoolContext";
import { buildGateContext, localISODate, type GateContext } from "@/data/calendarEngine";

export type HourMode = "auto" | "morning" | "afternoon" | "evening";

const HOUR: Record<Exclude<HourMode, "auto">, number> = { morning: 9, afternoon: 14, evening: 19 };

/**
 * Gate greeting for the active date: the simulator override if set,
 * otherwise the device date. Computed after mount so server and client
 * render the same markup.
 */
export function useGateContext(hourMode: HourMode = "auto"): { ctx: GateContext | null; deviceDate: string | null } {
  const { state, hydrated } = useSchool();
  const [now, setNow] = React.useState<Date | null>(null);

  React.useEffect(() => {
    setNow(new Date());
    const t = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(t);
  }, []);

  const ctx = React.useMemo(() => {
    if (!now || !hydrated) return null;
    const date = state.calendarOverride ?? localISODate(now);
    const hour = hourMode === "auto" ? now.getHours() : HOUR[hourMode];
    return buildGateContext(date, hour, state.settings);
  }, [now, hydrated, state.calendarOverride, state.settings, hourMode]);

  return { ctx, deviceDate: now ? localISODate(now) : null };
}
