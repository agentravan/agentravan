"use client";

import * as React from "react";
import { BookOpenText, ChevronDown, Sparkles, X } from "lucide-react";
import type { GateContext } from "@/data/calendarEngine";
import { cn } from "@/lib/utils";

const glass =
  "border border-white/35 bg-[rgba(48,40,26,0.5)] text-white shadow-[0_12px_30px_-12px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.25)] backdrop-blur-md";

function parseDate(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d, 12);
}
export function hindiDate(iso: string) {
  return parseDate(iso).toLocaleDateString("hi-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
}

/** Greeting under the arch: festival greeting on a festival day, else the time-of-day greeting, plus today's date. */
export function GreetingPlaque({ ctx, className }: { ctx: GateContext; className?: string }) {
  const f = ctx.festival;
  return (
    <div className={cn("rounded-xl px-4 py-2 text-center animate-fade-in", glass, className)} aria-live="polite">
      {f ? (
        <>
          <p className="flex items-center justify-center gap-1 text-[12.5px] font-semibold text-[#F6C453]">
            <Sparkles className="size-3.5" /> {f.hindi ?? f.name}
          </p>
          <p className="text-[19px] font-bold uppercase leading-tight tracking-wide text-[#FBD27A]">{f.greeting}</p>
          <p className="mt-0.5 text-[12px] leading-snug text-white/90">{f.message}</p>
        </>
      ) : (
        <>
          <p className="text-[12.5px] font-semibold text-[#F6C453]">🙏 {ctx.greeting.hi}</p>
          <p className="text-[19px] font-bold leading-tight tracking-tight text-[#FBD27A]">{ctx.greeting.en}</p>
        </>
      )}
      <p className="mt-0.5 text-[12px] text-white/85">{hindiDate(ctx.date)}</p>
    </div>
  );
}

/** Compact greeting for the phone's top band. */
export function GreetingChip({ ctx }: { ctx: GateContext }) {
  const f = ctx.festival;
  return (
    <div className={cn("max-w-full rounded-xl px-2.5 py-1.5 animate-fade-in", glass)}>
      <p className="truncate text-[12px] font-bold leading-tight text-[#FBD27A]">{f ? f.greeting : `🙏 ${ctx.greeting.hi}`}</p>
      <p className="truncate text-[10.5px] leading-tight text-white/85">{hindiDate(ctx.date)}</p>
    </div>
  );
}

export function ThoughtCard({ ctx, onClose }: { ctx: GateContext; onClose?: () => void }) {
  const t = ctx.thought!;
  return (
    <figure className={cn("relative rounded-xl p-3.5", glass)}>
      {onClose ? (
        <button onClick={onClose} className="absolute right-2 top-2 rounded-full p-1 text-white/75 hover:bg-white/15 hover:text-white" aria-label="Close thought">
          <X className="size-3.5" />
        </button>
      ) : null}
      <figcaption className="mb-1.5 pr-5 text-[11px] font-medium leading-snug text-white/80">
        <BookOpenText className="mr-1 inline size-3.5 align-[-2px] text-[#FBD27A]" />
        आज का विचार · Thought of the Day — <i>{t.source}</i>, {t.ref}
      </figcaption>
      <blockquote>
        <p lang="sa" className="text-[15px] font-semibold leading-snug text-[#FBD27A]">
          {t.original}
        </p>
        <p className="mt-0.5 text-[12px] italic text-white/75">{t.transliteration}</p>
        <p className="mt-1.5 text-[13px] leading-snug text-white">{t.meaning}</p>
      </blockquote>
      <p className="mt-2 rounded-md bg-white/15 px-2 py-1.5 text-[12px] text-white">
        <b>Takeaway:</b> {t.takeaway}
      </p>
    </figure>
  );
}

/**
 * Thought of the Day dock, bottom left. Open by default on wide screens,
 * a small pill elsewhere that opens the card above it.
 */
export function ThoughtDock({ ctx, hidden }: { ctx: GateContext; hidden: boolean }) {
  const [open, setOpen] = React.useState(false);
  React.useEffect(() => {
    setOpen(window.matchMedia("(min-width: 1180px) and (orientation: landscape) and (min-height: 700px)").matches);
  }, []);
  if (!ctx.thought) return null;
  const t = ctx.thought;
  return (
    <div
      className="vf-thought fixed z-30 flex flex-col items-start gap-2"
      style={{ opacity: hidden ? 0 : 1, transition: "opacity 300ms ease", pointerEvents: hidden ? "none" : "auto" }}
    >
      {open ? (
        <div className="w-[min(310px,calc(100vw-24px))] animate-fade-in">
          <ThoughtCard ctx={ctx} onClose={() => setOpen(false)} />
        </div>
      ) : null}
      {!open ? (
        <button
          onClick={() => setOpen(true)}
          className={cn("flex max-w-[calc(100vw-24px)] items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-semibold hover:bg-[rgba(48,40,26,0.65)]", glass)}
        >
          <BookOpenText className="size-3.5 shrink-0 text-[#FBD27A]" />
          <span className="truncate">आज का विचार · {t.source.replace("Valmiki ", "")} {t.ref}</span>
          <ChevronDown className="size-3.5 shrink-0 rotate-180 text-white/70" />
        </button>
      ) : null}
    </div>
  );
}
