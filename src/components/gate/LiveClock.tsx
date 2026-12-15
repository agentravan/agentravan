"use client";

import * as React from "react";

/** Top-right live status widget: date, LIVE clock, portal status. Uses the device time. */
export function LiveClock() {
  const [now, setNow] = React.useState<Date | null>(null);
  React.useEffect(() => {
    setNow(new Date());
    const t = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(t);
  }, []);
  const date = now?.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" }) ?? "\u00A0";
  const time = now?.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }) ?? "--:--:-- --";
  return (
    <div
      className="min-w-[188px] rounded-2xl border border-white/35 bg-[rgba(78,76,48,0.45)] px-3.5 py-2 text-center text-white shadow-[0_12px_30px_-12px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.3)] backdrop-blur-xl max-sm:min-w-0 max-sm:px-2.5 max-sm:py-1.5"
      role="timer"
      aria-live="off"
    >
      <p className="text-[12px] leading-tight text-white/95 max-sm:text-[10.5px]">{date}</p>
      <p className="mt-0.5 flex items-center justify-center gap-1.5 leading-none">
        <span className="rounded-md bg-[#DC2626] px-1.5 py-[3px] text-[10px] font-bold tracking-wide max-sm:text-[9px]">LIVE</span>
        <span className="text-[20px] font-bold tabular-nums tracking-tight [text-shadow:0_1px_2px_rgba(0,0,0,0.4)] max-sm:text-[16px]">
          <span className="mr-1 text-white/80">•</span>
          {time}
        </span>
      </p>
      <p className="mt-0.5 text-[12px] leading-tight text-white/75 max-sm:text-[10.5px]">School Portal Active</p>
    </div>
  );
}
