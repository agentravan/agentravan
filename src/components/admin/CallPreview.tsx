"use client";

import * as React from "react";
import { Bot, Phone, PhoneOff, User, Volume2, VolumeX } from "lucide-react";
import { SPEECH_LANG, replies, type CallLang, type CallPurpose, type Reply } from "@/lib/callScripts";
import { cn } from "@/lib/utils";

interface Line {
  who: "ai" | "parent";
  text: string;
}

/**
 * A free, in-browser preview of an AI fee call: no phone line, no account.
 * The browser's own speech voice reads the script; the visitor answers with
 * quick replies. Nothing leaves the browser.
 */
export function CallPreview({
  open,
  onClose,
  script,
  purpose,
  lang,
  parentName,
  school,
}: {
  open: boolean;
  onClose: () => void;
  script: string;
  purpose: CallPurpose;
  lang: CallLang;
  parentName: string;
  school: string;
}) {
  const [stage, setStage] = React.useState<"ringing" | "talking" | "ended">("ringing");
  const [lines, setLines] = React.useState<Line[]>([]);
  const [speaking, setSpeaking] = React.useState(false);
  const [sound, setSound] = React.useState(true);
  const [outcome, setOutcome] = React.useState("");
  const [secs, setSecs] = React.useState(0);
  const logRef = React.useRef<HTMLDivElement>(null);
  const canSpeak = typeof window !== "undefined" && "speechSynthesis" in window;

  const speak = React.useCallback(
    (text: string, after?: () => void) => {
      if (!canSpeak || !sound) {
        after?.();
        return;
      }
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = SPEECH_LANG[lang];
      const voice = window.speechSynthesis.getVoices().find((v) => v.lang.replace("_", "-").startsWith(u.lang));
      if (voice) u.voice = voice;
      u.rate = 0.95;
      u.onstart = () => setSpeaking(true);
      u.onend = () => {
        setSpeaking(false);
        after?.();
      };
      u.onerror = () => {
        setSpeaking(false);
        after?.();
      };
      window.speechSynthesis.speak(u);
    },
    [canSpeak, sound, lang],
  );

  // Reset every time the preview opens.
  React.useEffect(() => {
    if (!open) return;
    setStage("ringing");
    setLines([]);
    setOutcome("");
    setSecs(0);
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
    };
  }, [open]);

  React.useEffect(() => {
    if (stage !== "talking") return;
    const t = window.setInterval(() => setSecs((s) => s + 1), 1000);
    return () => window.clearInterval(t);
  }, [stage]);

  React.useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight });
  }, [lines]);

  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && end();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  function answer() {
    setStage("talking");
    setLines([{ who: "ai", text: script }]);
    speak(script);
  }

  function reply(r: Reply) {
    if (stage !== "talking") return;
    setLines((l) => [...l, { who: "parent", text: r.parent }, { who: "ai", text: r.ai }]);
    setOutcome(r.outcome);
    speak(r.ai, () => setStage("ended"));
  }

  function end() {
    if (canSpeak) window.speechSynthesis.cancel();
    setSpeaking(false);
    onClose();
  }

  if (!open) return null;
  const mm = `${String(Math.floor(secs / 60)).padStart(2, "0")}:${String(secs % 60).padStart(2, "0")}`;

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/70 p-3" role="dialog" aria-modal="true" aria-label="AI call preview">
      <div className="flex max-h-[92svh] w-full max-w-sm flex-col overflow-hidden rounded-[28px] border border-white/15 bg-[#0B1324] shadow-2xl">
        <div className="flex items-center justify-between px-5 pt-4 text-[11px] text-slate-400">
          <span>Browser preview • no real call</span>
          <button
            type="button"
            onClick={() => {
              if (sound && canSpeak) window.speechSynthesis.cancel();
              setSound((s) => !s);
            }}
            className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 hover:bg-white/10"
            aria-label={sound ? "Mute voice" : "Turn voice on"}
          >
            {sound ? <Volume2 className="size-4" /> : <VolumeX className="size-4" />}
          </button>
        </div>

        <div className="px-5 pb-3 pt-2 text-center">
          <div className={cn("mx-auto flex size-16 items-center justify-center rounded-full bg-sky-500/20", stage === "ringing" && "motion-safe:animate-pulse")}>
            <Bot className="size-8 text-sky-300" />
          </div>
          <p className="mt-2 text-[15px] font-semibold text-slate-100">{school}</p>
          <p className="text-[12px] text-slate-400">
            {stage === "ringing" ? `Calling ${parentName}…` : stage === "talking" ? `${speaking ? "AI speaking" : "On call"} • ${mm}` : `Call ended • ${mm}`}
          </p>
        </div>

        <div ref={logRef} className="min-h-0 flex-1 space-y-2 overflow-y-auto px-4 pb-3" aria-live="polite">
          {lines.map((l, i) => (
            <div key={i} className={cn("flex gap-2", l.who === "parent" && "flex-row-reverse")}>
              <span className={cn("mt-1 flex size-6 shrink-0 items-center justify-center rounded-full", l.who === "ai" ? "bg-sky-500/25" : "bg-emerald-500/25")}>
                {l.who === "ai" ? <Bot className="size-3.5 text-sky-200" /> : <User className="size-3.5 text-emerald-200" />}
              </span>
              <p className={cn("rounded-2xl px-3 py-2 text-[13px] leading-relaxed", l.who === "ai" ? "bg-white/10 text-slate-100" : "bg-emerald-500/20 text-emerald-50")}>{l.text}</p>
            </div>
          ))}
          {stage === "ended" && outcome ? (
            <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-3 py-2 text-[12px] text-emerald-100">
              <p className="font-semibold">Logged in VidyaFlow</p>
              <p>{outcome}</p>
            </div>
          ) : null}
        </div>

        <div className="border-t border-white/10 p-4">
          {stage === "ringing" ? (
            <div className="flex justify-center gap-10">
              <button type="button" onClick={end} className="flex size-14 items-center justify-center rounded-full bg-red-600 text-white" aria-label="Decline">
                <PhoneOff className="size-6" />
              </button>
              <button type="button" onClick={answer} className="flex size-14 items-center justify-center rounded-full bg-emerald-600 text-white" aria-label="Answer as the parent">
                <Phone className="size-6" />
              </button>
            </div>
          ) : stage === "talking" ? (
            <div className="space-y-2">
              <p className="text-[11px] text-slate-400">Reply as the parent:</p>
              {replies(purpose, lang).map((r) => (
                <button
                  key={r.kind}
                  type="button"
                  disabled={lines.length > 1}
                  onClick={() => reply(r)}
                  className="block w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-left text-[13px] text-slate-100 hover:bg-white/10 disabled:opacity-40"
                >
                  {r.parent}
                </button>
              ))}
              <button type="button" onClick={end} className="mx-auto mt-1 flex items-center gap-1 text-[12px] text-red-300 hover:underline">
                <PhoneOff className="size-3.5" /> End call
              </button>
            </div>
          ) : (
            <button type="button" onClick={end} className="w-full rounded-xl bg-white/10 py-2 text-[13px] text-slate-100 hover:bg-white/15">
              Close
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
