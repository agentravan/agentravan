"use client";

import * as React from "react";
import { ArrowLeft, Check, Lock, LogIn, Smartphone, User, X } from "lucide-react";
import { Input, Label } from "@/components/ui/primitives";
import { BRAND } from "@/config/brand";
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
    <div className="w-full rounded-xl border border-[#E7C88A] bg-[#FFF9EE]/95 p-5 shadow-[0_18px_50px_-12px_rgba(91,52,20,0.45)] backdrop-blur-md">
      <div className="mb-3 flex items-start justify-between">
        <div>
          <p className="text-[15px] font-bold uppercase tracking-wide text-[#4A3520]">Staff & Parent Login</p>
          <p className="mt-0.5 flex items-center gap-1 text-[12px] text-[#7A5F3E]">
            <Lock className="size-3" /> Login to enter campus
          </p>
        </div>
        <button onClick={onClose} className="rounded p-1 text-[#7A5F3E] hover:bg-[#F3E3C3]" aria-label="Close gate">
          <X className="size-4" />
        </button>
      </div>

      {step === "credentials" ? (
        <form onSubmit={submitCredentials} className="space-y-2.5" autoComplete="on">
          <Field icon={<User className="size-3.5" />}>
            <Input
              aria-label="User ID or mobile number"
              placeholder="User ID / Mobile no."
              autoComplete="username"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              className="border-[#E3CFA6] bg-white/80 pl-8"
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
              className="border-[#E3CFA6] bg-white/80 pl-8"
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
          <div className="flex items-center justify-center gap-2 pt-1 text-[12px] text-[#7A5F3E]">
            <button type="button" className="hover:underline" onClick={() => go("identify")}>
              First-time login / Forgot password?
            </button>
            <span className="text-[#D9BF8E]">|</span>
            <a className="hover:underline" href={`mailto:${BRAND.supportEmail}`}>
              Contact Support
            </a>
          </div>
        </form>
      ) : null}

      {step === "identify" ? (
        <form onSubmit={submitIdentify} className="space-y-2.5">
          <p className="text-[13px] text-[#5B4630]">
            Enter your login ID or registered mobile. We will send a one-time code to the mobile on record.
          </p>
          <Field icon={<Smartphone className="size-3.5" />}>
            <Input
              aria-label="Login ID or registered mobile"
              placeholder="PAR-SVN-0412 or 98260 12345"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              className="border-[#E3CFA6] bg-white/80 pl-8"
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
          <p className="text-[13px] text-[#5B4630]">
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
            className="h-11 border-[#E3CFA6] bg-white/80 text-center font-mono text-lg tracking-[0.5em] num"
            autoFocus
          />
          <GoldButton busy={busy} disabled={otp.length !== 6}>
            Verify & continue
          </GoldButton>
          {info ? <Msg tone="info">{info}</Msg> : null}
          {error ? <Msg tone="error">{error}</Msg> : null}
          <div className="flex items-center justify-between text-[12px] text-[#7A5F3E]">
            <Back onClick={() => go(otpPurpose === "login" ? "credentials" : "identify")} />
            <button type="button" disabled={cooldown > 0} onClick={resend} className="disabled:opacity-50">
              {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend code"}
            </button>
          </div>
        </form>
      ) : null}

      {step === "set-password" ? (
        <form onSubmit={submitPassword} className="space-y-2.5">
          <p className="text-[13px] text-[#5B4630]">Mobile verified. Set a strong password for your account.</p>
          <div>
            <Label htmlFor="np">New password</Label>
            <Input
              id="np"
              type="password"
              autoComplete="new-password"
              value={newPw}
              onChange={(e) => setNewPw(e.target.value)}
              className="border-[#E3CFA6] bg-white/80"
            />
          </div>
          <div>
            <Label htmlFor="cp">Confirm password</Label>
            <Input
              id="cp"
              type="password"
              autoComplete="new-password"
              value={confirmPw}
              onChange={(e) => setConfirmPw(e.target.value)}
              className="border-[#E3CFA6] bg-white/80"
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
                <li key={r} className={cn("flex items-center gap-1", ok ? "text-paid-700" : "text-[#8A7458]")}>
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
      <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[#8A7458]">{icon}</span>
      {children}
    </div>
  );
}

function GoldButton({ children, busy, disabled }: { children: React.ReactNode; busy?: boolean; disabled?: boolean }) {
  return (
    <button
      type="submit"
      disabled={busy || disabled}
      className="flex h-11 w-full items-center justify-center gap-2 rounded-md bg-gradient-to-b from-[#F6C453] to-[#E39B1B] text-[13px] font-bold uppercase tracking-wide text-[#3B2408] shadow-[0_6px_16px_-6px_rgba(180,110,10,0.7)] ring-1 ring-inset ring-[#C98512] transition-transform hover:brightness-105 active:scale-[0.99] disabled:opacity-60"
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
        tone === "error" ? "bg-overdue-50 text-overdue-700" : "bg-[#F6EBD5] text-[#5B4630]",
      )}
    >
      {children}
    </p>
  );
}

function Back({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="inline-flex items-center gap-1 text-[12px] text-[#7A5F3E] hover:underline">
      <ArrowLeft className="size-3" /> Back
    </button>
  );
}
