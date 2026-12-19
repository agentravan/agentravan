"use client";

import * as React from "react";
import { Contact, LogOut, MessageSquare, PhoneCall, UserPlus, Users } from "lucide-react";
import { GlassButton, GlassKpi, KpiRow, Panel } from "@/components/shell/Glass";
import { useScrollToHash } from "@/components/shell/useHash";
import { usePerms } from "@/components/shared/usePerms";
import { useDemoState } from "@/components/shared/useDemoState";
import { Field, NoPerm, Pill, Table, inputCls } from "@/components/erp/ui";
import { SEED_CALLS, SEED_ENQUIRIES, SEED_VISITORS, ddmmyyyy, type EnquiryStage, type Visitor } from "@/data/erpData";

const STAGES: EnquiryStage[] = ["New", "Called", "Visit booked", "Admitted", "Lost"];
const stageTone = (s: EnquiryStage) => (s === "Admitted" ? "green" : s === "Lost" ? "red" : s === "New" ? "blue" : "amber");
const now = () => new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: false });

export default function FrontOfficePage() {
  useScrollToHash();
  const { can } = usePerms();
  const [visitors, setVisitors] = useDemoState<Visitor[]>("frontoffice.visitors", SEED_VISITORS);
  const [enquiries, setEnquiries] = useDemoState("frontoffice.enquiries", SEED_ENQUIRIES);
  const inside = visitors.filter((v) => !v.outAt).length;
  const open = enquiries.filter((e) => e.stage !== "Admitted" && e.stage !== "Lost").length;

  function addVisitor(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const name = String(f.get("name") ?? "").trim();
    if (!name) return;
    setVisitors((v) => [
      { id: `V-${1045 + v.length}`, name, phone: "—", purpose: String(f.get("purpose") ?? ""), meeting: String(f.get("meeting") ?? ""), inAt: now() },
      ...v,
    ]);
    e.currentTarget.reset();
  }

  return (
    <div className="space-y-4">
      <KpiRow>
        <GlassKpi title="Visitors today" value={String(visitors.length)} sub={`${inside} inside campus now`} icon={Users} tone="blue" />
        <GlassKpi title="Open enquiries" value={String(open)} sub="Follow up within 24 hours" icon={UserPlus} tone="amber" />
        <GlassKpi title="Admitted this month" value={String(enquiries.filter((e) => e.stage === "Admitted").length)} sub="From enquiries" icon={Contact} tone="green" />
        <GlassKpi title="Calls logged" value={String(SEED_CALLS.length)} sub="Today" icon={PhoneCall} tone="violet" />
      </KpiRow>

      <Panel id="visitors" title="Visitor register" icon={Contact}>
        {can("gatepass", "create") ? (
          <form onSubmit={addVisitor} className="mb-4 grid gap-2 sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-end">
            <Field label="Visitor name">
              <input name="name" required className={inputCls} placeholder="Full name" />
            </Field>
            <Field label="Purpose">
              <input name="purpose" className={inputCls} placeholder="Fee query, meeting…" />
            </Field>
            <Field label="Meeting">
              <input name="meeting" className={inputCls} placeholder="Teacher or office" />
            </Field>
            <GlassButton type="submit" tone="gold">
              <UserPlus /> Check in
            </GlassButton>
          </form>
        ) : null}
        <Table head={["Pass", "Visitor", "Purpose", "Meeting", "In", "Out"]}>
          {visitors.map((v) => (
            <tr key={v.id}>
              <td className="font-mono">{v.id}</td>
              <td>{v.name}</td>
              <td>{v.purpose}</td>
              <td>{v.meeting}</td>
              <td className="font-mono">{v.inAt}</td>
              <td>
                {v.outAt ? (
                  <span className="font-mono">{v.outAt}</span>
                ) : can("gatepass", "edit") ? (
                  <GlassButton onClick={() => setVisitors((all) => all.map((x) => (x.id === v.id ? { ...x, outAt: now() } : x)))}>
                    <LogOut /> Check out
                  </GlassButton>
                ) : (
                  <Pill tone="amber">Inside</Pill>
                )}
              </td>
            </tr>
          ))}
        </Table>
      </Panel>

      <Panel id="enquiries" title="Admission enquiries" icon={UserPlus}>
        <Table head={["ID", "Child", "Class", "Parent", "Source", "Date", "Stage"]} minWidth={640}>
          {enquiries.map((e) => (
            <tr key={e.id}>
              <td className="font-mono">{e.id}</td>
              <td>{e.child}</td>
              <td>{e.forClass}</td>
              <td>
                {e.parent} <span className="text-slate-500">{e.phone}</span>
              </td>
              <td>{e.source}</td>
              <td className="font-mono">{ddmmyyyy(e.date)}</td>
              <td>
                {can("students", "edit") ? (
                  <select
                    className="h-8 rounded-lg border border-white/15 bg-[#0F172A] px-2 text-[12px] text-slate-100"
                    value={e.stage}
                    onChange={(ev) => setEnquiries((all) => all.map((x) => (x.id === e.id ? { ...x, stage: ev.target.value as EnquiryStage } : x)))}
                    aria-label={`Stage for ${e.child}`}
                  >
                    {STAGES.map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                ) : (
                  <Pill tone={stageTone(e.stage)}>{e.stage}</Pill>
                )}
              </td>
            </tr>
          ))}
        </Table>
      </Panel>

      <Panel id="calls" title="Call log" icon={MessageSquare}>
        <ul className="space-y-2 text-[13px]">
          {SEED_CALLS.map((c) => (
            <li key={c.at + c.who} className="flex gap-3 rounded-lg border border-white/10 bg-white/5 px-3 py-2">
              <span className="font-mono text-slate-400">{c.at}</span>
              <span className="min-w-0">
                <span className="text-slate-100">{c.who}</span>
                <span className="block text-slate-400">{c.topic}</span>
              </span>
            </li>
          ))}
        </ul>
        {!can("students", "edit") ? <p className="mt-2"><NoPerm /></p> : null}
      </Panel>
    </div>
  );
}
