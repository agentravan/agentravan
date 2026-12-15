"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookOpenText, FastForward, Hand, LogIn, UserPlus } from "lucide-react";
import { BrickGate, GRID, pct } from "@/components/gate/BrickGate";
import { LoginCard } from "@/components/gate/LoginCard";
import { RegistrationDrawer } from "@/components/gate/RegistrationDrawer";
import { FestivalSimulator } from "@/components/gate/FestivalSimulator";
import { ConnectingOverlay } from "@/components/gate/ConnectingOverlay";
import { LiveClock } from "@/components/gate/LiveClock";
import { useGateContext, type HourMode } from "@/components/gate/useGateContext";
import { LogoMark } from "@/components/shared/Logo";
import { useSchool } from "@/context/SchoolContext";
import { BRAND } from "@/config/brand";
import type { GateContext } from "@/data/calendarEngine";
import { SCHOOL } from "@/data/mockSchoolData";
import { cn } from "@/lib/utils";

type Stage = "closed" | "open" | "leaving" | "connecting";
const OPEN_MS = 1150;
const LEAVE_MS = 560;
const CONNECT_MS = 1500;

/** Date override + simulator are demo/dev tools only. */
const SHOW_SIMULATOR = process.env.NEXT_PUBLIC_DEMO_MODE === "true" || process.env.NODE_ENV !== "production";

function reducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export default function CampusGatePage() {
  const router = useRouter();
  const { state, hydrated, setSkipIntro, setCalendarOverride } = useSchool();
  const [hourMode, setHourMode] = React.useState<HourMode>("auto");
  const { ctx, deviceDate } = useGateContext(hourMode);
  const [stage, setStage] = React.useState<Stage>("closed");
  const [instant, setInstant] = React.useState(false);
  const [animating, setAnimating] = React.useState(false);
  const [regOpen, setRegOpen] = React.useState(false);
  const [home, setHome] = React.useState<string | null>(null);
  const timers = React.useRef<number[]>([]);

  const clear = () => {
    timers.current.forEach(window.clearTimeout);
    timers.current = [];
  };
  React.useEffect(() => clear, []);
  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms));

  // Outside demo mode the gate always uses the real date.
  React.useEffect(() => {
    if (hydrated && !SHOW_SIMULATOR && state.calendarOverride) setCalendarOverride(null);
  }, [hydrated, state.calendarOverride, setCalendarOverride]);

  // Returning from an expired session, or a repeat user who skips the intro: open straight away.
  React.useEffect(() => {
    if (!hydrated) return;
    const signin = new URLSearchParams(window.location.search).get("signin") === "1";
    if (state.skipIntro || reducedMotion() || signin) {
      setInstant(true);
      setStage((s) => (s === "closed" ? "open" : s));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated]);

  const openGate = () => {
    setStage("open");
    if (!instant) {
      setAnimating(true);
      later(() => setAnimating(false), OPEN_MS + 500);
    }
  };

  const go = (href: string) => {
    clear();
    router.replace(href);
  };

  const onSuccess = (href: string) => {
    setHome(href);
    router.prefetch(href);
    if (state.skipIntro || reducedMotion()) return go(href);
    setInstant(false);
    setAnimating(true);
    setStage("leaving");
    later(() => setStage("connecting"), LEAVE_MS);
    later(() => go(href), LEAVE_MS + CONNECT_MS);
  };

  const skip = () => {
    if ((stage === "leaving" || stage === "connecting") && home) return go(home);
    clear();
    setInstant(true);
    setAnimating(false);
  };

  const theme = ctx?.festival?.theme ?? null;
  const isOpen = stage !== "closed";
  const wide = stage === "leaving" || stage === "connecting";

  return (
    <div className="min-h-screen bg-[#EFE2CB]">
      <section className="relative h-[660px] w-full overflow-hidden sm:h-[clamp(620px,90vh,800px)]">
        <BrickGate open={isOpen} wide={wide} theme={theme} instant={instant} schoolName={SCHOOL.name} motto="विद्या ददाति विनयम्">
          {/* Centre column: greeting plaque + actions / login card */}
          <div
            className="absolute flex -translate-x-1/2 flex-col items-center"
            style={{ left: "50%", top: pct.y(GRID.open.y - 10), width: "min(38.5%, 92vw)", bottom: pct.y(12) }}
          >
            <GreetingPlaque ctx={ctx} />
            <div className="relative mt-3 flex w-full flex-1 items-start justify-center">
              {/* Closed: tap anywhere on the gate to open it */}
              {!isOpen ? (
                <button
                  onClick={openGate}
                  aria-label="Open the gate to log in"
                  className="absolute inset-x-[6%] -top-2 bottom-0 cursor-pointer rounded-lg focus-visible:ring-4 focus-visible:ring-amber-300/60"
                />
              ) : null}
              {/* Guide: pulsing hint */}
              <div
                className="pointer-events-none absolute inset-x-0 top-[6%] flex flex-col items-center"
                style={{ opacity: isOpen ? 0 : 1, transition: "opacity 200ms ease" }}
                aria-hidden
              >
                <span className="relative flex size-14 items-center justify-center">
                  <span className="absolute inset-0 animate-ping rounded-full bg-amber-300/50" />
                  <span className="relative flex size-12 items-center justify-center rounded-full bg-[#2B1D10]/75 text-[#FBD27A] shadow-pop ring-2 ring-[#FBD27A]/70">
                    <Hand className="size-6 animate-bounce" />
                  </span>
                </span>
                <span className="mt-2 rounded-full bg-[#2B1D10]/75 px-3 py-1 text-[12px] font-semibold text-[#FDF3DF] shadow-pop backdrop-blur">
                  Tap the gate to enter
                </span>
              </div>
              {/* Closed: two actions on the gate */}
              <div
                className="absolute inset-x-0 top-[34%] flex flex-col items-center gap-2.5"
                style={{
                  opacity: isOpen ? 0 : 1,
                  transform: isOpen ? "translateY(10px) scale(0.97)" : "translateY(0) scale(1)",
                  transition: instant ? "none" : "opacity 240ms ease, transform 300ms ease",
                  pointerEvents: isOpen ? "none" : "auto",
                }}
              >
                <button
                  onClick={openGate}
                  className="flex h-12 w-[min(260px,80%)] items-center justify-center gap-2 rounded-md bg-gradient-to-b from-[#F6C453] to-[#E39B1B] text-[14px] font-bold uppercase tracking-wide text-[#3B2408] shadow-[0_10px_24px_-8px_rgba(120,70,10,0.8)] ring-1 ring-inset ring-[#C98512] hover:brightness-105"
                >
                  <LogIn className="size-4" /> Login
                </button>
                <button
                  onClick={() => setRegOpen(true)}
                  className="flex h-11 w-[min(260px,80%)] items-center justify-center gap-2 rounded-md bg-[#FFF8EA]/95 text-[13px] font-semibold text-[#4A3520] shadow-[0_10px_24px_-10px_rgba(60,30,10,0.6)] ring-1 ring-[#E3CFA6] hover:bg-white"
                >
                  <UserPlus className="size-4" /> New Registration
                </button>
                <p className="rounded bg-[#2B1D10]/60 px-2 py-0.5 text-[11px] text-[#FDF3DF] backdrop-blur">
                  New parents: request portal access
                </p>
              </div>

              {/* Open: login card */}
              <div
                className="w-full max-w-[350px]"
                style={{
                  opacity: isOpen && !wide ? 1 : 0,
                  transform: wide ? "scale(0.88)" : isOpen ? "translateY(0) scale(1)" : "translateY(14px) scale(0.96)",
                  transition: instant
                    ? "none"
                    : wide
                      ? "opacity 240ms ease, transform 280ms ease"
                      : `opacity 380ms ease ${isOpen ? "650ms" : "0ms"}, transform 460ms cubic-bezier(0.2,0.8,0.2,1) ${isOpen ? "620ms" : "0ms"}`,
                  pointerEvents: isOpen && !wide ? "auto" : "none",
                }}
                aria-hidden={!isOpen}
              >
                {isOpen ? (
                  <LoginCard
                    onSuccess={onSuccess}
                    onClose={() => {
                      setInstant(false);
                      setStage("closed");
                    }}
                  />
                ) : null}
              </div>
            </div>
          </div>
        </BrickGate>

        {/* Top bar */}
        <div className="absolute inset-x-0 top-0 z-20 flex items-start justify-between p-3 sm:p-4">
          <Link href="/product" className="flex items-center gap-2 rounded-md bg-[#2B1D10]/55 px-2.5 py-1.5 text-[13px] font-semibold text-[#FDF3DF] backdrop-blur hover:bg-[#2B1D10]/70">
            <LogoMark className="size-5" /> {BRAND.name}
          </Link>
          <div className="hidden sm:block">
            <LiveClock date={ctx?.date ?? null} simulated={Boolean(state.calendarOverride)} label={ctx?.festival ? `Auspicious ${ctx.festival.name}` : "Normal school day"} />
          </div>
        </div>

        {/* Thought of the day on the wall (wide screens) */}
        {ctx?.thought ? (
          <div className="absolute bottom-[12%] left-5 z-10 hidden w-[290px] 2xl:left-10 xl:block">
            <ThoughtCard ctx={ctx} />
          </div>
        ) : null}
      </section>

      {/* Below the scene on smaller screens */}
      {ctx?.thought ? (
        <div className="mx-auto max-w-md px-4 py-6 xl:hidden">
          <ThoughtCard ctx={ctx} />
        </div>
      ) : null}
      <p className="pb-6 text-center text-[11px] text-[#7A5F3E]">
        {SCHOOL.name} · CBSE Aff. No. {SCHOOL.affiliationNo} · {SCHOOL.city} ·{" "}
        <Link href="/product" className="underline">
          About {BRAND.name}
        </Link>
      </p>

      {SHOW_SIMULATOR ? (
        <FestivalSimulator activeDate={ctx?.date ?? null} deviceDate={deviceDate} hourMode={hourMode} onHourMode={setHourMode} />
      ) : null}

      <div className="fixed bottom-4 left-4 z-[70] flex items-center gap-2">
        {animating ? (
          <button
            onClick={skip}
            className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white/90 px-3 py-1.5 text-[12px] text-ink-soft shadow-pop backdrop-blur hover:text-ink"
          >
            <FastForward className="size-3.5" /> Skip animation
          </button>
        ) : (
          <label className="hidden items-center gap-1.5 rounded-full bg-white/70 px-3 py-1.5 text-[11px] text-ink-soft backdrop-blur sm:inline-flex">
            <input type="checkbox" className="size-3.5 accent-brand" checked={state.skipIntro} onChange={(e) => setSkipIntro(e.target.checked)} />
            Skip gate animation on this device
          </label>
        )}
      </div>

      <ConnectingOverlay visible={stage === "connecting"} roleTitle={SCHOOL.name} durationMs={CONNECT_MS} />
      <RegistrationDrawer open={regOpen} onOpenChange={setRegOpen} />
    </div>
  );
}

function GreetingPlaque({ ctx }: { ctx: GateContext | null }) {
  if (!ctx) return <div className="h-[74px]" aria-hidden />;
  const f = ctx.festival;
  return (
    <div className="w-full rounded-lg bg-[#2B1D10]/65 px-3 py-2.5 text-center text-[#FDF3DF] shadow-pop backdrop-blur-md animate-fade-in" aria-live="polite">
      {f ? (
        <>
          {f.hindi ? <p className="text-[13px] font-semibold text-[#F6C453]">{f.hindi}</p> : null}
          <p className="text-[19px] font-bold uppercase leading-tight tracking-wide text-[#FBD27A] sm:text-[21px]">{f.greeting}</p>
          <p className="mt-0.5 text-[12px] leading-snug text-[#F3E3C6]">{f.message}</p>
        </>
      ) : (
        <>
          <p className="text-[13px] font-semibold text-[#F6C453]">नमस्ते · {ctx.greeting.hi}</p>
          <p className="text-[20px] font-bold leading-tight tracking-tight text-[#FBD27A] sm:text-[22px]">{ctx.greeting.en}</p>
          <p className="mt-0.5 text-[12px] text-[#F3E3C6]">Welcome to {SCHOOL.name}</p>
        </>
      )}
    </div>
  );
}

function ThoughtCard({ ctx }: { ctx: GateContext }) {
  const t = ctx.thought!;
  return (
    <figure className={cn("rounded-lg border border-[#E7C88A] bg-[#FFF9EE]/95 p-3.5 shadow-pop backdrop-blur-md")}>
      <figcaption className="mb-1.5 text-[11px] font-medium leading-snug text-[#7A5F3E]">
        <BookOpenText className="mr-1 inline size-3.5 align-[-2px] text-[#B45309]" />
        Thought of the Day — <i>{t.source}</i>, {t.ref}
      </figcaption>
      <blockquote>
        <p lang="sa" className="text-[15px] font-semibold leading-snug text-[#3B2A18]">
          {t.original}
        </p>
        <p className="mt-0.5 text-[12px] italic text-[#6B5236]">{t.transliteration}</p>
        <p className="mt-1.5 text-[13px] leading-snug text-[#3B2A18]">{t.meaning}</p>
      </blockquote>
      <p className="mt-2 rounded bg-[#F6EBD5] px-2 py-1.5 text-[12px] text-[#4A3520]">
        <b>Takeaway:</b> {t.takeaway}
      </p>
    </figure>
  );
}
