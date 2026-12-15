"use client";

import * as React from "react";
import type { FestivalTheme } from "@/data/calendarEngine";

/**
 * Photographic campus gate.
 *
 * The background is one photo (public/gate/campus-gate.jpg, 1344 × 756) with
 * the gates standing open. Over it we draw two closed wrought-iron doors as
 * HTML/SVG layers. Opening the gate swings those doors back in 3D and fades
 * them out, so they hand over to the open gates in the photo.
 *
 * Every overlay is placed in photo pixels through `IMG` + `at()`, inside a
 * stage that is scaled like `object-fit: cover`. On a phone the stage keeps
 * the arch in the middle and crops the side walls.
 */
export const IMG = { w: 1344, h: 756 };
/** Inner edges of the two brick pillars, and the gate's sill. */
export const OPENING = { left: 405, right: 937, top: 262, bottom: 684 };
export const at = {
  x: (px: number) => `${(px / IMG.w) * 100}%`,
  y: (px: number) => `${(px / IMG.h) * 100}%`,
};

const SWING_MS = 1250;

export function PhotoGate({
  open,
  entering,
  instant,
  theme,
  schoolName,
  motto,
  children,
}: {
  open: boolean;
  /** Login succeeded: walk through the arch. */
  entering: boolean;
  instant: boolean;
  theme: FestivalTheme | null;
  schoolName: string;
  motto?: string;
  children?: React.ReactNode;
}) {
  const doorW = (OPENING.right - OPENING.left) / 2;
  const swing = instant ? "none" : `transform ${SWING_MS}ms cubic-bezier(0.6, 0, 0.3, 1), opacity 420ms ease ${open ? SWING_MS - 420 : 0}ms`;

  return (
    <div
      className="absolute left-1/2 top-1/2"
      style={{
        width: `max(100%, calc(100svh * ${IMG.w / IMG.h}))`,
        aspectRatio: `${IMG.w} / ${IMG.h}`,
        transform: "translate(-50%, -50%)",
        containerType: "size",
      }}
    >
      {/* Everything that moves when we walk in */}
      <div
        className="absolute inset-0"
        style={{
          transform: entering ? "scale(1.32)" : "scale(1)",
          transformOrigin: "50% 58%",
          transition: instant ? "none" : "transform 1100ms cubic-bezier(0.55, 0, 0.2, 1)",
          willChange: "transform",
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/gate/campus-gate.jpg"
          alt=""
          aria-hidden
          draggable={false}
          className="absolute inset-0 h-full w-full select-none"
          decoding="async"
          fetchPriority="high"
        />

        {/* School name engraved on the arch band */}
        <div
          className="absolute flex flex-col items-center justify-center text-center"
          style={{ left: at.x(402), width: at.x(538), top: at.y(24), height: at.y(48) }}
        >
          <p
            className="w-full truncate font-bold uppercase"
            style={{
              fontFamily: '"Trajan Pro", "Cinzel", Georgia, "Times New Roman", serif',
              fontSize: "min(3.5cqh, 1.62cqw, 3.4vw)",
              letterSpacing: "0.04em",
              lineHeight: 1,
              color: "transparent",
              backgroundImage: "linear-gradient(180deg, #F7DE93 0%, #D9A845 48%, #9C6A1E 100%)",
              WebkitBackgroundClip: "text",
              backgroundClip: "text",
              filter: "drop-shadow(0 1px 0 rgba(255,244,214,0.55)) drop-shadow(0 -1px 0 rgba(70,40,10,0.55))",
            }}
          >
            {schoolName}
          </p>
        </div>
        {motto ? (
          <p
            className="absolute text-center font-semibold text-[#6E4E26]"
            style={{ left: at.x(402), width: at.x(538), top: at.y(76), fontSize: "max(9px, 1.5cqh)", opacity: 0.9 }}
          >
            {motto}
          </p>
        ) : null}

        {theme ? <Garland theme={theme} /> : null}

        {/* Closed doors */}
        <div
          className="absolute"
          style={{
            left: at.x(OPENING.left),
            top: at.y(OPENING.top),
            width: at.x(OPENING.right - OPENING.left),
            height: at.y(OPENING.bottom - OPENING.top),
            perspective: "1400px",
          }}
          aria-hidden
        >
          {(["left", "right"] as const).map((side) => (
            <div
              key={side}
              className="absolute inset-y-0 w-1/2"
              style={{
                [side]: 0,
                transformOrigin: `${side} center`,
                transform: open ? `rotateY(${side === "left" ? 80 : -80}deg)` : "rotateY(0deg)",
                opacity: open ? 0 : 1,
                transition: swing,
                willChange: "transform, opacity",
              }}
            >
              <IronDoor mirrored={side === "right"} width={doorW} height={OPENING.bottom - OPENING.top} />
            </div>
          ))}
        </div>

        {/* Light through the arch as we walk in */}
        <div
          className="pointer-events-none absolute"
          style={{
            left: at.x(300),
            width: at.x(744),
            top: at.y(150),
            height: at.y(640),
            background: "radial-gradient(ellipse 50% 50% at 50% 48%, rgba(255,251,240,1) 0%, rgba(255,240,206,0.95) 45%, rgba(255,228,176,0) 74%)",
            opacity: entering ? 1 : 0,
            transform: entering ? "scale(1.15)" : "scale(0.8)",
            transition: instant ? "none" : "opacity 320ms ease, transform 1000ms ease",
          }}
        />
      </div>

      {/* Interactive overlays (not zoomed, so text stays crisp) */}
      {children}
    </div>
  );
}

/**
 * One wrought-iron door. The upper part is bars over frosted glass, which
 * also hides the open gates in the photo behind the closed doors.
 */
function IronDoor({ mirrored, width, height }: { mirrored: boolean; width: number; height: number }) {
  const w = width;
  const h = height;
  // Top rail rises from the hinge (y=58) to the meeting edge (y=14).
  const topAt = (x: number) => 58 - (44 * x) / w - 10 * Math.sin((Math.PI * x) / w);
  const bars: number[] = [];
  for (let x = 14; x < w - 6; x += 17) bars.push(x);
  const railMid = h * 0.43;
  const railLow = h * 0.6;
  const id = mirrored ? "r" : "l";
  const curve = Array.from({ length: 21 }, (_, i) => {
    const x = (w * i) / 20;
    return `${x.toFixed(1)} ${topAt(x).toFixed(1)}`;
  }).join(" L ");

  return (
    <div className="relative h-full w-full" style={{ transform: mirrored ? "scaleX(-1)" : undefined }}>
      {/* Frosted backing behind the bars */}
      <div
        className="absolute inset-0"
        style={{
          clipPath: `polygon(0% ${(topAt(0) / h) * 100}%, 50% ${(topAt(w / 2) / h) * 100}%, 100% ${(topAt(w) / h) * 100}%, 100% 100%, 0% 100%)`,
          background: "linear-gradient(180deg, rgba(36,32,26,0.35), rgba(24,20,16,0.55))",
          backdropFilter: "blur(7px) saturate(0.9)",
          WebkitBackdropFilter: "blur(7px) saturate(0.9)",
        }}
      />
      <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
        <defs>
          <linearGradient id={`iron-${id}`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#0E0E10" />
            <stop offset="0.45" stopColor="#3A3A3F" />
            <stop offset="1" stopColor="#111113" />
          </linearGradient>
          <linearGradient id={`sheet-${id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#2A2A2E" />
            <stop offset="1" stopColor="#141416" />
          </linearGradient>
          <linearGradient id={`gilt-${id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#E7C46F" />
            <stop offset="1" stopColor="#9A6B21" />
          </linearGradient>
        </defs>

        {/* Bars with spear tips */}
        {bars.map((x) => {
          const top = topAt(x);
          return (
            <g key={x}>
              <rect x={x - 2.2} y={top} width="4.4" height={railLow - top} fill={`url(#iron-${id})`} />
              <path d={`M${x - 4} ${top + 2} L${x} ${top - 13} L${x + 4} ${top + 2} Z`} fill={`url(#gilt-${id})`} />
            </g>
          );
        })}

        {/* Top rail (curved), middle and low rails */}
        <path d={`M ${curve}`} fill="none" stroke="#16161A" strokeWidth="7" strokeLinejoin="round" />
        <path d={`M ${curve}`} fill="none" stroke="#4A4A50" strokeWidth="1.2" transform="translate(0 -2)" opacity="0.7" />
        <rect x="0" y={railMid - 4} width={w} height="8" fill="#16161A" />
        <rect x="0" y={railLow - 5} width={w} height="10" fill="#16161A" />

        {/* Scrolls between the rails */}
        {Array.from({ length: Math.floor(w / 44) }, (_, i) => {
          const cx = 24 + i * 44;
          const cy = (railMid + railLow) / 2;
          const r = Math.min(15, (railLow - railMid) / 2 - 6);
          return (
            <g key={i} fill="none" stroke="#1A1A1E" strokeWidth="3.2">
              <circle cx={cx} cy={cy} r={r} />
              <path d={`M${cx - r} ${cy} q${r} ${-r * 0.9} ${r * 2} 0`} stroke={`url(#gilt-${id})`} strokeWidth="1.6" />
            </g>
          );
        })}

        {/* Solid lower sheet with a raised panel */}
        <rect x="0" y={railLow + 5} width={w} height={h - railLow - 5} fill={`url(#sheet-${id})`} />
        <rect x="14" y={railLow + 18} width={w - 28} height={h - railLow - 36} rx="4" fill="none" stroke="#3B3B41" strokeWidth="2" />
        <rect x="22" y={railLow + 26} width={w - 44} height={h - railLow - 52} rx="3" fill="none" stroke={`url(#gilt-${id})`} strokeWidth="1.2" opacity="0.55" />
        <g transform={`translate(${w / 2} ${railLow + (h - railLow) / 2})`} opacity="0.85">
          <path d="M0 -26 C 16 -16 16 16 0 26 C -16 16 -16 -16 0 -26 Z" fill="none" stroke={`url(#gilt-${id})`} strokeWidth="1.6" />
          <path d="M-30 0 H30" stroke={`url(#gilt-${id})`} strokeWidth="1.2" />
          <circle r="4" fill={`url(#gilt-${id})`} />
        </g>

        {/* Outer frame and the meeting stile */}
        <rect x="0" y={topAt(0)} width="9" height={h - topAt(0)} fill="#121214" />
        <rect x={w - 9} y={topAt(w)} width="9" height={h - topAt(w)} fill="#121214" />
        <rect x={w - 5} y={topAt(w) + 10} width="2" height={h - topAt(w) - 20} fill="#4A4A50" opacity="0.6" />
        <rect x="0" y={h - 8} width={w} height="8" fill="#0F0F11" />
        {/* Hinges */}
        {[0.18, 0.5, 0.86].map((f) => (
          <rect key={f} x="0" y={h * f} width="16" height="12" rx="2" fill="#2B2B30" stroke="#0B0B0C" />
        ))}
        {/* Latch */}
        <rect x={w - 22} y={railLow - 30} width="13" height="26" rx="2" fill={`url(#gilt-${id})`} opacity="0.9" />
      </svg>
    </div>
  );
}

/** A marigold toran under the arch on festival days. */
function Garland({ theme }: { theme: FestivalTheme }) {
  const tricolour = theme === "tricolour";
  const x0 = 420;
  const x1 = 920;
  const n = 34;
  const flowers = Array.from({ length: n }, (_, i) => {
    const t = i / (n - 1);
    const x = x0 + (x1 - x0) * t;
    const y = 86 + 34 * Math.sin(Math.PI * t);
    const c = tricolour ? ["#FF9933", "#FFFFFF", "#138808"][i % 3] : i % 2 ? "#F59E0B" : "#EA580C";
    return { x, y, c };
  });
  const strands = [0.05, 0.17, 0.83, 0.95];
  return (
    <svg viewBox={`0 0 ${IMG.w} ${IMG.h}`} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden>
      <path
        d={`M${x0} 86 Q ${(x0 + x1) / 2} ${86 + 68} ${x1} 86`}
        fill="none"
        stroke="#3F6212"
        strokeWidth="2"
        opacity="0.8"
      />
      {flowers.map((f, i) => (
        <circle key={i} cx={f.x} cy={f.y} r="6.5" fill={f.c} stroke="rgba(120,53,15,0.35)" strokeWidth="1" />
      ))}
      {strands.map((t) => {
        const x = x0 + (x1 - x0) * t;
        const y = 86 + 34 * Math.sin(Math.PI * t);
        return (
          <g key={t} className="origin-top animate-sway" style={{ transformBox: "fill-box" }}>
            {Array.from({ length: 6 }, (_, k) => (
              <circle key={k} cx={x} cy={y + 10 + k * 11} r={k === 5 ? 4 : 5.5} fill={tricolour ? ["#FF9933", "#FFFFFF", "#138808"][k % 3] : k % 2 ? "#F59E0B" : "#EA580C"} />
            ))}
          </g>
        );
      })}
    </svg>
  );
}
