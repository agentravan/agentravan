"use client";

import * as React from "react";
import { Bot, Mic, MicOff, Phone, PhoneOff, User, Volume2, VolumeX } from "lucide-react";
import { SPEECH_LANG, detectIntent, liveReply, replies, type CallFlow, type CallLang, type CallPurpose, type Reply } from "@/lib/callScripts";

/* Minimal typing for the browser's Web Speech recognition (Chrome/Edge expose it as webkitSpeechRecognition). */
interface SpeechRec {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  abort: () => void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
}
type SpeechRecCtor = new () => SpeechRec;
function getRecognition(): SpeechRecCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: SpeechRecCtor; webkitSpeechRecognition?: SpeechRecCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}
const MAX_TURNS = 4;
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
  flow,
  purpose,
  lang,
  parentName,
  school,
}: {
  open: boolean;
  onClose: () => void;
  flow: CallFlow;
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
  const [listening, setListening] = React.useState(false);
  const [micNote, setMicNote] = React.useState("");
  const turnsRef = React.useRef(0);
  const [phase, setPhase] = React.useState<"confirm" | "main">("confirm");
  const phaseRef = React.useRef(phase);
  phaseRef.current = phase;
  const recRef = React.useRef<SpeechRec | null>(null);
  const stageRef = React.useRef(stage);
  stageRef.current = stage;
  const logRef = React.useRef<HTMLDivElement>(null);
  const canListen = getRecognition() !== null;
  const canSpeak = typeof window !== "undefined" && "speechSynthesis" in window;

  /** Speaks short pieces one after another with a small human pause between them. */
  const speak = React.useCallback(
    (text: string | string[], after?: () => void) => {
      const parts = (Array.isArray(text) ? text : [text]).filter(Boolean);
      if (!canSpeak || !sound || parts.length === 0) {
        after?.();
        return;
      }
      window.speechSynthesis.cancel();
      const voice = window.speechSynthesis.getVoices().find((v) => v.lang.replace("_", "-").startsWith(SPEECH_LANG[lang]));
      setSpeaking(true);
      const next = (i: number) => {
        if (i >= parts.length) {
          setSpeaking(false);
          after?.();
          return;
        }
        const u = new SpeechSynthesisUtterance(parts[i]);
        u.lang = SPEECH_LANG[lang];
        if (voice) u.voice = voice;
        u.rate = 1;
        u.pitch = 1.05;
        const go = () => window.setTimeout(() => next(i + 1), 280);
        u.onend = go;
        u.onerror = go;
        window.speechSynthesis.speak(u);
      };
      next(0);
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
    setMicNote("");
    setPhase("confirm");
    turnsRef.current = 0;
    return () => {
      recRef.current?.abort();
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
    setPhase("confirm");
    setLines([{ who: "ai", text: flow.greet }]);
    speak(flow.greet, () => listen());
  }

  /** After the greeting: confirm the right person, then give the reason in short pieces and ask one question. */
  function afterConfirm(text: string) {
    const intent = detectIntent(text);
    if (intent === "wrong") {
      setLines((l) => [...l, { who: "parent", text }, { who: "ai", text: flow.wrongReply }]);
      setOutcome("Wrong number • marked for correction");
      speak(flow.wrongReply, () => setStage("ended"));
      return;
    }
    if (intent === "busy") {
      respond(text);
      return;
    }
    setPhase("main");
    const said = [...flow.intro, flow.ask];
    setLines((l) => [...l, { who: "parent", text }, { who: "ai", text: said.join(" ") }]);
    speak(said, () => listen());
  }

  /** Listens once to the visitor's microphone, then answers what they said. */
  function listen() {
    const Rec = getRecognition();
    if (!Rec || stageRef.current !== "talking") return;
    recRef.current?.abort();
    const rec = new Rec();
    rec.lang = lang === "english" ? "en-IN" : "hi-IN";
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    let heard = false;
    rec.onresult = (e) => {
      const text = e.results[0]?.[0]?.transcript?.trim() ?? "";
      if (!text) return;
      heard = true;
      if (phaseRef.current === "confirm") afterConfirm(text);
      else respond(text);
    };
    rec.onerror = (e) => {
      setListening(false);
      if (e.error === "not-allowed" || e.error === "service-not-allowed")
        setMicNote("Microphone is blocked. Allow it in the browser bar, or tap a reply below.");
      else if (e.error === "no-speech") setMicNote("Didn't catch that. Tap the mic and speak again.");
    };
    rec.onend = () => {
      setListening(false);
      if (!heard && stageRef.current === "talking" && !micNote) setMicNote("Tap the mic and speak, or tap a reply below.");
    };
    recRef.current = rec;
    setMicNote("");
    setListening(true);
    try {
      rec.start();
    } catch {
      setListening(false);
    }
  }

  function respond(text: string) {
    turnsRef.current += 1;
    const r = liveReply(purpose, lang, detectIntent(text));
    const end = r.end || turnsRef.current >= MAX_TURNS;
    setLines((l) => [...l, { who: "parent", text }, { who: "ai", text: r.ai }]);
    setOutcome(r.outcome);
    speak(r.ai, () => (end ? setStage("ended") : listen()));
  }

  function reply(r: Reply) {
    if (stage !== "talking") return;
    if (phase === "confirm") {
      recRef.current?.abort();
      setListening(false);
      afterConfirm(r.parent);
      return;
    }
    recRef.current?.abort();
    setListening(false);
    setLines((l) => [...l, { who: "parent", text: r.parent }, { who: "ai", text: r.ai }]);
    setOutcome(r.outcome);
    speak(r.ai, () => setStage("ended"));
  }

  function end() {
    recRef.current?.abort();
    setListening(false);
    if (canSpeak) window.speechSynthesis.cancel();
    setSpeaking(false);
    onClose();
  }

  if (!open) return null;
  const mm = `${String(Math.floor(secs / 60)).padStart(2, "0")}:${String(secs % 60).padStart(2, "0")}`;

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/70 p-3" role="dialog" aria-modal="true" aria-label="AI call preview">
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
              {canListen ? (
                <div className="flex flex-col items-center gap-1 pb-1">
                  <button
                    type="button"
                    onClick={() => (listening ? recRef.current?.abort() : listen())}
                    disabled={speaking}
                    className={cn(
                      "flex size-14 items-center justify-center rounded-full text-white disabled:opacity-40",
                      listening ? "bg-red-600 motion-safe:animate-pulse" : "bg-sky-600",
                    )}
                    aria-label={listening ? "Stop listening" : "Speak to the AI"}
                  >
                    {listening ? <MicOff className="size-6" /> : <Mic className="size-6" />}
                  </button>
                  <p className="text-[11px] text-slate-300">
                    {speaking ? "AI is speaking…" : listening ? "Listening… speak now" : "Tap the mic and talk to the AI"}
                  </p>
                  {micNote ? <p className="text-center text-[11px] text-amber-200">{micNote}</p> : null}
                </div>
              ) : (
                <p className="text-[11px] text-amber-200">Voice reply needs Chrome or Edge. Tap a reply instead:</p>
              )}
              <p className="text-[11px] text-slate-400">Or tap a reply:</p>
              {(phase === "confirm"
                ? [
                    { kind: "yes", parent: flow.confirmReplies.yes, ai: "", outcome: "" } as Reply,
                    { kind: "human", parent: flow.confirmReplies.wrong, ai: "", outcome: "" } as Reply,
                  ]
                : replies(purpose, lang)
              ).map((r) => (
                <button
                  key={r.kind}
                  type="button"
                  disabled={(phase === "main" && lines.length > 3) || speaking}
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
