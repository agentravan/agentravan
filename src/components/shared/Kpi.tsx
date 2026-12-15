import { cn } from "@/lib/utils";

export function Kpi({
  label,
  value,
  sub,
  tone = "ink",
  className,
}: {
  label: string;
  value: React.ReactNode;
  sub?: React.ReactNode;
  tone?: "ink" | "paid" | "overdue" | "brand";
  className?: string;
}) {
  const color = { ink: "text-ink", paid: "text-paid", overdue: "text-overdue", brand: "text-brand" }[tone];
  return (
    <div className={cn("min-w-0 bg-white px-4 py-3.5", className)}>
      <p className="truncate text-xs text-ink-muted">{label}</p>
      <p className={cn("mt-1 truncate font-mono text-[22px] font-semibold leading-tight tracking-tight num", color)}>{value}</p>
      {sub ? <p className="mt-0.5 truncate text-2xs text-ink-muted">{sub}</p> : null}
    </div>
  );
}

export function KpiStrip({ children, cols = 5 }: { children: React.ReactNode; cols?: 4 | 5 }) {
  return (
    <div
      className={cn(
        "grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line shadow-card",
        cols === 5 ? "md:grid-cols-5" : "md:grid-cols-4",
      )}
    >
      {children}
    </div>
  );
}

export function PageHeader({ title, description, actions }: { title: string; description?: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-lg font-semibold tracking-tight">{title}</h1>
        {description ? <p className="mt-0.5 text-[13px] text-ink-muted">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}
