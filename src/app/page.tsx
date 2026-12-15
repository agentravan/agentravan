"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookOpenText, FastForward, Hand, LogIn, UserPlus } from "lucide-react";
import { OPENING, PhotoGate, at } from "@/components/gate/PhotoGate";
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
const OPEN_MS = 1250;
const LEAVE_MS = 900;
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
    <div className="min-h-screen bg-[#2A2116]">
      <section className="relative h-[100svh] min-h-[680px] w-full overflow-hidden">
        <PhotoGate open={isOpen} entering={wide} instant={instant} theme={theme} schoolName={SCHOOL.name}>
          {/* Greeting in the sky under the arch */}
          <div
            className="absolute -translate-x-1/2"
            style={{
              left: "50%",
              top: at.y(132),
              width: "min(24cqw, 86vw)",
              opacity: wide ? 0 : 1,
              transition: instant ? "none" : "opacity 300ms ease",
            }}
          >
            <GreetingPlaque ctx={ctx} />
          </div>

          {/* Closed: the whole gate is a button, with a guide and two actions */}
          <div
            className="absolute"
            style={{ left: at.x(OPENING.left), width: at.x(OPENING.right - OPENING.left), top: at.y(OPENING.top), bottom: at.y(756 - OPENING.bottom) }}
          >
            {!isOpen ? (
              <button
                onClick={openGate}
                aria-label="Open the gate to log in"
                className="absolute inset-0 cursor-pointer rounded-lg focus-visible:ring-4 focus-visible:ring-amber-300/60"
              />
            ) : null}
            <div
              className="pointer-events-none absolute inset-x-0 top-[12%] flex flex-col items-center"
              style={{ opacity: isOpen ? 0 : 1, transition: "opacity 200ms ease" }}
              aria-hidden
            >
              <span className="relative flex size-14 items-center justify-center">
                <span className="absolute inset-0 animate-ping rounded-full bg-amber-300/50" />
                <span className="relative flex size-12 items-center justify-center rounded-full bg-[#1E1810]/70 text-[#FBD27A] shadow-pop ring-2 ring-[#FBD27A]/70 backdrop-blur">
                  <Hand className="size-6 animate-bounce" />
                </span>
              </span>
              <span className="mt-2 rounded-full bg-[#1E1810]/70 px-3 py-1 text-[12px] font-semibold text-[#FDF3DF] shadow-pop backdrop-blur">
                Tap the gate to enter
              </span>
            </div>
            <div
              className="absolute inset-x-0 top-[44%] flex flex-col items-center gap-2.5"
              style={{
                opacity: isOpen ? 0 : 1,
                transform: isOpen ? "translateY(10px) scale(0.97)" : "translateY(0) scale(1)",
                transition: instant ? "none" : "opacity 240ms ease, transform 300ms ease",
                pointerEvents: isOpen ? "none" : "auto",
              }}
            >
              <button
                onClick={openGate}
                className="flex h-12 w-[min(260px,80%)] items-center justify-center gap-2 rounded-lg bg-gradient-to-b from-[#FBC65A] to-[#E8901A] text-[14px] font-bold uppercase tracking-wide text-[#3B2408] shadow-[0_10px_24px_-8px_rgba(120,70,10,0.8)] ring-1 ring-inset ring-[#FFE1A0]/60 hover:brightness-105"
              >
                <LogIn className="size-4" /> Login
              </button>
              <button
                onClick={() => setRegOpen(true)}
                className="flex h-11 w-[min(260px,80%)] items-center justify-center gap-2 rounded-lg border border-white/40 bg-white/20 text-[13px] font-semibold text-white shadow-[0_10px_24px_-10px_rgba(0,0,0,0.6)] backdrop-blur-md hover:bg-white/30"
              >
                <UserPlus className="size-4" /> New Registration
              </button>
              <p className="rounded bg-black/40 px-2 py-0.5 text-[11px] text-[#FDF3DF] backdrop-blur">New parents: request portal access</p>
            </div>
          </div>

          {/* Open: glass login card in the gateway */}
          <div
            className="absolute"
            style={{
              left: "50%",
              top: at.y(292),
              width: "min(340px, 92vw)",
              opacity: isOpen && !wide ? 1 : 0,
              transform: wide ? "translateX(-50%) scale(0.9)" : isOpen ? "translateX(-50%) translateY(0) scale(1)" : "translateX(-50%) translateY(16px) scale(0.95)",
              transition: instant
                ? "none"
                : wide
                  ? "opacity 260ms ease, transform 300ms ease"
                  : `opacity 420ms ease ${isOpen ? "700ms" : "0ms"}, transform 520ms cubic-bezier(0.2,0.8,0.2,1) ${isOpen ? "660ms" : "0ms"}`,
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
        </PhotoGate>

        {/* Top bar */}
        <div className="absolute inset-x-0 top-0 z-20 flex items-start justify-between p-3 sm:p-4">
          <Link href="/product" className="flex items-center gap-2 rounded-lg border border-white/30 bg-black/30 px-2.5 py-1.5 text-[13px] font-semibold text-white backdrop-blur-md hover:bg-black/40">
            <LogoMark className="size-5" /> <span className="hidden sm:inline">{BRAND.name}</span>
          </Link>
          <div className="hidden sm:block">
            <LiveClock date={ctx?.date ?? null} simulated={Boolean(state.calendarOverride)} label={ctx?.festival ? `Auspicious ${ctx.festival.name}` : "School Portal Active"} />
          </div>
        </div>

        {/* Thought of the day on the wall (wide screens) */}
        {ctx?.thought ? (
          <div
            className="absolute bottom-[9%] left-5 z-10 hidden w-[290px] 2xl:left-10 xl:block"
            style={{ opacity: wide ? 0 : 1, transition: "opacity 300ms ease" }}
          >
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
      <p className="py-4 text-center text-[11px] text-[#CDB590]">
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
            className="inline-flex items-center gap-1.5 rounded-full border border-white/40 bg-black/45 px-3 py-1.5 text-[12px] text-white shadow-pop backdrop-blur hover:bg-black/60"
          >
            <FastForward className="size-3.5" /> Skip animation
          </button>
        ) : (
          <label className="hidden items-center gap-1.5 rounded-full border border-white/30 bg-black/35 px-3 py-1.5 text-[11px] text-white/90 backdrop-blur sm:inline-flex">
            <input type="checkbox" className="size-3.5 accent-amber-500" checked={state.skipIntro} onChange={(e) => setSkipIntro(e.target.checked)} />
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
  if (!ctx) return <div className="h-[64px]" aria-hidden />;
  const f = ctx.festival;
  return (
    <div className="w-full rounded-xl border border-white/35 bg-[rgba(40,32,20,0.55)] px-3 py-2 text-center text-white shadow-[0_12px_30px_-12px_rgba(0,0,0,0.6)] backdrop-blur-md animate-fade-in" aria-live="polite">
      {f ? (
        <>
          {f.hindi ? <p className="text-[13px] font-semibold text-[#F6C453]">{f.hindi}</p> : null}
          <p className="text-[19px] font-bold uppercase leading-tight tracking-wide text-[#FBD27A] sm:text-[21px]">{f.greeting}</p>
          <p className="mt-0.5 text-[12px] leading-snug text-white/90">{f.message}</p>
        </>
      ) : (
        <>
          <p className="text-[13px] font-semibold text-[#F6C453]">नमस्ते · {ctx.greeting.hi}</p>
          <p className="text-[18px] font-bold leading-tight tracking-tight text-[#FBD27A] sm:text-[20px]">{ctx.greeting.en}</p>
          <p className="mt-0.5 text-[12px] text-white/90">Welcome to {SCHOOL.name}</p>
        </>
      )}
    </div>
  );
}

function ThoughtCard({ ctx }: { ctx: GateContext }) {
  const t = ctx.thought!;
  return (
    <figure className={cn("rounded-xl border border-white/35 bg-[rgba(40,32,20,0.55)] p-3.5 text-white shadow-[0_12px_30px_-12px_rgba(0,0,0,0.6)] backdrop-blur-md")}>
      <figcaption className="mb-1.5 text-[11px] font-medium leading-snug text-white/80">
        <BookOpenText className="mr-1 inline size-3.5 align-[-2px] text-[#FBD27A]" />
        Thought of the Day — <i>{t.source}</i>, {t.ref}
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
