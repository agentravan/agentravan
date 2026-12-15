"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { FastForward } from "lucide-react";
import { PhotoGate } from "@/components/gate/PhotoGate";
import { LoginCard } from "@/components/gate/LoginCard";
import { RegistrationDrawer } from "@/components/gate/RegistrationDrawer";
import { ConnectingOverlay } from "@/components/gate/ConnectingOverlay";
import { LiveClock } from "@/components/gate/LiveClock";
import { useSchool } from "@/context/SchoolContext";
import { SCHOOL } from "@/data/mockSchoolData";
import { GreetingChip, GreetingPlaque, ThoughtDock } from "@/components/gate/GateInfo";
import { useGateContext } from "@/components/gate/useGateContext";

type Stage = "closed" | "opening" | "idle" | "leaving" | "connecting";
const INTRO_DELAY_MS = 450;
const INTRO_MS = 1300;
const LEAVE_MS = 1050;
const CONNECT_MS = 1300;

function reducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Campus gate sign-in. On arrival the iron doors swing open by themselves
 * and the glass login card rises into the gateway (skippable; instant with
 * reduced motion). A valid login walks the camera through the arch, then
 * hands over to the workspace. Today's greeting, date and the Thought of
 * the Day (Gita / Valmiki Ramayan / Ramcharitmanas) come from calendarEngine.
 */
export default function CampusGatePage() {
  const router = useRouter();
  const { state, hydrated, setCalendarOverride } = useSchool();
  const { ctx } = useGateContext();
  const [stage, setStage] = React.useState<Stage>("closed");
  const [instant, setInstant] = React.useState(false);
  const [regOpen, setRegOpen] = React.useState(false);
  const [home, setHome] = React.useState<string | null>(null);
  const timers = React.useRef<number[]>([]);

  const clear = () => {
    timers.current.forEach(window.clearTimeout);
    timers.current = [];
  };
  React.useEffect(() => clear, []);
  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms));

  // The gate always shows the real date.
  React.useEffect(() => {
    if (hydrated && state.calendarOverride) setCalendarOverride(null);
  }, [hydrated, state.calendarOverride, setCalendarOverride]);

  // Intro: doors swing open on their own.
  const introStarted = React.useRef(false);
  React.useEffect(() => {
    if (!hydrated || introStarted.current) return;
    introStarted.current = true;
    if (state.skipIntro || reducedMotion()) {
      setInstant(true);
      setStage("idle");
      return;
    }
    later(() => setStage("opening"), INTRO_DELAY_MS);
    later(() => setStage((s) => (s === "opening" ? "idle" : s)), INTRO_DELAY_MS + INTRO_MS);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated]);

  const skipIntro = () => {
    clear();
    setInstant(true);
    setStage("idle");
  };

  const go = (href: string) => {
    clear();
    router.replace(href);
  };

  const onSuccess = (href: string) => {
    setHome(href);
    router.prefetch(href);
    if (state.skipIntro || reducedMotion()) return go(href);
    clear();
    setInstant(false);
    setStage("leaving");
    later(() => setStage("connecting"), LEAVE_MS);
    later(() => go(href), LEAVE_MS + CONNECT_MS);
  };

  const entering = stage === "leaving" || stage === "connecting";
  const open = stage !== "closed";
  const cardIn = stage === "idle" || (stage === "opening" && !instant);
  const intro = stage === "closed" || stage === "opening";

  return (
    <main className="relative h-[100svh] min-h-[560px] w-full overflow-hidden bg-[#C9B79A]">
      <PhotoGate open={open} entering={entering} instant={instant} schoolName={SCHOOL.name} />

      {/* Today's greeting and date under the arch (landscape) / in the top band (phones) */}
      {ctx ? (
        <>
          <div className="vf-plaque z-10" style={{ opacity: entering ? 0 : 1, transition: "opacity 300ms ease" }}>
            <GreetingPlaque ctx={ctx} />
          </div>
          <div className="vf-greet-chip z-20" style={{ opacity: entering ? 0 : 1, transition: "opacity 300ms ease" }}>
            <GreetingChip ctx={ctx} />
          </div>
          <ThoughtDock ctx={ctx} hidden={entering} />
        </>
      ) : null}

      {/* Live status, top right */}
      <div className="absolute right-3 top-3 z-20 sm:right-4 sm:top-4" style={{ opacity: entering ? 0 : 1, transition: "opacity 300ms ease" }}>
        <LiveClock />
      </div>

      {/* Frosted-glass login card over the gateway */}
      <div
        className="vf-card z-10"
        style={{
          opacity: !entering && cardIn ? 1 : 0,
          transform: entering ? "scale(0.92)" : cardIn ? "translateY(0) scale(1)" : "translateY(18px) scale(0.96)",
          transition: instant
            ? "none"
            : entering
              ? "opacity 300ms ease, transform 340ms ease"
              : "opacity 520ms ease 650ms, transform 640ms cubic-bezier(0.2,0.8,0.2,1) 600ms",
          pointerEvents: !entering && cardIn ? "auto" : "none",
        }}
        aria-hidden={entering}
      >
        <div>
          <LoginCard onSuccess={onSuccess} onRequestAccess={() => setRegOpen(true)} />
        </div>
      </div>

      {intro || (entering && home) ? (
        <button
          onClick={() => (intro ? skipIntro() : home && go(home))}
          className="vf-skip fixed z-[70] inline-flex items-center gap-1.5 rounded-full border border-white/40 bg-black/45 px-3 py-1.5 text-[12px] text-white shadow-pop backdrop-blur hover:bg-black/60"
        >
          <FastForward className="size-3.5" /> Skip animation
        </button>
      ) : null}

      <ConnectingOverlay visible={stage === "connecting"} roleTitle={SCHOOL.name} durationMs={CONNECT_MS} />
      <RegistrationDrawer open={regOpen} onOpenChange={setRegOpen} />
    </main>
  );
}
