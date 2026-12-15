"use client";

import * as React from "react";
import { Bus as BusIcon, MapPin, Play, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge, Mono } from "@/components/ui/primitives";
import { useSchool } from "@/context/SchoolContext";
import type { Student } from "@/data/types";

const STOPS = [
  { name: "School gate", at: 0 },
  { name: "Bombay Hospital", at: 0.38 },
  { name: "Scheme 54 square", at: 0.7 },
  { name: "Vijay Nagar stop", at: 1 },
];
const ROUTE = "M 40 210 C 120 200, 140 120, 220 120 S 330 160, 380 100 S 470 40, 560 50";
const TRIP_MS = 22_000;

/**
 * Trip-scoped live map. Location is shown only while a trip is running;
 * nothing renders before start or after drop.
 */
export function BusTrip({ student }: { student: Student }) {
  const { addSafetyEvent } = useSchool();
  const pathRef = React.useRef<SVGPathElement>(null);
  const [running, setRunning] = React.useState(false);
  const [done, setDone] = React.useState(false);
  const [progress, setProgress] = React.useState(0);
  const [pos, setPos] = React.useState({ x: 40, y: 210 });
  const announced = React.useRef(false);

  React.useEffect(() => {
    if (!running) return;
    let raf = 0;
    const start = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / TRIP_MS);
      setProgress(p);
      const path = pathRef.current;
      if (path) {
        const pt = path.getPointAtLength(path.getTotalLength() * p);
        setPos({ x: pt.x, y: pt.y });
      }
      if (p < 1) raf = requestAnimationFrame(tick);
      else {
        setRunning(false);
        setDone(true);
        if (!announced.current) {
          announced.current = true;
          addSafetyEvent(student.id, "bus-drop", `Dropped at Vijay Nagar stop from Bus #${student.bus} (attendant: Sunita Bai)`);
        }
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [running, addSafetyEvent, student.id, student.bus]);

  const etaMin = Math.max(0, Math.round((1 - progress) * 38));
  const nextStop = STOPS.find((s) => s.at > progress) ?? STOPS[STOPS.length - 1]!;

  if (!running) {
    return (
      <div className="rounded-md border border-dashed border-line p-4 text-center">
        <BusIcon className="mx-auto size-5 text-ink-faint" />
        <p className="mt-2 text-[13px] font-medium">
          {done ? "Return trip completed" : `Return trip · Bus #${student.bus} · starts 2:10 PM`}
        </p>
        <p className="mx-auto mt-1 max-w-xs text-2xs text-ink-muted">
          Live location is visible only while a trip is running and is deleted after 30 days.
        </p>
        {!done ? (
          <Button size="sm" variant="secondary" className="mt-3" onClick={() => {
            announced.current = false;
            setProgress(0);
            setRunning(true);
          }}>
            <Play /> Start demo trip
          </Button>
        ) : (
          <p className="mt-2 inline-flex items-center gap-1 text-xs text-paid-700">
            <ShieldCheck className="size-3.5" /> Location sharing stopped
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-md border border-line animate-fade-in">
      <div className="flex items-center justify-between border-b border-line px-3 py-2 text-[12px]">
        <span className="flex items-center gap-1.5 font-medium">
          <span className="relative flex size-2">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-paid opacity-60" />
            <span className="relative inline-flex size-2 rounded-full bg-paid" />
          </span>
          Bus #{student.bus} live
        </span>
        <Badge tone="brand">
          Next: {nextStop.name} · ETA <Mono>{etaMin} min</Mono>
        </Badge>
      </div>
      <svg viewBox="0 0 600 250" className="block w-full bg-[#F4F6F8]" role="img" aria-label="Live bus route map">
        {/* street grid */}
        {Array.from({ length: 12 }).map((_, i) => (
          <line key={`v${i}`} x1={i * 52} y1="0" x2={i * 52 + 30} y2="250" stroke="#E5E9EE" strokeWidth="6" />
        ))}
        {Array.from({ length: 5 }).map((_, i) => (
          <line key={`h${i}`} x1="0" y1={i * 58 + 20} x2="600" y2={i * 58 + 5} stroke="#E5E9EE" strokeWidth="6" />
        ))}
        <path d={ROUTE} fill="none" stroke="#CBD5E1" strokeWidth="5" strokeLinecap="round" />
        <path
          ref={pathRef}
          d={ROUTE}
          fill="none"
          stroke="#1E40AF"
          strokeWidth="5"
          strokeLinecap="round"
          pathLength={1}
          strokeDasharray="1"
          strokeDashoffset={1 - progress}
        />
        {STOPS.map((s) => {
          const path = pathRef.current;
          const pt = path ? path.getPointAtLength(path.getTotalLength() * s.at) : { x: 0, y: 0 };
          return (
            <g key={s.name}>
              <circle cx={pt.x} cy={pt.y} r="5" fill="#fff" stroke={progress >= s.at ? "#1E40AF" : "#94A3B8"} strokeWidth="2" />
              <text x={pt.x} y={pt.y + 20} textAnchor="middle" fontSize="11" fill="#334155" fontFamily="Inter">
                {s.name}
              </text>
            </g>
          );
        })}
        <g transform={`translate(${pos.x - 13} ${pos.y - 13})`}>
          <rect width="26" height="26" rx="6" fill="#F59E0B" stroke="#fff" strokeWidth="2" />
          <text x="13" y="17" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0F172A" fontFamily="Inter">
            {student.bus}
          </text>
        </g>
      </svg>
      <p className="flex items-center gap-1 px-3 py-1.5 text-2xs text-ink-muted">
        <MapPin className="size-3" /> Driver app GPS · updates every 10 s · trip-scoped (DPDP Rules 2025 safety exemption)
      </p>
    </div>
  );
}
