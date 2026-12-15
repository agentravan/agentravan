"use client";

import * as React from "react";
import { ArrowLeft, Check, Lock, LogIn, Smartphone, User, X } from "lucide-react";
import { Input, Label } from "@/components/ui/primitives";
import { BRAND } from "@/config/brand";
import { SCHOOL } from "@/data/mockSchoolData";
import { api } from "@/lib/api";
import { PASSWORD_RULES, passwordProblems } from "@/lib/security/passwordPolicy";
import { cn } from "@/lib/utils";

type Step = "credentials" | "otp" | "identify" | "set-password";
type Done = { next: "done"; home: string };

/**
 * Staff & parent sign-in. Every decision is made by the server:
 * password -> (weekly) OTP -> session. The browser never sees or stores an OTP.
 */
export function LoginCard({ onSuccess, onClose }: { onSuccess: (home: string) => void; onClose: () => void }) {
  const [step, setStep] = React.useState<Step>("credentials");
  const [identifier, setIdentifier] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [otp, setOtp] = React.useState("");
  const [newPw, setNewPw] = React.useState("");
  const [confirmPw, setConfirmPw] = React.useState("");
  const [masked, setMasked] = React.useState("");
  const [info, setInfo] = React.useState("");
  const [error, setError] = React.useState("");
  const [hint, setHint] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [cooldown, setCooldown] = React.useState(0);
  const [otpPurpose, setOtpPurpose] = React.useState<"login" | "activate">("login");

  React.useEffect(() => {
    if (cooldown <= 0) return;
    const t = window.setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => window.clearTimeout(t);
  }, [cooldown]);

  const go = (s: Step) => {
    setError("");
    setInfo("");
    setStep(s);
  };

  async function submitCredentials(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const r = await api<Done | { next: "otp"; masked: string; reverifyDays: number }>("/api/auth/login", {
      body: { identifier, password },
    });
    setBusy(false);
    setPassword("");
    if (!r.ok) {
      setError(r.data.error ?? "Could not sign in");
      setHint(Boolean((r.data as { activationHint?: boolean }).activationHint));
      return;
    }
    if (r.data.next === "done") return onSuccess(r.data.home);
    setMasked(r.data.masked);
    setInfo(`For your security we verify each device every ${r.data.reverifyDays} days.`);
    setOtpPurpose("login");
    setCooldown(45);
    setOtp("");
    setStep("otp");
  }

  async function submitIdentify(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const r = await api<{ next: "otp"; message: string }>("/api/auth/activate/start", { body: { identifier } });
    setBusy(false);
    if (!r.ok) return setError(r.data.error ?? "Please try again");
    setMasked("");
    setInfo(r.data.message);
    setOtpPurpose("activate");
    setCooldown(45);
    setOtp("");
    setStep("otp");
  }

  async function submitOtp(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const r = await api<Done | { next: "set-password" }>("/api/auth/otp/verify", { body: { code: otp } });
    setBusy(false);
    setOtp("");
    if (!r.ok) {
      setError(r.data.error ?? "Incorrect code");
      if ((r.data as { restart?: boolean }).restart) window.setTimeout(() => go(otpPurpose === "login" ? "credentials" : "identify"), 1500);
      return;
    }
    if (r.data.next === "done") return onSuccess(r.data.home);
    go("set-password");
  }

  async function resend() {
    setError("");
    const r = await api<{ ok: boolean; masked?: string }>("/api/auth/otp/resend", { body: {} });
    if (!r.ok) return setError(r.data.error ?? "Could not resend");
    if (r.data.masked) setMasked(r.data.masked);
    setInfo("A new code has been sent.");
    setCooldown(45);
  }

  const pwProblems = passwordProblems(newPw, { loginId: identifier });
  async function submitPassword(e: React.FormEvent) {
    e.preventDefault();
    if (newPw !== confirmPw) return setError("Passwords do not match.");
    setBusy(true);
    setError("");
    const r = await api<Done>("/api/auth/activate/complete", { body: { password: newPw } });
    setBusy(false);
    if (!r.ok) return setError(r.data.problems?.join(" ") ?? r.data.error ?? "Could not save password");
    setNewPw("");
    setConfirmPw("");
    onSuccess(r.data.home);
  }

  return (
    <div className="relative w-full rounded-2xl border border-white/40 bg-[rgba(64,58,42,0.38)] px-5 pb-4 pt-4 text-white shadow-[0_24px_60px_-18px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.35)] backdrop-blur-xl backdrop-saturate-150">
      <button onClick={onClose} className="absolute right-2.5 top-2.5 rounded-full p-1 text-white/80 hover:bg-white/15 hover:text-white" aria-label="Close gate">
        <X className="size-4" />
      </button>
      <div className="mb-3.5 flex flex-col items-center text-center">
        <SchoolCrest className="h-[58px] w-[58px] drop-shadow-[0_2px_4px_rgba(0,0,0,0.35)]" />
        <p className="mt-2 text-[15px] font-bold uppercase leading-tight tracking-wide [text-shadow:0_1px_2px_rgba(0,0,0,0.45)]">{SCHOOL.name}</p>
        <p className="mt-1.5 text-[14px] font-bold uppercase tracking-wide [text-shadow:0_1px_2px_rgba(0,0,0,0.45)]">Student, Parent &amp; Staff Login</p>
        <p className="mt-0.5 flex items-center gap-1 text-[12px] text-white/90">
          <Lock className="size-3" /> Login to Enter Campus
        </p>
      </div>

      {step === "credentials" ? (
        <form onSubmit={submitCredentials} className="space-y-2.5" autoComplete="on">
          <Field icon={<User className="size-3.5" />}>
            <Input
              aria-label="User ID or mobile number"
              placeholder="User ID / Admission No. / Mobile"
              autoComplete="username"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              className="h-10 border-white/45 bg-white/20 text-white placeholder:text-white/80 focus:border-amber-300 focus:ring-amber-300/30 pl-8"
              required
            />
          </Field>
          <Field icon={<Lock className="size-3.5" />}>
            <Input
              aria-label="Password"
              type="password"
              placeholder="Password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="h-10 border-white/45 bg-white/20 text-white placeholder:text-white/80 focus:border-amber-300 focus:ring-amber-300/30 pl-8"
              required
            />
          </Field>
          <GoldButton busy={busy}>
            <LogIn className="size-4" /> Login & Enter School
          </GoldButton>
          {error ? <Msg tone="error">{error}</Msg> : null}
          {hint ? (
            <Msg tone="info">
              First time here, or approved recently?{" "}
              <button type="button" className="font-semibold underline" onClick={() => go("identify")}>
                Activate your account
              </button>
            </Msg>
          ) : null}
          <div className="flex items-center justify-center gap-2.5 pt-1 text-[12px] text-white/90">
            <button type="button" className="hover:underline" onClick={() => go("identify")}>
              Forgot Password?
            </button>
            <span className="text-white/50">|</span>
            <a className="hover:underline" href={`mailto:${BRAND.supportEmail}`}>
              Contact Support
            </a>
          </div>
          <p className="text-center text-[11px] text-white/75">
            First time here?{" "}
            <button type="button" className="font-semibold text-[#FFD889] hover:underline" onClick={() => go("identify")}>
              Activate your account
            </button>
          </p>
        </form>
      ) : null}

      {step === "identify" ? (
        <form onSubmit={submitIdentify} className="space-y-2.5">
          <p className="text-[13px] text-white/90">
            Enter your login ID or registered mobile. We will send a one-time code to the mobile on record.
          </p>
          <Field icon={<Smartphone className="size-3.5" />}>
            <Input
              aria-label="Login ID or registered mobile"
              placeholder="PAR-SVN-0412 or 98260 12345"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              className="h-10 border-white/45 bg-white/20 text-white placeholder:text-white/80 focus:border-amber-300 focus:ring-amber-300/30 pl-8"
              required
            />
          </Field>
          <GoldButton busy={busy}>Send verification code</GoldButton>
          {error ? <Msg tone="error">{error}</Msg> : null}
          <Back onClick={() => go("credentials")} />
        </form>
      ) : null}

      {step === "otp" ? (
        <form onSubmit={submitOtp} className="space-y-2.5">
          <p className="text-[13px] text-white/90">
            {masked ? (
              <>
                Enter the 6-digit code sent to <span className="font-mono">{masked}</span>.
              </>
            ) : (
              "Enter the 6-digit code sent to your registered mobile."
            )}
          </p>
          <Input
            aria-label="One-time code"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            placeholder="••••••"
            value={otp}
            onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
            className="h-11 border-white/45 bg-white/20 text-white placeholder:text-white/80 focus:border-amber-300 focus:ring-amber-300/30 text-center font-mono text-lg tracking-[0.5em] num"
            autoFocus
          />
          <GoldButton busy={busy} disabled={otp.length !== 6}>
            Verify & continue
          </GoldButton>
          {info ? <Msg tone="info">{info}</Msg> : null}
          {error ? <Msg tone="error">{error}</Msg> : null}
          <div className="flex items-center justify-between text-[12px] text-white/90">
            <Back onClick={() => go(otpPurpose === "login" ? "credentials" : "identify")} />
            <button type="button" disabled={cooldown > 0} onClick={resend} className="disabled:opacity-50">
              {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend code"}
            </button>
          </div>
        </form>
      ) : null}

      {step === "set-password" ? (
        <form onSubmit={submitPassword} className="space-y-2.5">
          <p className="text-[13px] text-white/90">Mobile verified. Set a strong password for your account.</p>
          <div>
            <Label htmlFor="np" className="text-white/90">New password</Label>
            <Input
              id="np"
              type="password"
              autoComplete="new-password"
              value={newPw}
              onChange={(e) => setNewPw(e.target.value)}
              className="h-10 border-white/45 bg-white/20 text-white placeholder:text-white/80 focus:border-amber-300 focus:ring-amber-300/30"
            />
          </div>
          <div>
            <Label htmlFor="cp" className="text-white/90">Confirm password</Label>
            <Input
              id="cp"
              type="password"
              autoComplete="new-password"
              value={confirmPw}
              onChange={(e) => setConfirmPw(e.target.value)}
              className="h-10 border-white/45 bg-white/20 text-white placeholder:text-white/80 focus:border-amber-300 focus:ring-amber-300/30"
            />
          </div>
          <ul className="space-y-0.5 text-[11px]">
            {PASSWORD_RULES.map((r, i) => {
              const ok =
                newPw.length > 0 &&
                [
                  newPw.length >= 12,
                  /[a-z]/.test(newPw) && /[A-Z]/.test(newPw),
                  /\d/.test(newPw) && /[^A-Za-z0-9]/.test(newPw),
                  pwProblems.length === 0,
                ][i];
              return (
                <li key={r} className={cn("flex items-center gap-1", ok ? "text-emerald-300" : "text-white/70")}>
                  <Check className={cn("size-3", ok ? "opacity-100" : "opacity-30")} /> {r}
                </li>
              );
            })}
          </ul>
          <GoldButton busy={busy} disabled={pwProblems.length > 0 || newPw !== confirmPw}>
            Save & enter school
          </GoldButton>
          {error ? <Msg tone="error">{error}</Msg> : null}
        </form>
      ) : null}
    </div>
  );
}

function Field({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="relative">
      <span className="pointer-events-none absolute left-2.5 top-1/2 z-10 -translate-y-1/2 text-white/90">{icon}</span>
      {children}
    </div>
  );
}

function GoldButton({ children, busy, disabled }: { children: React.ReactNode; busy?: boolean; disabled?: boolean }) {
  return (
    <button
      type="submit"
      disabled={busy || disabled}
      className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-b from-[#FFC85C] to-[#EC8E14] text-[13px] font-bold uppercase tracking-wide text-[#3B2408] shadow-[0_8px_20px_-6px_rgba(236,142,20,0.75)] ring-1 ring-inset ring-[#FFE1A0]/70 transition-transform hover:brightness-105 active:scale-[0.99] disabled:opacity-60"
    >
      {busy ? "Please wait…" : children}
    </button>
  );
}

function Msg({ tone, children }: { tone: "error" | "info"; children: React.ReactNode }) {
  return (
    <p
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "rounded-md px-2.5 py-1.5 text-[12px] leading-snug",
        tone === "error" ? "bg-[#7F1D1D]/75 text-white" : "bg-black/35 text-white",
      )}
    >
      {children}
    </p>
  );
}

function Back({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="inline-flex items-center gap-1 text-[12px] text-white/90 hover:underline">
      <ArrowLeft className="size-3" /> Back
    </button>
  );
}

/** Original school crest: shield, open book and lamp, with a laurel. */
function SchoolCrest({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <defs>
        <linearGradient id="crest-face" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.95" />
          <stop offset="1" stopColor="#E9E2D2" stopOpacity="0.9" />
        </linearGradient>
      </defs>
      <path d="M32 5 L52 11 V30 C52 43 43 52 32 57 C21 52 12 43 12 30 V11 Z" fill="url(#crest-face)" stroke="#FFFFFF" strokeWidth="1.5" />
      <path d="M32 9.5 L48 14.4 V30 C48 40.6 41 48 32 52.4 C23 48 16 40.6 16 30 V14.4 Z" fill="none" stroke="#5B4A2E" strokeWidth="1" opacity="0.6" />
      <path d="M32 15 c-2 3 -2 5 0 7 c2 -2 2 -4 0 -7 z" fill="#D97706" />
      <rect x="30.6" y="21.5" width="2.8" height="5" rx="1" fill="#5B4A2E" />
      <path d="M19 34 C24 31 28 31 32 34 C36 31 40 31 45 34 V43 C40 40 36 40 32 43 C28 40 24 40 19 43 Z" fill="#FFFFFF" stroke="#5B4A2E" strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M32 34 V43" stroke="#5B4A2E" strokeWidth="1.2" />
      <path d="M22 36.5 C25 35 28 35 30 36.5 M34 36.5 C36 35 39 35 42 36.5" stroke="#5B4A2E" strokeWidth="0.8" fill="none" />
      <path d="M6 30 C6 44 16 56 30 61 M58 30 C58 44 48 56 34 61" fill="none" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" />
      {[0, 1, 2, 3, 4].map((i) => (
        <g key={i} fill="#FFFFFF">
          <ellipse cx={7.5 + i * 1.6} cy={34 + i * 5.2} rx="1.6" ry="3.2" transform={`rotate(${-35 + i * 9} ${7.5 + i * 1.6} ${34 + i * 5.2})`} />
          <ellipse cx={56.5 - i * 1.6} cy={34 + i * 5.2} rx="1.6" ry="3.2" transform={`rotate(${35 - i * 9} ${56.5 - i * 1.6} ${34 + i * 5.2})`} />
        </g>
      ))}
    </svg>
  );
}
