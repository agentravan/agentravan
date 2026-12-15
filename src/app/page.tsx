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

type Stage = "idle" | "leaving" | "connecting";
const LEAVE_MS = 1050;
const CONNECT_MS = 1300;

function reducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Campus gate sign-in. The gates are already open and the login form is
 * shown at once. A valid login walks the camera through the arch, then
 * hands over to the workspace.
 */
export default function CampusGatePage() {
  const router = useRouter();
  const { state } = useSchool();
  const [stage, setStage] = React.useState<Stage>("idle");
  const [regOpen, setRegOpen] = React.useState(false);
  const [home, setHome] = React.useState<string | null>(null);
  const timers = React.useRef<number[]>([]);

  const clear = () => {
    timers.current.forEach(window.clearTimeout);
    timers.current = [];
  };
  React.useEffect(() => clear, []);
  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms));

  const go = (href: string) => {
    clear();
    router.replace(href);
  };

  const onSuccess = (href: string) => {
    setHome(href);
    router.prefetch(href);
    if (state.skipIntro || reducedMotion()) return go(href);
    setStage("leaving");
    later(() => setStage("connecting"), LEAVE_MS);
    later(() => go(href), LEAVE_MS + CONNECT_MS);
  };

  const entering = stage !== "idle";

  return (
    <main className="relative min-h-[100svh] w-full overflow-x-hidden bg-[#C9B79A] landscape:h-[100svh] landscape:overflow-hidden">
      <PhotoGate entering={entering} instant={false} schoolName={SCHOOL.name} />

      {/* Live status, top right */}
      <div className="absolute right-3 top-3 z-20 sm:right-4 sm:top-4" style={{ opacity: entering ? 0 : 1, transition: "opacity 300ms ease" }}>
        <LiveClock />
      </div>

      {/* Frosted-glass login card over the gateway */}
      <div
        className="vf-card z-10"
        style={{
          opacity: entering ? 0 : 1,
          transform: entering ? "scale(0.92)" : "scale(1)",
          transition: "opacity 300ms ease, transform 340ms ease",
          pointerEvents: entering ? "none" : "auto",
        }}
        aria-hidden={entering}
      >
        <div className="animate-fade-in">
          <LoginCard onSuccess={onSuccess} onRequestAccess={() => setRegOpen(true)} />
        </div>
      </div>

      {entering && home ? (
        <button
          onClick={() => go(home)}
          className="fixed bottom-4 left-4 z-[70] inline-flex items-center gap-1.5 rounded-full border border-white/40 bg-black/45 px-3 py-1.5 text-[12px] text-white shadow-pop backdrop-blur hover:bg-black/60"
        >
          <FastForward className="size-3.5" /> Skip animation
        </button>
      ) : null}

      <ConnectingOverlay visible={stage === "connecting"} roleTitle={SCHOOL.name} durationMs={CONNECT_MS} />
      <RegistrationDrawer open={regOpen} onOpenChange={setRegOpen} />
    </main>
  );
}
