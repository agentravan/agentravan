"use client";

import * as React from "react";
import type { FestivalTheme } from "@/data/calendarEngine";

/**
 * Traditional Indian brick school gateway (SVG, 1200 x 760 design grid).
 * Static architecture is one SVG; the two iron doors are HTML layers so they
 * can swing in 3D. Only transform and opacity animate (GPU, no layout shift).
 *
 * All overlay positions are percentages of the 1200 x 760 grid:
 *   opening (between pillars): x 420..780, y 214..690
 */
export const GRID = { w: 1200, h: 760, open: { x: 420, y: 214, w: 360, h: 476 } };
export const pct = {
  x: (v: number) => `${(v / GRID.w) * 100}%`,
  y: (v: number) => `${(v / GRID.h) * 100}%`,
};

const EASE = "cubic-bezier(0.65, 0, 0.35, 1)";

export function BrickGate({
  open,
  wide,
  theme,
  instant,
  schoolName,
  motto,
  children,
}: {
  open: boolean;
  wide: boolean;
  theme: FestivalTheme | null;
  instant: boolean;
  schoolName: string;
  motto: string;
  /** Absolutely positioned overlays in grid percentages. */
  children?: React.ReactNode;
}) {
  const festive = theme !== null;
  const lit = theme === "diya" || theme === "saffron" || theme === "peacock" || theme === "spring";
  const angle = wide ? 100 : open ? 82 : 0;
  const dur = instant ? "0ms" : wide ? "750ms" : "1150ms";

  return (
    <div
      className="absolute inset-y-0 left-1/2 aspect-[1200/760] h-full -translate-x-1/2"
      style={{ maxWidth: "none", containerType: "size" }}
    >
      <div
        className="absolute inset-0"
        style={{
          transform: wide ? "scale(1.18)" : "scale(1)",
          transformOrigin: "50% 62%",
          opacity: wide ? 0 : 1,
          transition: instant ? "none" : `transform 900ms ${EASE}, opacity 520ms ease 380ms`,
          willChange: "transform, opacity",
        }}
      >
        <svg viewBox="0 0 1200 760" className="absolute inset-0 h-full w-full" aria-hidden>
          <Defs />
          {/* sky + warm light */}
          <rect width="1200" height="760" fill="url(#sky)" />
          {/* distant trees and school block */}
          <g opacity="0.55">
            <circle cx="90" cy="250" r="120" fill="#8FA97A" />
            <circle cx="200" cy="210" r="90" fill="#9DB887" />
            <circle cx="1110" cy="240" r="125" fill="#8FA97A" />
            <circle cx="1010" cy="215" r="85" fill="#9DB887" />
          </g>

          {/* campus seen through the opening */}
          <g clipPath="url(#openingClip)">
            <rect x="420" y="150" width="360" height="560" fill="url(#campus)" />
            <rect x="470" y="300" width="260" height="120" fill="#C9A88C" opacity="0.45" />
            {Array.from({ length: 6 }).map((_, i) => (
              <rect key={i} x={486 + i * 40} y="320" width="20" height="26" fill="#F4E4CC" opacity="0.6" />
            ))}
            <ellipse cx="455" cy="440" rx="70" ry="60" fill="#7F9C6C" opacity="0.8" />
            <ellipse cx="745" cy="440" rx="70" ry="60" fill="#7F9C6C" opacity="0.8" />
            <path d="M560 690 L590 430 L610 430 L640 690 Z" fill="#D9CCBB" />
            <rect x="420" y="560" width="360" height="130" fill="#A7BE8D" opacity="0.35" />
          </g>

          {/* boundary walls with kangura (merlon) coping */}
          <Wall x={0} w={300} />
          <Wall x={900} w={300} />

          {/* pillars */}
          <Pillar x={300} lit={lit} />
          <Pillar x={780} lit={lit} />

          {/* sandstone beam and name plaque */}
          <path d="M282 150 V98 Q282 86 294 86 H906 Q918 86 918 98 V150 Z" fill="url(#sandstone)" stroke="#B89A72" strokeWidth="2" />
          <path d="M282 150 H918 V170 H282 Z" fill="#CDB591" stroke="#B89A72" strokeWidth="1.5" />
          {/* carved rosettes */}
          {[330, 870].map((cx) => (
            <g key={cx} opacity="0.75">
              <circle cx={cx} cy="118" r="18" fill="none" stroke="#A98B62" strokeWidth="2" />
              <circle cx={cx} cy="118" r="7" fill="#A98B62" />
            </g>
          ))}
          {/* school name + motto are HTML overlays (below) so they stay legible on phones */}

          {/* arch over the opening */}
          <path d="M420 214 Q600 150 780 214" fill="none" stroke="#B89A72" strokeWidth="10" />
          <path d="M420 214 Q600 150 780 214 L780 170 L420 170 Z" fill="url(#brick)" />

          {/* ground */}
          <rect x="0" y="690" width="1200" height="70" fill="url(#paving)" />
          <path d="M0 690 H1200" stroke="#B9A891" strokeWidth="2" />

          {/* festival decor */}
          {festive ? <Festive theme={theme!} /> : null}

          {/* warm light from the opening */}
          <rect width="1200" height="760" fill="url(#glow)" style={{ mixBlendMode: "soft-light" }} />
        </svg>

        {/* Iron doors (HTML for real 3D swing) */}
        <div
          className="absolute overflow-hidden"
          style={{
            left: pct.x(GRID.open.x),
            top: pct.y(GRID.open.y),
            width: pct.x(GRID.open.w),
            height: pct.y(GRID.open.h),
            perspective: "1600px",
          }}
        >
          <Door side="left" angle={angle} dur={dur} />
          <Door side="right" angle={angle} dur={dur} />
        </div>

        {/* Name plaque: HTML so it auto-fits the screen width on phones */}
        <div
          className="absolute flex -translate-x-1/2 flex-col items-center text-center"
          style={{ left: "50%", top: pct.y(96), width: "min(45%, 94vw)" }}
        >
          <p
            className="w-full truncate bg-gradient-to-b from-[#F2CF73] to-[#A9761B] bg-clip-text font-bold uppercase tracking-[0.08em] text-transparent [-webkit-text-stroke:0.4px_#6B4A16]"
            style={{ fontSize: "clamp(13px, min(3cqh, 4.2vw), 30px)" }}
          >
            {schoolName}
          </p>
          <p className="mt-0.5 text-[#6B4F2F]" style={{ fontSize: "clamp(10px, 1.6cqh, 14px)" }}>
            {motto}
          </p>
        </div>

        {children}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */

function Defs() {
  return (
    <defs>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#F3E2C3" />
        <stop offset="0.6" stopColor="#FAF1E1" />
        <stop offset="1" stopColor="#F2E6D3" />
      </linearGradient>
      <linearGradient id="campus" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#FFF4DC" />
        <stop offset="0.55" stopColor="#F3E5CB" />
        <stop offset="1" stopColor="#D6CBB8" />
      </linearGradient>
      <linearGradient id="sandstone" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#E9D6B4" />
        <stop offset="1" stopColor="#D5BC93" />
      </linearGradient>
      <linearGradient id="gold" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#F2CF73" />
        <stop offset="1" stopColor="#B98523" />
      </linearGradient>
      <radialGradient id="glow" cx="0.5" cy="0.45" r="0.6">
        <stop offset="0" stopColor="#FFE2A8" stopOpacity="0.55" />
        <stop offset="1" stopColor="#7A4B26" stopOpacity="0.25" />
      </radialGradient>
      <pattern id="brick" width="48" height="24" patternUnits="userSpaceOnUse">
        <rect width="48" height="24" fill="#A9573B" />
        <rect x="1" y="1" width="46" height="10" rx="1" fill="#B8654A" />
        <rect x="-23" y="13" width="46" height="10" rx="1" fill="#B35F44" />
        <rect x="25" y="13" width="46" height="10" rx="1" fill="#BD6B4F" />
        <path d="M0 12 H48 M0 24 H48 M0 0 V12 M24 12 V24" stroke="#D8C4AE" strokeWidth="1.4" />
      </pattern>
      <pattern id="paving" width="80" height="35" patternUnits="userSpaceOnUse">
        <rect width="80" height="35" fill="#D7CAB6" />
        <path d="M0 0 H80 M0 0 V35 M40 17 H80" stroke="#C3B49D" strokeWidth="1.5" />
      </pattern>
      <clipPath id="openingClip">
        <path d="M420 690 V214 Q600 150 780 214 V690 Z" />
      </clipPath>
    </defs>
  );
}

function Wall({ x, w }: { x: number; w: number }) {
  const caps = Math.floor(w / 46);
  return (
    <g>
      <rect x={x} y={340} width={w} height={350} fill="url(#brick)" />
      <rect x={x} y={326} width={w} height={16} fill="#D9C4A0" stroke="#BFA47D" />
      {Array.from({ length: caps }).map((_, i) => (
        <path
          key={i}
          d={`M${x + 6 + i * 46} 326 v-26 q0 -10 10 -14 h14 q10 4 10 14 v26 z`}
          fill="#E2CFAD"
          stroke="#BFA47D"
          strokeWidth="1.2"
        />
      ))}
      <rect x={x} y={600} width={w} height={14} fill="#D9C4A0" opacity="0.9" />
    </g>
  );
}

function Pillar({ x, lit }: { x: number; lit: boolean }) {
  const w = 120;
  return (
    <g>
      <rect x={x} y={150} width={w} height={540} fill="url(#brick)" stroke="#8E4630" strokeWidth="1.5" />
      {/* capital */}
      <rect x={x - 10} y={150} width={w + 20} height={22} fill="#D9C4A0" stroke="#BFA47D" />
      {/* niches */}
      {[214, 420].map((y) => (
        <g key={y}>
          <path d={`M${x + 28} ${y + 92} V${y + 26} q32 -34 64 0 V${y + 92} Z`} fill="#E3D0AE" stroke="#BFA47D" strokeWidth="2" />
          <path d={`M${x + 36} ${y + 88} V${y + 30} q24 -24 48 0 V${y + 88} Z`} fill="#5E3425" />
          <rect x={x + 24} y={y + 90} width={72} height={8} fill="#D9C4A0" stroke="#BFA47D" />
          {lit ? <NicheDiya cx={x + 60} cy={y + 86} /> : <circle cx={x + 60} cy={y + 66} r="16" fill="#FFCF7A" opacity="0.12" />}
        </g>
      ))}
      {/* plinth */}
      <rect x={x - 12} y={610} width={w + 24} height={80} fill="url(#sandstone)" stroke="#BFA47D" strokeWidth="1.5" />
      <path d={`M${x + 20} 650 q40 -24 80 0`} fill="none" stroke="#A98B62" strokeWidth="2" opacity="0.7" />
    </g>
  );
}

function NicheDiya({ cx, cy }: { cx: number; cy: number }) {
  return (
    <g>
      <circle cx={cx} cy={cy - 18} r="22" fill="#FFC861" opacity="0.28" />
      <g className="origin-bottom animate-flicker" style={{ transformBox: "fill-box" }}>
        <path d={`M${cx} ${cy - 26} c5 7 6 11 0 16 c-6 -5 -5 -9 0 -16z`} fill="#FBBF24" />
        <path d={`M${cx} ${cy - 21} c2 3 2 6 0 8 c-2 -2 -2 -5 0 -8z`} fill="#FFF7D6" />
      </g>
      <path d={`M${cx - 14} ${cy - 9} h28 c-2 7 -7 10 -14 10 c-7 0 -12 -3 -14 -10z`} fill="#B45309" />
    </g>
  );
}

/* ---------- Festival decor: torans, bells, flags, rangoli ---------- */

const PALETTE: Record<FestivalTheme, { a: string; b: string; flag: string }> = {
  saffron: { a: "#F59E0B", b: "#EA580C", flag: "#F97316" },
  diya: { a: "#F59E0B", b: "#EA580C", flag: "#F97316" },
  spring: { a: "#F472B6", b: "#FBBF24", flag: "#F472B6" },
  peacock: { a: "#FBBF24", b: "#0E7490", flag: "#0E7490" },
  tricolour: { a: "#FF9933", b: "#138808", flag: "#FF9933" },
};

function Festive({ theme }: { theme: FestivalTheme }) {
  const p = PALETTE[theme];
  const isTricolour = theme === "tricolour";
  return (
    <g>
      {/* toran under the beam */}
      <g className="origin-top animate-sway" style={{ transformBox: "fill-box" }}>
        <Garland x1={300} x2={900} y={172} sag={34} swags={4} a={p.a} b={isTricolour ? "#FFFFFF" : p.b} c={isTricolour ? "#138808" : undefined} />
      </g>
      {/* vertical strands down the pillars */}
      {[312, 408, 792, 888].map((x) => (
        <Strand key={x} x={x} y1={176} y2={430} a={p.a} b={isTricolour ? "#138808" : p.b} />
      ))}
      {/* bells (temple style) for saffron/diya themes */}
      {theme === "saffron" || theme === "diya"
        ? [500, 600, 700].map((x, i) => (
            <g key={x} className="origin-top animate-sway" style={{ transformBox: "fill-box", animationDelay: `${i * 0.3}s` }}>
              <line x1={x} y1={172} x2={x} y2={200 + (i === 1 ? 0 : 6)} stroke="#8A6A2E" strokeWidth="1.5" />
              <path d={`M${x - 9} ${214 + (i === 1 ? 0 : 6)} q0 -16 9 -16 q9 0 9 16 z`} fill="#C99A3A" stroke="#8A6A2E" />
              <circle cx={x} cy={216 + (i === 1 ? 0 : 6)} r="2.4" fill="#8A6A2E" />
            </g>
          ))
        : null}
      {/* flags on the beam ends */}
      {[288, 912].map((x, i) =>
        isTricolour ? (
          <g key={x}>
            <line x1={x} y1={86} x2={x} y2={20} stroke="#6B4F2F" strokeWidth="2.5" />
            <rect x={i ? x - 46 : x} y={22} width="46" height="10" fill="#FF9933" />
            <rect x={i ? x - 46 : x} y={32} width="46" height="10" fill="#FFFFFF" stroke="#E5E7EB" strokeWidth="0.5" />
            <rect x={i ? x - 46 : x} y={42} width="46" height="10" fill="#138808" />
            <circle cx={i ? x - 23 : x + 23} cy={37} r="3.5" fill="none" stroke="#000080" strokeWidth="1" />
          </g>
        ) : (
          <g key={x}>
            <line x1={x} y1={86} x2={x} y2={14} stroke="#6B4F2F" strokeWidth="2.5" />
            <path
              className="origin-left animate-sway"
              style={{ transformBox: "fill-box" }}
              d={i ? `M${x} 16 l-44 14 l44 16 z` : `M${x} 16 l44 14 l-44 16 z`}
              fill={p.flag}
            />
          </g>
        ),
      )}
      {/* rangoli with diya in front of each pillar */}
      {[360, 840].map((cx) => (
        <g key={cx}>
          <ellipse cx={cx} cy={724} rx="70" ry="16" fill={p.a} opacity="0.9" />
          <ellipse cx={cx} cy={724} rx="52" ry="11" fill={isTricolour ? "#FFFFFF" : "#FDE68A"} />
          <ellipse cx={cx} cy={724} rx="34" ry="7" fill={p.b} opacity="0.9" />
          <ellipse cx={cx} cy={724} rx="16" ry="3.5" fill="#FFF7ED" />
          {!isTricolour ? <NicheDiya cx={cx} cy={724} /> : null}
        </g>
      ))}
    </g>
  );
}

function Garland({ x1, x2, y, sag, swags, a, b, c }: { x1: number; x2: number; y: number; sag: number; swags: number; a: string; b: string; c?: string }) {
  const w = (x2 - x1) / swags;
  const out: React.ReactNode[] = [];
  for (let s = 0; s < swags; s++) {
    for (let j = 0; j <= 14; j++) {
      const t = j / 14;
      const cx = x1 + s * w + t * w;
      const cy = y + Math.sin(Math.PI * t) * sag;
      const fill = c ? [a, b, c][j % 3] : j % 2 ? a : b;
      out.push(<circle key={`${s}-${j}`} cx={cx} cy={cy} r={6.2} fill={fill} stroke="#00000014" />);
    }
    // mango leaves at each swag bottom
    const mx = x1 + s * w + w / 2;
    out.push(<path key={`l${s}`} d={`M${mx - 6} ${y + sag + 6} q6 18 12 0 q-6 6 -12 0z`} fill="#3F8F3A" />);
  }
  return <g>{out}</g>;
}

function Strand({ x, y1, y2, a, b }: { x: number; y1: number; y2: number; a: string; b: string }) {
  const n = Math.floor((y2 - y1) / 13);
  return (
    <g>
      {Array.from({ length: n }).map((_, i) => (
        <circle key={i} cx={x} cy={y1 + i * 13} r={5.6} fill={i % 2 ? a : b} />
      ))}
      <path d={`M${x - 5} ${y2 + 2} q5 14 10 0 q-5 5 -10 0z`} fill="#3F8F3A" />
    </g>
  );
}

/* ---------- Iron doors ---------- */

function Door({ side, angle, dur }: { side: "left" | "right"; angle: number; dur: string }) {
  const left = side === "left";
  return (
    <div
      className="absolute inset-y-0 w-1/2"
      style={{
        [left ? "left" : "right"]: 0,
        transformOrigin: left ? "left center" : "right center",
        transform: `rotateY(${left ? -angle : angle}deg)`,
        transition: `transform ${dur} ${EASE}`,
        willChange: "transform",
        backfaceVisibility: "hidden",
      }}
    >
      <svg viewBox="0 0 180 476" preserveAspectRatio="none" className="h-full w-full" aria-hidden>
        <g transform={left ? undefined : "translate(180 0) scale(-1 1)"}>
          {/* curved top rail rising to the centre */}
          <path d="M4 60 Q90 52 176 14" fill="none" stroke="#2B2F36" strokeWidth="6" />
          {/* vertical bars with spear tips following the curve */}
          {Array.from({ length: 9 }).map((_, i) => {
            const x = 14 + i * 19.5;
            const top = 60 - ((x - 4) / 172) * 46 - 8;
            return (
              <g key={i}>
                <line x1={x} y1={top} x2={x} y2={470} stroke="#2B2F36" strokeWidth="4" />
                <path d={`M${x - 4} ${top + 2} L${x} ${top - 10} L${x + 4} ${top + 2} Z`} fill="#2B2F36" />
              </g>
            );
          })}
          {/* frame */}
          <rect x="2" y="56" width="176" height="416" fill="none" stroke="#2B2F36" strokeWidth="6" />
          <line x1="2" y1="150" x2="178" y2="150" stroke="#2B2F36" strokeWidth="5" />
          <line x1="2" y1="330" x2="178" y2="330" stroke="#2B2F36" strokeWidth="5" />
          {/* scrollwork between rails */}
          {[40, 100, 150].map((cx) => (
            <path key={cx} d={`M${cx - 18} 330 q18 -40 36 0`} fill="none" stroke="#2B2F36" strokeWidth="3" />
          ))}
          {/* half medallion at the meeting edge */}
          <path d="M178 196 a44 44 0 0 0 0 88" fill="#F3E6CF" stroke="#2B2F36" strokeWidth="5" />
          <path d="M178 214 a26 26 0 0 0 0 52" fill="none" stroke="#B98523" strokeWidth="3" />
          {/* lower solid panel */}
          <rect x="2" y="400" width="176" height="72" fill="#2B2F36" opacity="0.9" />
          <rect x="16" y="414" width="148" height="44" fill="none" stroke="#B98523" strokeWidth="2" opacity="0.7" />
        </g>
      </svg>
    </div>
  );
}
