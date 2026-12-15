"use client";

import * as React from "react";
import { Bus } from "lucide-react";
import { Ring } from "@/components/shell/Glass";
import { BUS4_STOPS } from "@/data/panelData";

const ROUTE = "M60 250 C140 250 150 170 230 170 S330 210 380 150 S470 70 560 80 S650 40 700 40";

/** Trip-scoped live map for Bus #4, shared by the driver console and the parent portal. */
export function RouteMap({ progress }: { progress: number }) {
  const ref = React.useRef<SVGPathElement>(null);
  const [pts, setPts] = React.useState<{ bus: { x: number; y: number }; stops: { x: number; y: number }[] } | null>(null);
  React.useEffect(() => {
    const p = ref.current;
    if (!p) return;
    const L = p.getTotalLength();
    const at = (f: number) => {
      const pt = p.getPointAtLength(L * f);
      return { x: pt.x, y: pt.y };
    };
    setPts({ bus: at(progress), stops: BUS4_STOPS.map((s) => at(s.at)) });
  }, [progress]);

  return (
    <div className="relative overflow-hidden rounded-xl border border-white/10 bg-[#0A1222]">
      <svg viewBox="0 0 760 290" className="block h-auto w-full" role="img" aria-label="Live route map">
        {Array.from({ length: 16 }).map((_, i) => (
          <line key={`v${i}`} x1={i * 50 + 10} y1="0" x2={i * 50 - 30} y2="290" stroke="#1E2A40" strokeWidth="7" />
        ))}
        {Array.from({ length: 7 }).map((_, i) => (
          <line key={`h${i}`} x1="0" y1={i * 48 + 10} x2="760" y2={i * 48 + 22} stroke="#1E2A40" strokeWidth="6" />
        ))}
        <rect x="80" y="20" width="110" height="70" rx="8" fill="#13324A" opacity="0.6" />
        <rect x="560" y="190" width="150" height="80" rx="8" fill="#13324A" opacity="0.6" />
        <path d={ROUTE} fill="none" stroke="#1D4ED8" strokeOpacity="0.35" strokeWidth="9" strokeLinecap="round" />
        <path ref={ref} d={ROUTE} fill="none" stroke="#38BDF8" strokeWidth="5" strokeLinecap="round" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - progress} />
        {pts?.stops.map((s, i) => (
          <g key={i}>
            <circle cx={s.x} cy={s.y} r="7" fill={i === 0 ? "#3B82F6" : BUS4_STOPS[i]!.at <= progress ? "#10B981" : "#0F172A"} stroke="#38BDF8" strokeWidth="2.5" />
            <text x={s.x} y={s.y - 13} textAnchor="middle" fontSize="11" fill="#CBD5E1" fontFamily="Inter">
              {BUS4_STOPS[i]!.name}
            </text>
          </g>
        ))}
        {pts ? (
          <g transform={`translate(${pts.bus.x - 15} ${pts.bus.y - 11})`}>
            <rect width="30" height="22" rx="5" fill="#FACC15" stroke="#0F172A" strokeWidth="2" />
            <Bus x={7} y={3} width={16} height={16} color="#0F172A" />
          </g>
        ) : null}
      </svg>
      <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-md bg-black/40 px-2 py-1 text-[11px] text-emerald-200">
        <Ring value={progress} size={14} stroke={2.5} color="#34D399" /> Live tracking
      </span>
    </div>
  );
}
