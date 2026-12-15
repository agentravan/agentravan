"use client";

import { BookOpenText, Sparkles } from "lucide-react";
import type { FestivalTheme, GateContext } from "@/data/calendarEngine";
import { cn, formatDate } from "@/lib/utils";

const THEME_ACCENT: Record<FestivalTheme, { text: string; bg: string; ring: string; bar: string }> = {
  saffron: { text: "text-[#C2410C]", bg: "bg-[#FFF7ED]", ring: "ring-[#FED7AA]", bar: "from-[#F59E0B] to-[#EA580C]" },
  diya: { text: "text-[#B45309]", bg: "bg-[#FFFBEB]", ring: "ring-[#FDE68A]", bar: "from-[#FBBF24] to-[#B45309]" },
  tricolour: { text: "text-[#0F172A]", bg: "bg-white", ring: "ring-line", bar: "from-[#FF9933] via-[#FFFFFF] to-[#138808]" },
  spring: { text: "text-[#BE185D]", bg: "bg-[#FDF2F8]", ring: "ring-[#FBCFE8]", bar: "from-[#F472B6] to-[#FBBF24]" },
  peacock: { text: "text-[#0E7490]", bg: "bg-[#ECFEFF]", ring: "ring-[#A5F3FC]", bar: "from-[#0E7490] to-[#FBBF24]" },
};

export function GreetingPanel({ ctx, schoolName }: { ctx: GateContext | null; schoolName: string }) {
  // Reserve height before the client date is known: zero layout shift.
  if (!ctx) return <div className="h-[260px]" aria-hidden />;

  if (ctx.festival) {
    const f = ctx.festival;
    const a = THEME_ACCENT[f.theme];
    return (
      <section className={cn("relative overflow-hidden rounded-lg p-5 ring-1 animate-fade-in", a.bg, a.ring)} aria-live="polite">
        <div className={cn("absolute inset-x-0 top-0 h-1 bg-gradient-to-r", a.bar)} />
        <p className={cn("flex items-center gap-1.5 text-2xs font-semibold uppercase tracking-wider", a.text)}>
          <Sparkles className="size-3" /> {f.kind === "national" ? "National day" : f.kind === "jayanti" ? "Jayanti" : "Festival"} ·{" "}
          <span className="font-mono normal-case tracking-normal">{formatDate(ctx.date)}</span>
        </p>
        {f.hindi ? <p className={cn("mt-3 text-lg font-semibold", a.text)}>{f.hindi}</p> : null}
        <h1 className="mt-1 text-[30px] font-semibold leading-tight tracking-tight text-ink">{f.greeting}</h1>
        <p className="mt-2 text-[14px] leading-relaxed text-ink-soft">{f.message}</p>
        <p className="mt-4 text-xs text-ink-muted">With warm wishes from the {schoolName} family.</p>
      </section>
    );
  }

  return (
    <section className="animate-fade-in" aria-live="polite">
      <p className="text-2xs font-semibold uppercase tracking-wider text-ink-muted">
        Namaste · {ctx.greeting.hi} · <span className="font-mono normal-case tracking-normal">{formatDate(ctx.date)}</span>
      </p>
      <h1 className="mt-2 text-[34px] font-semibold leading-tight tracking-tight text-ink">{ctx.greeting.en}</h1>
      <p className="mt-1 text-[14px] text-ink-soft">Welcome to {schoolName}.</p>

      {ctx.thought ? (
        <figure className="mt-5 rounded-lg border border-line bg-white p-4 shadow-card">
          <figcaption className="mb-2 flex items-center gap-1.5 text-2xs font-medium text-ink-muted">
            <BookOpenText className="size-3.5 text-brand" />
            Thought for the day · {ctx.thought.source}, {ctx.thought.ref}
          </figcaption>
          <blockquote>
            <p lang="sa" className="text-[17px] font-medium leading-snug text-ink">
              {ctx.thought.original}
            </p>
            <p className="mt-1 text-[13px] italic text-ink-soft">{ctx.thought.transliteration}</p>
            <p className="mt-2 text-[14px] leading-relaxed text-ink">{ctx.thought.meaning}</p>
          </blockquote>
          <p className="mt-3 rounded-md bg-brand-50 px-3 py-2 text-[13px] text-brand-800">
            <span className="font-semibold">Today&apos;s takeaway: </span>
            {ctx.thought.takeaway}
          </p>
        </figure>
      ) : null}
    </section>
  );
}
