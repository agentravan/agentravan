"use client";

import * as React from "react";
import { MonitorPlay, PhoneCall, RotateCcw } from "lucide-react";
import { CallPreview } from "./CallPreview";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, Input, Label, Select } from "@/components/ui/primitives";
import { useSchool } from "@/context/SchoolContext";
import { api } from "@/lib/api";
import { CALL_LANGS, CALL_PURPOSES, callFlow, callScript, type CallLang, type CallPurpose, type CallVars } from "@/lib/callScripts";
import { SCHOOL, classLabel } from "@/data/mockSchoolData";
import { formatINR } from "@/lib/utils";

const inDays = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  // Spoken form ("9 December") sounds natural on a call; 09/12/2026 does not.
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "long" });
};

/** Lets the school hear the AI calling feature on its own phone. */
export function AiCallTester({ connected }: { connected: boolean }) {
  const { students, feeStatus } = useSchool();
  const options = React.useMemo(() => {
    const list = students.map((s) => {
      const st = feeStatus(s);
      return { s, st, late: st.kind === "overdue" };
    });
    return list.sort((a, b) => Number(b.late) - Number(a.late)).slice(0, 40);
  }, [students, feeStatus]);

  const [purpose, setPurpose] = React.useState<CallPurpose>("fee_late");
  const [lang, setLang] = React.useState<CallLang>("hinglish");
  const [studentId, setStudentId] = React.useState(options[0]?.s.id ?? "");
  const [phone, setPhone] = React.useState("");
  const [consent, setConsent] = React.useState(false);
  const [edited, setEdited] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [note, setNote] = React.useState<{ ok: boolean; text: string } | null>(null);
  const [preview, setPreview] = React.useState(false);
  const current = options.find((x) => x.s.id === studentId) ?? options[0];

  const vars = React.useMemo<CallVars>(() => {
    const o = options.find((x) => x.s.id === studentId) ?? options[0];
    const amount = o && (o.st.kind === "overdue" || o.st.kind === "due") ? o.st.amount : 18500;
    const daysLate = o && o.st.kind === "overdue" ? o.st.days : 10;
    return {
      school: SCHOOL.name,
      parent: o?.s.parentName.split(" ")[0] ?? "Abhibhavak",
      student: o?.s.name.split(" ")[0] ?? "aapke bachche",
      cls: o ? classLabel(o.s.classLevel, o.s.section) : "",
      amount: formatINR(amount),
      dueDate: purpose === "fee_late" ? inDays(-daysLate) : inDays(10),
      date: purpose === "absent" ? inDays(0) : inDays(7),
    };
  }, [purpose, studentId, options]);
  const template = React.useMemo(() => callScript(purpose, lang, vars), [purpose, lang, vars]);

  const [script, setScript] = React.useState(template);
  React.useEffect(() => {
    if (!edited) setScript(template);
  }, [template, edited]);

  async function call() {
    setBusy(true);
    setNote(null);
    const r = await api<{ status: number }>("/api/integrations/pabbly/testcall", {
      body: { purpose, language: lang, script, phone, studentId, consent },
    });
    setBusy(false);
    setNote(
      r.ok
        ? { ok: true, text: `Call request sent to Pabbly (answered ${r.data.status}). The phone should ring within a minute once the calling step is on.` }
        : { ok: false, text: r.data.error ?? "Could not send the call" },
    );
  }

  return (
    <Card>
      <CardHeader
        title="Test AI calling"
        description="Choose what the call is about, check the script, and ring your own phone to hear how the AI talks to parents."
      />
      <div className="grid gap-3 px-4 pb-4 lg:grid-cols-2">
        <div className="space-y-3">
          <div>
            <Label htmlFor="call-purpose">Call about</Label>
            <Select id="call-purpose" value={purpose} onChange={(e) => setPurpose(e.target.value as CallPurpose)}>
              {CALL_PURPOSES.map((p) => (
                <option key={p.key} value={p.key}>
                  {p.label}
                </option>
              ))}
            </Select>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 [&>*]:min-w-0">
            <div>
              <Label htmlFor="call-lang">Language</Label>
              <Select id="call-lang" value={lang} onChange={(e) => setLang(e.target.value as CallLang)}>
                {CALL_LANGS.map((l) => (
                  <option key={l.key} value={l.key}>
                    {l.label}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="call-student">Student (sample)</Label>
              <Select id="call-student" className="w-full truncate" value={studentId} onChange={(e) => setStudentId(e.target.value)}>
                {options.map(({ s, late }) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({classLabel(s.classLevel, s.section)}){late ? " • fee late" : ""}
                  </option>
                ))}
              </Select>
            </div>
          </div>
          <div className="rounded-xl border border-sky-400/30 bg-sky-500/10 p-3">
            <p className="text-[12.5px] text-sky-100">
              Talk to the AI right here: a phone-style call opens, the AI speaks the script, and you answer with your voice (allow the microphone). Works best in Chrome or Edge on a laptop.
            </p>
            <Button className="mt-2" variant="secondary" disabled={script.trim().length < 20} onClick={() => setPreview(true)}>
              <MonitorPlay /> Talk to AI in browser
            </Button>
            <p className="mt-2 border-t border-sky-300/20 pt-2 text-[11.5px] text-sky-100/90">
              This browser call is free. Want the AI to call your own phone? Because this demo runs on a free trial, your number gets a one-time OTP to verify it first. After that, the AI can call it any time.
            </p>
          </div>
          <div>
            <Label htmlFor="call-phone">Or ring a real phone (needs a calling tool in Pabbly)</Label>
            <Input
              id="call-phone"
              inputMode="numeric"
              autoComplete="tel-national"
              placeholder="10-digit mobile"
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
            />
          </div>
          <label className="flex items-start gap-2 text-[12px] text-slate-300">
            <input type="checkbox" className="mt-0.5 size-4 accent-sky-500" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
            This is my number, or its owner agreed to a test call.
          </label>
          <Button disabled={busy || !connected || phone.length !== 10 || !consent || script.trim().length < 20} onClick={() => void call()}>
            <PhoneCall /> {busy ? "Sending…" : "Start test call"}
          </Button>
          {!connected ? <p className="text-[12px] text-amber-200">Connect the AI voice call reminder event above first.</p> : null}
          {note ? (
            <p className={`rounded-md px-3 py-2 text-xs ${note.ok ? "bg-paid-50 text-paid-700" : "bg-overdue-50 text-overdue-700"}`} role="status">
              {note.text}
            </p>
          ) : null}
        </div>
        <div className="flex min-w-0 flex-col">
          <div className="flex items-end justify-between gap-2">
            <Label htmlFor="call-script">What the AI will say</Label>
            {edited ? (
              <button
                type="button"
                className="mb-1 inline-flex items-center gap-1 text-[11px] text-sky-300 hover:underline"
                onClick={() => {
                  setEdited(false);
                  setScript(template);
                }}
              >
                <RotateCcw className="size-3" /> Use template
              </button>
            ) : null}
          </div>
          <textarea
            id="call-script"
            value={script}
            maxLength={1500}
            onChange={(e) => {
              setScript(e.target.value);
              setEdited(true);
            }}
            className="min-h-[220px] w-full flex-1 rounded-lg border border-white/15 bg-white/5 p-3 text-[13px] leading-relaxed text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-400/50"
          />
          <p className="mt-1 text-right text-[11px] text-slate-500">{script.length}/1500 • edit freely; changing the dropdowns writes a new script until you edit it</p>
        </div>
      </div>
      <CallPreview
        open={preview}
        onClose={() => setPreview(false)}
        flow={callFlow(purpose, lang, vars, edited ? script : undefined)}
        purpose={purpose}
        lang={lang}
        parentName={current?.s.parentName ?? "Parent"}
        school={SCHOOL.name}
      />
    </Card>
  );
}
