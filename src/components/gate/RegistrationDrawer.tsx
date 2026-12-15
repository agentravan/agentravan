"use client";

import * as React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { CheckCircle2, Circle, Clock3, Search, X, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label, Mono, Select } from "@/components/ui/primitives";
import { CLASS_ROMAN } from "@/data/mockSchoolData";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";

interface Status {
  id: string;
  status: "pending" | "approved" | "rejected" | "hold";
  approvals: { principal: boolean; admin: boolean };
  parentLoginId?: string;
}

/**
 * Public "New Registration" drawer. Submitting only creates a pending request
 * on the server. No school data is ever returned to the requester.
 */
export function RegistrationDrawer({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const [tab, setTab] = React.useState<"new" | "status">("new");
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [formError, setFormError] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [sent, setSent] = React.useState<{ id: string; mobile: string } | null>(null);
  const [status, setStatus] = React.useState<Status | null>(null);

  const reset = () => {
    setErrors({});
    setFormError("");
    setSent(null);
    setStatus(null);
    setTab("new");
  };

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const body = {
      parentName: String(f.get("parentName") ?? ""),
      relation: String(f.get("relation") ?? ""),
      mobile: String(f.get("mobile") ?? ""),
      studentName: String(f.get("studentName") ?? ""),
      classLevel: Number(f.get("classLevel")),
      section: String(f.get("section") ?? ""),
      admissionNo: String(f.get("admissionNo") ?? ""),
      consent: f.get("consent") === "on",
      website: String(f.get("website") ?? ""),
    };
    setBusy(true);
    setFormError("");
    const r = await api<{ id: string; status: string }>("/api/registrations", { body });
    setBusy(false);
    if (!r.ok) {
      setErrors(r.data.errors ?? {});
      setFormError(r.data.error ?? "Could not send the request");
      return;
    }
    setErrors({});
    setSent({ id: r.data.id, mobile: body.mobile.replace(/\D/g, "").slice(-10) });
  }

  async function check(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setFormError("");
    const r = await api<Status>("/api/registrations/status", {
      body: { id: String(f.get("id") ?? ""), mobile: String(f.get("mobile") ?? "") },
    });
    setBusy(false);
    if (!r.ok) {
      setStatus(null);
      return setFormError(r.data.error ?? "Not found");
    }
    setStatus(r.data);
  }

  return (
    <DialogPrimitive.Root
      open={open}
      onOpenChange={(o) => {
        onOpenChange(o);
        if (!o) reset();
      }}
    >
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-slate-900/40 animate-fade-in" />
        <DialogPrimitive.Content className="fixed inset-y-0 right-0 z-50 flex w-full max-w-[440px] flex-col border-l border-line bg-white shadow-pop animate-drawer-in">
          <div className="flex items-start justify-between border-b border-line px-5 py-4">
            <div>
              <DialogPrimitive.Title className="text-[15px] font-semibold">New Registration</DialogPrimitive.Title>
              <DialogPrimitive.Description className="mt-0.5 text-xs text-ink-muted">
                For parents requesting portal access. The Principal and the School Admin both verify every request.
              </DialogPrimitive.Description>
            </div>
            <DialogPrimitive.Close className="rounded p-1 text-ink-muted hover:bg-slate-100" aria-label="Close">
              <X className="size-4" />
            </DialogPrimitive.Close>
          </div>

          {!sent ? (
            <div className="grid grid-cols-2 gap-1 border-b border-line p-2 text-[13px] font-medium">
              {(
                [
                  ["new", "New request"],
                  ["status", "Check status"],
                ] as const
              ).map(([t, label]) => (
                <button
                  key={t}
                  onClick={() => {
                    setTab(t);
                    setFormError("");
                  }}
                  className={cn("h-8 rounded", tab === t ? "bg-brand-50 text-brand" : "text-ink-muted hover:bg-slate-50")}
                >
                  {label}
                </button>
              ))}
            </div>
          ) : null}

          <div className="flex-1 overflow-y-auto px-5 py-4 scrollbar-thin">
            {sent ? (
              <div className="animate-slide-up">
                <div className="rounded-lg border border-due-100 bg-due-50 p-4">
                  <Clock3 className="size-6 text-due" />
                  <p className="mt-2 font-semibold text-ink">Pending Approval from Principal & School Admin</p>
                  <p className="mt-1 text-[13px] text-ink-soft">
                    Request ID <Mono className="font-semibold text-ink">{sent.id}</Mono>. Save it to check your status. You will not see
                    any school data until both approvals are recorded.
                  </p>
                </div>
                <ol className="mt-5 space-y-4 text-[13px]">
                  <Step state="done" title="Request submitted" sub="Details and consent recorded" />
                  <Step state="active" title="Verification by Principal" sub="Checked against school records" />
                  <Step state="active" title="Verification by School Admin" sub="Second, independent check" />
                  <Step state="todo" title="Account activation" sub="Log in with your mobile, verify by OTP and set a password" />
                </ol>
                <Button variant="secondary" className="mt-6 w-full" onClick={() => onOpenChange(false)}>
                  Back to gate
                </Button>
              </div>
            ) : tab === "new" ? (
              <form id="reg-form" onSubmit={submit} className="space-y-3" noValidate>
                <Field name="parentName" label="Parent / guardian full name" error={errors.parentName} placeholder="Sunita Malviya" />
                <div className="grid grid-cols-[1fr_1.4fr] gap-3">
                  <div>
                    <Label htmlFor="reg-relation">Relation</Label>
                    <Select id="reg-relation" name="relation" className="w-full" defaultValue="Mother">
                      <option>Mother</option>
                      <option>Father</option>
                      <option>Guardian</option>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="reg-mobile">Mobile number</Label>
                    <div className="flex">
                      <span className="inline-flex items-center rounded-l-md border border-r-0 border-line bg-slate-50 px-2 font-mono text-sm text-ink-muted">
                        +91
                      </span>
                      <Input id="reg-mobile" name="mobile" inputMode="numeric" autoComplete="tel-national" placeholder="98260 12345" className="rounded-l-none font-mono num" />
                    </div>
                    {errors.mobile ? <p className="mt-1 text-2xs text-overdue">{errors.mobile}</p> : null}
                  </div>
                </div>
                <Field name="studentName" label="Student full name" error={errors.studentName} placeholder="Ishita Malviya" />
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label htmlFor="reg-class">Class</Label>
                    <Select id="reg-class" name="classLevel" className="w-full" defaultValue="5">
                      {CLASS_ROMAN.slice(1).map((c, i) => (
                        <option key={c} value={i + 1}>
                          {c}
                        </option>
                      ))}
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="reg-sec">Section / ward</Label>
                    <Select id="reg-sec" name="section" className="w-full" defaultValue="A">
                      <option>A</option>
                      <option>B</option>
                      <option>C</option>
                    </Select>
                  </div>
                </div>
                <Field
                  name="admissionNo"
                  label="Admission no."
                  error={errors.admissionNo}
                  placeholder="SVN/2019/0412"
                  mono
                  hint="Printed on the fee receipt and the student ID card"
                />
                {/* Honeypot: hidden from people, filled by bots. */}
                <div className="absolute -left-[9999px] h-0 w-0 overflow-hidden" aria-hidden>
                  <label htmlFor="reg-website">Website</label>
                  <input id="reg-website" name="website" tabIndex={-1} autoComplete="off" />
                </div>
                <label className="flex items-start gap-2 rounded-md bg-slate-50 p-3 text-[12px] leading-relaxed text-ink-soft">
                  <input type="checkbox" name="consent" className="mt-0.5 size-4 shrink-0 accent-brand" />
                  <span>
                    I am the parent or legal guardian of this student. I consent to the school using these details only to verify my
                    request and run the parent portal, as per the DPDP Act 2023. I can withdraw consent by contacting the school.
                  </span>
                </label>
                {errors.consent ? <p className="text-2xs text-overdue">{errors.consent}</p> : null}
                {formError ? <p className="rounded-md bg-overdue-50 px-3 py-2 text-xs text-overdue-700">{formError}</p> : null}
              </form>
            ) : (
              <div>
                <form onSubmit={check} className="space-y-3">
                  <div>
                    <Label htmlFor="st-id">Request ID</Label>
                    <Input id="st-id" name="id" placeholder="REG-XXXXXXXXXX" className="font-mono uppercase" required />
                  </div>
                  <div>
                    <Label htmlFor="st-mobile">Mobile used for the request</Label>
                    <Input id="st-mobile" name="mobile" inputMode="numeric" placeholder="98260 12345" className="font-mono" required />
                  </div>
                  <Button type="submit" className="w-full" disabled={busy}>
                    <Search /> Check status
                  </Button>
                </form>
                {formError ? <p className="mt-3 rounded-md bg-overdue-50 px-3 py-2 text-xs text-overdue-700">{formError}</p> : null}
                {status ? (
                  <ol className="mt-5 space-y-4 text-[13px] animate-slide-up">
                    <Step state="done" title="Request submitted" sub={status.id} />
                    <Step
                      state={status.status === "rejected" ? "bad" : status.approvals.principal ? "done" : "active"}
                      title="Principal"
                      sub={status.approvals.principal ? "Approved" : status.status === "rejected" ? "Not approved" : "Awaiting review"}
                    />
                    <Step
                      state={status.status === "rejected" ? "bad" : status.approvals.admin ? "done" : "active"}
                      title="School Admin"
                      sub={status.approvals.admin ? "Approved" : status.status === "rejected" ? "Not approved" : "Awaiting review"}
                    />
                    <Step
                      state={status.status === "approved" ? "done" : status.status === "rejected" ? "bad" : "todo"}
                      title={status.status === "hold" ? "On hold" : "Account ready"}
                      sub={
                        status.status === "approved"
                          ? `Your Parent ID is ${status.parentLoginId}. Open Login › First-time login to activate.`
                          : status.status === "hold"
                            ? "The school office will contact you to verify details."
                            : status.status === "rejected"
                              ? "Please contact the school office."
                              : "Activation opens after both approvals"
                      }
                    />
                  </ol>
                ) : null}
              </div>
            )}
          </div>
          {!sent && tab === "new" ? (
            <div className="border-t border-line p-4">
              <Button type="submit" form="reg-form" className="h-11 w-full" disabled={busy}>
                {busy ? "Sending…" : "Send request for verification"}
              </Button>
            </div>
          ) : null}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

function Field({ name, label, error, placeholder, mono, hint }: { name: string; label: string; error?: string; placeholder?: string; mono?: boolean; hint?: string }) {
  return (
    <div>
      <Label htmlFor={`reg-${name}`}>{label}</Label>
      <Input id={`reg-${name}`} name={name} placeholder={placeholder} className={mono ? "font-mono uppercase" : undefined} />
      {error ? <p className="mt-1 text-2xs text-overdue">{error}</p> : hint ? <p className="mt-1 text-2xs text-ink-muted">{hint}</p> : null}
    </div>
  );
}

function Step({ state, title, sub }: { state: "done" | "active" | "todo" | "bad"; title: string; sub: string }) {
  const Icon = state === "done" ? CheckCircle2 : state === "active" ? Clock3 : state === "bad" ? XCircle : Circle;
  const color = state === "done" ? "text-paid" : state === "active" ? "text-due" : state === "bad" ? "text-overdue" : "text-ink-faint";
  return (
    <li className="flex gap-3">
      <Icon className={cn("mt-0.5 size-4 shrink-0", color)} />
      <div>
        <p className="font-medium">{title}</p>
        <p className="text-xs text-ink-muted">{sub}</p>
      </div>
    </li>
  );
}
