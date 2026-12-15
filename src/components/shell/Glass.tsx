import * as React from "react";
import { ArrowRight, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export type Tone = "blue" | "amber" | "green" | "violet" | "red";

const TONE: Record<Tone, { ring: string; glow: string; text: string; icon: string }> = {
  blue: { ring: "border-sky-400/40", glow: "from-sky-500/25", text: "text-sky-300", icon: "bg-sky-500/15 text-sky-300 ring-sky-400/30" },
  amber: { ring: "border-amber-300/50", glow: "from-amber-400/25", text: "text-amber-300", icon: "bg-amber-400/15 text-amber-300 ring-amber-300/30" },
  green: { ring: "border-emerald-400/45", glow: "from-emerald-500/25", text: "text-emerald-300", icon: "bg-emerald-500/15 text-emerald-300 ring-emerald-400/30" },
  violet: { ring: "border-violet-400/45", glow: "from-violet-500/25", text: "text-violet-300", icon: "bg-violet-500/15 text-violet-300 ring-violet-400/30" },
  red: { ring: "border-red-400/50", glow: "from-red-500/25", text: "text-red-300", icon: "bg-red-500/15 text-red-300 ring-red-400/30" },
};

/** Large KPI tile in the dark glass style. */
export function GlassKpi({
  title,
  value,
  sub,
  icon: Icon,
  tone = "blue",
  valueTone,
  progress,
  href,
}: {
  title: string;
  value: React.ReactNode;
  sub?: React.ReactNode;
  icon: LucideIcon;
  tone?: Tone;
  valueTone?: Tone;
  progress?: number;
  href?: string;
}) {
  const t = TONE[tone];
  const v = valueTone ? TONE[valueTone].text : "text-white";
  const long = typeof value === "string" && value.length > 11;
  const body = (
    <div
      className={cn(
        "group relative h-full overflow-hidden rounded-2xl border bg-[#0F172A]/55 p-4 shadow-xl backdrop-blur-xl transition-transform hover:-translate-y-0.5",
        t.ring,
      )}
    >
      <div className={cn("pointer-events-none absolute inset-0 bg-gradient-to-br to-transparent opacity-70", t.glow)} />
      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-[13px] font-medium text-slate-200">
            {title} <ArrowRight className="size-3.5 opacity-60 transition-transform group-hover:translate-x-0.5" />
          </p>
          <p className={cn("mt-1.5 font-bold leading-tight tracking-tight", long ? "text-[19px]" : "truncate text-[26px]", v)}>{value}</p>
        </div>
        <span className={cn("flex size-11 shrink-0 items-center justify-center rounded-xl ring-1", t.icon)}>
          <Icon className="size-5" />
        </span>
      </div>
      {typeof progress === "number" ? (
        <div className="relative mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
          <div className="h-full origin-left rounded-full bg-gradient-to-r from-sky-400 to-emerald-400" style={{ transform: `scaleX(${Math.min(1, progress)})` }} />
        </div>
      ) : null}
      {sub ? <p className="relative mt-1.5 truncate text-[11.5px] text-slate-400">{sub}</p> : null}
    </div>
  );
  return href ? (
    <a href={href} className="block h-full">
      {body}
    </a>
  ) : (
    body
  );
}

/** Glass section panel with a title row. */
export function Panel({
  id,
  title,
  icon: Icon,
  action,
  children,
  className,
  bodyClassName,
}: {
  id?: string;
  title: React.ReactNode;
  icon?: LucideIcon;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section
      id={id}
      className={cn("scroll-mt-28 rounded-2xl border border-white/10 bg-[#0F172A]/55 shadow-xl backdrop-blur-xl", className)}
    >
      <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
        <h2 className="flex items-center gap-2 text-[15px] font-semibold text-white">
          {Icon ? <Icon className="size-4 text-sky-300" /> : null}
          {title}
        </h2>
        {action ? <div className="flex shrink-0 items-center gap-2">{action}</div> : null}
      </div>
      <div className={cn("p-4", bodyClassName)}>{children}</div>
    </section>
  );
}

export function GlassButton({
  children,
  tone = "neutral",
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { tone?: "neutral" | "gold" | "red" | "green" | "blue" }) {
  const tones = {
    neutral: "border-white/15 bg-white/5 text-slate-100 hover:bg-white/10",
    gold: "border-amber-300/50 bg-gradient-to-b from-amber-300 to-amber-500 text-amber-950 hover:brightness-105",
    red: "border-red-400/50 bg-red-500/20 text-red-100 hover:bg-red-500/30",
    green: "border-emerald-400/40 bg-emerald-500/15 text-emerald-100 hover:bg-emerald-500/25",
    blue: "border-sky-400/40 bg-sky-500/20 text-sky-100 hover:bg-sky-500/30",
  } as const;
  return (
    <button
      type="button"
      className={cn(
        "inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 py-1.5 text-[12.5px] font-medium transition-colors disabled:opacity-50 [&_svg]:size-4",
        tones[tone],
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}

/** SVG ring used in KPI tiles and overviews. */
export function Ring({ value, size = 44, stroke = 5, color = "#38BDF8" }: { value: number; size?: number; stroke?: number; color?: string }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden>
      <circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(255,255,255,0.12)" strokeWidth={stroke} fill="none" />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        stroke={color}
        strokeWidth={stroke}
        fill="none"
        strokeLinecap="round"
        strokeDasharray={`${c * Math.min(1, value)} ${c}`}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
      />
    </svg>
  );
}

export function KpiRow({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">{children}</div>;
}
