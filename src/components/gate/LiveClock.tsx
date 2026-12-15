"use client";

import * as React from "react";

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** Top-right date/time chip. Shows SIMULATED when a demo date override is active. */
export function LiveClock({ date, simulated, label }: { date: string | null; simulated: boolean; label: string }) {
  const [now, setNow] = React.useState<Date | null>(null);
  React.useEffect(() => {
    setNow(new Date());
    const t = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(t);
  }, []);
  if (!now || !date) return <div className="h-[66px] w-[210px]" aria-hidden />;
  const d = new Date(`${date}T12:00:00`);
  const time = now.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }).toUpperCase();
  return (
    <div className="rounded-xl border border-white/40 bg-[rgba(64,58,42,0.38)] px-4 py-2 text-center text-white shadow-[0_12px_30px_-12px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.3)] backdrop-blur-xl">
      <p className="text-[12px] text-white/90">
        {DAYS[d.getDay()]}, {MONTHS[d.getMonth()]} {d.getDate()}, {d.getFullYear()}
      </p>
      <p className="flex items-center justify-center gap-1.5"><span className="sr-only">Now</span>
        <span className={simulated ? "rounded bg-[#B45309] px-1.5 py-px text-[10px] font-bold" : "rounded bg-[#DC2626] px-1.5 py-px text-[10px] font-bold"}>
          {simulated ? "SIMULATED" : "LIVE"}
        </span>
        <span className="text-[20px] font-bold tabular-nums tracking-tight [text-shadow:0_1px_2px_rgba(0,0,0,0.4)]">{time}</span>
      </p>
      <p className="text-[12px] text-white/90">{label}</p>
    </div>
  );
}
