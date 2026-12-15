"use client";

import * as React from "react";

/**
 * Photographic campus gate.
 *
 * The background is one photo (public/gate/campus-gate.jpg, 16:9, laid out in
 * 1344 × 756 design pixels) of the brick-and-sandstone arch with the iron
 * gates standing open. Overlays are placed in those design pixels with `at`.
 *
 * Framing (see `.vf-stage` in globals.css):
 *  - Landscape: the stage covers the screen like `object-fit: cover`.
 *  - Portrait (phones): the stage is sized so the whole arch (both pillars)
 *    fits the width and sits under the clock. A blurred, enlarged copy of the
 *    same photo fills the rest of the screen, so there are no dark bars.
 */
export const IMG = { w: 1344, h: 756 };
/** Inner edges of the two brick pillars, and the gate's sill. */
export const OPENING = { left: 405, right: 937, top: 262, bottom: 684 };
/** Outer edges of the arch pillars: the part that must stay visible on phones. */
export const ARCH = { left: 196, right: 1148 };
export const at = {
  x: (px: number) => `${(px / IMG.w) * 100}%`,
  y: (px: number) => `${(px / IMG.h) * 100}%`,
};

const SRC = "/gate/campus-gate.jpg";

export function PhotoGate({
  entering,
  instant,
  schoolName,
}: {
  /** Login succeeded: walk through the arch. */
  entering: boolean;
  instant: boolean;
  schoolName: string;
}) {
  const t = (css: string) => (instant ? "none" : css);
  return (
    <>
      {/* Phones: soft fill around the framed arch (hidden in landscape) */}
      <div className="vf-fill absolute inset-0 overflow-hidden" aria-hidden>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={SRC} alt="" draggable={false} className="h-full w-full scale-125 select-none object-cover blur-2xl brightness-90" />
      </div>

      {/* Phones: foreground paving below the framed arch */}
      <div className="vf-ground" style={{ transform: entering ? "scale(1.45)" : "scale(1)", transformOrigin: "50% 0%", opacity: entering ? 0 : 1, transition: t("transform 1150ms cubic-bezier(0.55, 0, 0.2, 1), opacity 600ms ease") }} aria-hidden />

      <div
        className="vf-stage absolute"
        style={{ ["--arch-ratio" as string]: IMG.w / (ARCH.right - ARCH.left), ["--arch-left" as string]: ARCH.left / IMG.w }}
      >
        <div
          className="absolute inset-0"
          style={{
            containerType: "size",
            transform: entering ? "scale(1.45)" : "scale(1)",
            transformOrigin: "50% 62%",
            transition: t("transform 1150ms cubic-bezier(0.55, 0, 0.2, 1)"),
            willChange: "transform",
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={SRC}
            alt="School entrance arch with the iron gates open"
            draggable={false}
            className="absolute inset-0 h-full w-full select-none"
            decoding="async"
            fetchPriority="high"
          />

          {/* Phones: soften the top edge into the clock band */}
          <div className="vf-fill pointer-events-none absolute inset-x-0 top-0 h-[6%] bg-gradient-to-b from-[#B9A58A]/70 to-transparent" aria-hidden />

          {/* School name engraved on the arch lintel */}
          <div
            className="absolute flex items-center justify-center text-center"
            style={{ left: at.x(402), width: at.x(538), top: at.y(24), height: at.y(48) }}
          >
            <p
              className="w-full truncate font-bold uppercase"
              style={{
                fontFamily: '"Trajan Pro", "Cinzel", Georgia, "Times New Roman", serif',
                fontSize: "min(3.5cqh, 1.62cqw, 3.3vw)",
                letterSpacing: "0.04em",
                lineHeight: 1,
                color: "transparent",
                backgroundImage: "linear-gradient(180deg, #F7DE93 0%, #D9A845 48%, #9C6A1E 100%)",
                WebkitBackgroundClip: "text",
                backgroundClip: "text",
                filter:
                  "drop-shadow(0 1px 0 rgba(255,244,214,0.6)) drop-shadow(0 -1px 0 rgba(70,40,10,0.6)) drop-shadow(0 2px 2px rgba(60,35,10,0.35))",
              }}
            >
              {schoolName}
            </p>
          </div>

          {/* Light through the arch as we walk in */}
          <div
            className="pointer-events-none absolute"
            style={{
              left: at.x(300),
              width: at.x(744),
              top: at.y(150),
              height: at.y(640),
              background:
                "radial-gradient(ellipse 50% 50% at 50% 48%, rgba(255,251,240,1) 0%, rgba(255,240,206,0.95) 45%, rgba(255,228,176,0) 74%)",
              opacity: entering ? 1 : 0,
              transform: entering ? "scale(1.15)" : "scale(0.8)",
              transition: t("opacity 320ms ease, transform 1000ms ease"),
            }}
          />
        </div>
      </div>

      {/* Warm fade over the whole screen at the end of the walk-in */}
      <div
        className="pointer-events-none absolute inset-0 bg-[#FFF6E4]"
        style={{ opacity: entering ? 0.9 : 0, transition: t("opacity 500ms ease 600ms") }}
        aria-hidden
      />
    </>
  );
}
