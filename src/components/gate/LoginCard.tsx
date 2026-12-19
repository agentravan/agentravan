"use client";

import * as React from "react";
import { ArrowLeft, Check, Lock, Smartphone, User, Users, X } from "lucide-react";
import { Input, Label } from "@/components/ui/primitives";
import { BRAND } from "@/config/brand";
import { SCHOOL } from "@/data/mockSchoolData";
import { api } from "@/lib/api";
import { PASSWORD_RULES, passwordProblems } from "@/lib/security/passwordPolicy";
import { cn } from "@/lib/utils";

type Step = "credentials" | "otp" | "identify" | "set-password";

/**
 * Demo login IDs, shown only on a demo deployment (NEXT_PUBLIC_DEMO_MODE=true) so a
 * school can try each role. IDs only: the demo password is never in client code
 * (CLAUDE.md rule 1); TeamWork shares it with the school separately.
 */
const DEMO_LOGINS: { role: string; id: string }[] = [
  { role: "Principal / Trustee", id: "svn.principal" },
  { role: "School Admin / Accounts", id: "svn.accounts" },
  { role: "Teacher (Class 8-B)", id: "svn.teacher8b" },
  { role: "Bus Driver (Bus 4)", id: "svn.driver4" },
  { role: "Parent", id: "PAR-SVN-0412" },
  { role: "Front Office / Reception", id: "svn.frontdesk" },
  { role: "Librarian", id: "svn.library" },
  { role: "Student (Class 8-B)", id: "STU-SVN-0412" },
  { role: "Hostel Warden", id: "svn.warden" },
  { role: "HR & Payroll", id: "svn.hr" },
];
const SHOW_DEMO_LOGINS = process.env.NEXT_PUBLIC_DEMO_MODE === "true";
type Done = { next: "done"; home: string };

/**
 * Staff & parent sign-in. Every decision is made by the server:
 * password -> (weekly) OTP -> session. The browser never sees or stores an OTP.
 */
export function LoginCard({ onSuccess, onRequestAccess }: { onSuccess: (home: string) => void; onRequestAccess: () => void }) {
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
  const [demoOpen, setDemoOpen] = React.useState(false);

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
    <div className="relative w-full rounded-2xl border border-[#F3E3B5]/60 bg-[linear-gradient(180deg,rgba(255,248,232,0.16),rgba(60,52,38,0.34))] px-5 pb-4 pt-5 text-white shadow-[0_24px_60px_-18px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.35)] [backdrop-filter:blur(9px)_saturate(130%)] [-webkit-backdrop-filter:blur(9px)_saturate(130%)] max-sm:px-4 max-sm:pt-4">
      <div className="mb-4 flex flex-col items-center text-center max-sm:mb-2.5">
        <SchoolCrest className="h-[62px] w-[62px] drop-shadow-[0_2px_4px_rgba(0,0,0,0.35)] max-sm:h-[46px] max-sm:w-[46px]" />
        <p className="mt-2 text-[16px] font-bold uppercase leading-tight tracking-wide [text-shadow:0_1px_2px_rgba(0,0,0,0.45)] max-sm:text-[13.5px]">{SCHOOL.name}</p>
        <p className="mt-1.5 text-[15px] font-bold uppercase tracking-wide [text-shadow:0_1px_2px_rgba(0,0,0,0.45)] max-sm:mt-1 max-sm:text-[13px]">Student &amp; Staff Login</p>
        <p className="mt-1 flex items-center gap-1 text-[12.5px] text-white/90">
          <Lock className="size-3.5" /> Login to Enter Campus
        </p>
      </div>

      {step === "credentials" ? (
        <form onSubmit={submitCredentials} className="space-y-2.5" autoComplete="on">
          <Field icon={<User className="size-4" />}>
            <Input
              aria-label="User ID or admission number"
              placeholder="User ID / Admission No."
              autoComplete="username"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              className="h-11 rounded-lg border-white/45 bg-[rgba(235,232,226,0.28)] text-white placeholder:text-white/85 focus:border-amber-300 focus:ring-amber-300/30 pl-9"
              required
            />
          </Field>
          <Field icon={<Lock className="size-4" />}>
            <Input
              id="vf-login-password"
              aria-label="Password"
              type="password"
              placeholder="Password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="h-11 rounded-lg border-white/45 bg-[rgba(235,232,226,0.28)] text-white placeholder:text-white/85 focus:border-amber-300 focus:ring-amber-300/30 pl-9"
              required
            />
          </Field>
          <GoldButton busy={busy}>
            Login & Enter School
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
            <button type="button" className="hover:text-white hover:underline" onClick={onRequestAccess}>
              New parent? Request access
            </button>
            <span className="mx-1.5 text-white/40">·</span>
            <button type="button" className="hover:text-white hover:underline" onClick={() => go("identify")}>
              First login? Activate
            </button>
          </p>
          {SHOW_DEMO_LOGINS ? (
            <button
              type="button"
              onClick={() => setDemoOpen(true)}
              className="mx-auto flex items-center gap-1.5 rounded-full border border-amber-200/60 bg-black/30 px-3 py-1 text-[11.5px] font-semibold text-amber-100 hover:bg-black/45"
            >
              <Users className="size-3.5" /> Demo logins: try every role
            </button>
          ) : null}
        </form>
      ) : null}

      {step === "identify" ? (
        <form onSubmit={submitIdentify} className="space-y-2.5">
          <p className="text-[13px] text-white/90">
            Enter your login ID or registered mobile. We will send a one-time code to the mobile on record.
          </p>
          {SHOW_DEMO_LOGINS ? (
            <Msg tone="info">
              This is a demo link, so SMS codes are switched off and activation or password reset will not work here.{" "}
              <button
                type="button"
                className="font-semibold underline"
                onClick={() => {
                  go("credentials");
                  setDemoOpen(true);
                }}
              >
                Use a demo login
              </button>{" "}
              with the demo password shared by TeamWork.
            </Msg>
          ) : null}
          <Field icon={<Smartphone className="size-3.5" />}>
            <Input
              aria-label="Login ID or registered mobile"
              placeholder="PAR-SVN-0412 or 98260 12345"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              className="h-11 rounded-lg border-white/45 bg-[rgba(235,232,226,0.28)] text-white placeholder:text-white/85 focus:border-amber-300 focus:ring-amber-300/30 pl-9"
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
            className="h-11 rounded-lg border-white/45 bg-[rgba(235,232,226,0.28)] text-white placeholder:text-white/85 focus:border-amber-300 focus:ring-amber-300/30 text-center font-mono text-lg tracking-[0.5em] num"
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
              className="h-10 rounded-lg border-white/45 bg-[rgba(235,232,226,0.28)] text-white placeholder:text-white/85 focus:border-amber-300 focus:ring-amber-300/30"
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
              className="h-10 rounded-lg border-white/45 bg-[rgba(235,232,226,0.28)] text-white placeholder:text-white/85 focus:border-amber-300 focus:ring-amber-300/30"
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

      {demoOpen ? (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="vf-demo-title">
          <button type="button" className="absolute inset-0 bg-black/55" aria-label="Close demo logins" onClick={() => setDemoOpen(false)} />
          <div className="relative w-full max-w-sm rounded-2xl border border-white/25 bg-[#1B1408]/90 p-4 text-white shadow-2xl backdrop-blur-xl">
            <div className="mb-2 flex items-center justify-between">
              <p id="vf-demo-title" className="text-[14px] font-bold">Demo logins</p>
              <button type="button" onClick={() => setDemoOpen(false)} className="rounded-md p-1 hover:bg-white/10" aria-label="Close">
                <X className="size-4" />
              </button>
            </div>
            <p className="mb-2 text-[12px] text-white/75">Tap a role to fill its ID, then enter the demo password.</p>
            <ul className="space-y-1">
              {DEMO_LOGINS.map((d) => (
                <li key={d.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setIdentifier(d.id);
                      setError("");
                      setDemoOpen(false);
                      setTimeout(() => document.getElementById("vf-login-password")?.focus(), 0);
                    }}
                    className="flex w-full items-center justify-between gap-2 rounded-lg border border-white/10 px-3 py-2 text-left text-[13px] hover:bg-white/10"
                    aria-label={`Use demo ID ${d.id} (${d.role})`}
                  >
                    <span className="text-white/90">{d.role}</span>
                    <span className="font-mono text-[12px] font-semibold text-amber-200">{d.id}</span>
                  </button>
                </li>
              ))}
            </ul>
            <p className="mt-3 rounded-md bg-white/10 px-3 py-2 text-[11.5px] leading-snug text-white/85">
              The demo password is shared with you by TeamWork. This demo uses sample data only.
            </p>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function Field({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="relative">
      <span className="pointer-events-none absolute left-3 top-1/2 z-10 -translate-y-1/2 text-white/90">{icon}</span>
      {children}
    </div>
  );
}

function GoldButton({ children, busy, disabled }: { children: React.ReactNode; busy?: boolean; disabled?: boolean }) {
  return (
    <button
      type="submit"
      disabled={busy || disabled}
      className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-b from-[#F59E0B] to-[#D97706] text-[14px] font-extrabold uppercase tracking-wide text-[#2A1704] shadow-[0_8px_20px_-8px_rgba(217,119,6,0.8)] ring-1 ring-inset ring-[#FCD34D]/60 transition-[box-shadow,filter,transform] hover:shadow-[0_0_0_3px_rgba(251,191,36,0.35),0_10px_28px_-6px_rgba(245,158,11,0.85)] hover:brightness-105 active:scale-[0.99] disabled:opacity-60"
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

/** Original school crest: shield with a rising sun over an open book, and a ribbon. */
function SchoolCrest({ className }: { className?: string }) {
  const rays = Array.from({ length: 9 }, (_, i) => -80 + i * 20);
  return (
    <svg viewBox="0 0 64 66" className={className} aria-hidden fill="none" stroke="#FFFFFF" strokeLinecap="round" strokeLinejoin="round">
      <path d="M32 3 L53 9.5 V29 C53 42 44 51 32 56 C20 51 11 42 11 29 V9.5 Z" strokeWidth="2.2" fill="rgba(255,255,255,0.12)" />
      <path d="M32 7.6 L49 12.8 V29 C49 39.6 41.6 47 32 51.4 C22.4 47 15 39.6 15 29 V12.8 Z" strokeWidth="1" opacity="0.7" />
      {/* rising sun */}
      <path d="M24.5 27 A7.5 7.5 0 0 1 39.5 27" strokeWidth="1.8" fill="rgba(255,255,255,0.9)" />
      {rays.map((a) => {
        const r = (a * Math.PI) / 180;
        return <line key={a} x1={32 + Math.sin(r) * 9.5} y1={27 - Math.cos(r) * 9.5} x2={32 + Math.sin(r) * 13} y2={27 - Math.cos(r) * 13} strokeWidth="1.4" />;
      })}
      {/* open book */}
      <path d="M19 30 C24 27.5 28.5 27.5 32 30.5 C35.5 27.5 40 27.5 45 30 V40 C40 37.6 35.5 37.6 32 40.5 C28.5 37.6 24 37.6 19 40 Z" strokeWidth="1.8" fill="rgba(255,255,255,0.95)" />
      <path d="M32 30.5 V40.5" stroke="#6B5A3E" strokeWidth="1.2" />
      <path d="M22 32.6 C25 31.4 28 31.4 30 32.6 M22 35.2 C25 34 28 34 30 35.2 M34 32.6 C36 31.4 39 31.4 42 32.6 M34 35.2 C36 34 39 34 42 35.2" stroke="#6B5A3E" strokeWidth="0.8" />
      {/* ribbon banner */}
      <path d="M8 52 L14 50 L14 58 L8 60 L11 56 Z M56 52 L50 50 L50 58 L56 60 L53 56 Z" fill="rgba(255,255,255,0.85)" strokeWidth="1" />
      <path d="M14 50 C24 53.5 40 53.5 50 50 V58 C40 61.5 24 61.5 14 58 Z" fill="rgba(255,255,255,0.95)" strokeWidth="1.2" />
      <path d="M20 56 H44" stroke="#6B5A3E" strokeWidth="1" opacity="0.6" strokeDasharray="2.2 1.6" />
    </svg>
  );
}
