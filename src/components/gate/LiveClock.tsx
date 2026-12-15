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
    <div className="rounded-lg border border-[#E7C88A]/70 bg-[#2B1D10]/70 px-3.5 py-2 text-center text-[#FDF3DF] shadow-pop backdrop-blur-md">
      <p className="text-[12px] text-[#F3DEB8]">
        {DAYS[d.getDay()]}, {MONTHS[d.getMonth()]} {d.getDate()}, {d.getFullYear()}
      </p>
      <p className="flex items-center justify-center gap-2">
        <span className={simulated ? "rounded bg-[#B45309] px-1.5 text-[10px] font-bold" : "rounded bg-[#DC2626] px-1.5 text-[10px] font-bold"}>
          {simulated ? "SIMULATED" : "LIVE"}
        </span>
        <span className="font-mono text-[18px] font-semibold num">{time}</span>
      </p>
      <p className="text-[11px] text-[#F6C453]">{label}</p>
    </div>
  );
}
