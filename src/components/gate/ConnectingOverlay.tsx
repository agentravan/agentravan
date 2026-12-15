"use client";

import * as React from "react";
import { Check } from "lucide-react";
import { LogoMark } from "@/components/shared/Logo";
import { BRAND } from "@/config/brand";

const STEPS = ["Secure session established", "Fee ledger & attendance synced", "Workspace ready"];

/** Full-screen hand-off from the gate to the live workspace. transform/opacity only. */
export function ConnectingOverlay({ visible, roleTitle, durationMs }: { visible: boolean; roleTitle: string; durationMs: number }) {
  const [step, setStep] = React.useState(0);

  React.useEffect(() => {
    if (!visible) {
      setStep(0);
      return;
    }
    const per = durationMs / (STEPS.length + 0.5);
    const timers = STEPS.map((_, i) => window.setTimeout(() => setStep(i + 1), per * (i + 1)));
    return () => timers.forEach(window.clearTimeout);
  }, [visible, durationMs]);

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-[#0B1220]"
      style={{
        opacity: visible ? 1 : 0,
        transition: "opacity 320ms ease",
        pointerEvents: visible ? "auto" : "none",
      }}
      aria-hidden={!visible}
      role="status"
    >
      {/* faint grid that drifts forward */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            "linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)",
          backgroundSize: "48px 48px",
          transform: visible ? "scale(1.08)" : "scale(1)",
          transition: `transform ${durationMs + 400}ms linear`,
        }}
      />
      <div
        className="relative w-[320px] text-white"
        style={{
          opacity: visible ? 1 : 0,
          transform: visible ? "translateY(0)" : "translateY(10px)",
          transition: "opacity 300ms ease 120ms, transform 400ms cubic-bezier(0.2,0.8,0.2,1) 120ms",
        }}
      >
        <div className="flex items-center gap-2">
          <LogoMark className="size-7" />
          <span className="text-[15px] font-semibold tracking-tight">{BRAND.name}</span>
          <span className="ml-auto font-mono text-[10px] text-slate-400">v2026.12</span>
        </div>
        <p className="mt-6 text-[13px] font-medium text-[#FBD27A]">Welcome to campus! आपका स्वागत है</p>
        <p className="mt-1 text-[18px] font-semibold tracking-tight">Connecting to Next-Gen School OS…</p>
        <p className="mt-1 text-xs text-slate-400">Entering {roleTitle}</p>

        <div className="relative mt-5 h-1 overflow-hidden rounded-full bg-white/10">
          {visible ? (
            <div
              className="absolute inset-0 origin-left rounded-full bg-gradient-to-r from-[#3B82F6] to-[#34D399]"
              style={{ animation: `progress ${durationMs}ms cubic-bezier(0.4,0,0.2,1) forwards` }}
            />
          ) : null}
          {visible ? <div className="absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/40 to-transparent animate-sweep" /> : null}
        </div>

        <ul className="mt-5 space-y-2 font-mono text-[12px]">
          {STEPS.map((s, i) => (
            <li
              key={s}
              className="flex items-center gap-2"
              style={{
                opacity: step > i ? 1 : 0.25,
                transform: step > i ? "translateX(0)" : "translateX(-4px)",
                transition: "opacity 200ms ease, transform 200ms ease",
              }}
            >
              <span className={step > i ? "text-[#34D399]" : "text-slate-500"}>
                <Check className="size-3.5" />
              </span>
              <span className={step > i ? "text-slate-200" : "text-slate-500"}>{s}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
