"use client";

import * as React from "react";
import { BedDouble, Check, ClipboardCheck, ShieldCheck, Utensils, X } from "lucide-react";
import { GlassButton, GlassKpi, KpiRow, Panel } from "@/components/shell/Glass";
import { useScrollToHash } from "@/components/shell/useHash";
import { usePerms } from "@/components/shared/usePerms";
import { useDemoState } from "@/components/shared/useDemoState";
import { Pill, Table } from "@/components/erp/ui";
import { MESS_MENU, ROOMS, SEED_OUTPASS, ddmmyyyy, type Outpass } from "@/data/erpData";
import { cn } from "@/lib/utils";

const RESIDENTS = ROOMS.flatMap((r) => r.occupants.map((name) => ({ name, room: r.no })));

export default function HostelPage() {
  useScrollToHash();
  const { can } = usePerms();
  const [present, setPresent] = useDemoState<Record<string, boolean>>("hostel.rollcall", {});
  const [passes, setPasses] = useDemoState<Outpass[]>("hostel.outpass", SEED_OUTPASS);
  const [saved, setSaved] = useDemoState("hostel.rollcallSaved", "");
  const beds = ROOMS.reduce((a, r) => a + r.beds, 0);
  const marked = Object.keys(present).length;
  const absent = Object.values(present).filter((v) => !v).length;
  const canMark = can("hostel", "edit") || can("attendance", "edit");
  const today = new Date().getDay(); // 0 = Sunday
  const todayMenu = MESS_MENU[Math.max(0, today - 1)] ?? MESS_MENU[0];

  return (
    <div className="space-y-4">
      <KpiRow>
        <GlassKpi title="Residents" value={String(RESIDENTS.length)} sub={`${beds} beds in ${ROOMS.length} rooms`} icon={BedDouble} tone="blue" progress={RESIDENTS.length / beds} />
        <GlassKpi title="Free beds" value={String(beds - RESIDENTS.length)} sub="Ready to allot" icon={BedDouble} tone="green" />
        <GlassKpi title="Roll call" value={`${marked}/${RESIDENTS.length}`} sub={absent ? `${absent} absent` : "Tonight, 9:00 PM"} icon={ClipboardCheck} tone={absent ? "red" : "violet"} />
        <GlassKpi title="Outpass requests" value={String(passes.filter((p) => p.status === "Pending").length)} sub="Waiting for you" icon={ShieldCheck} tone="amber" />
      </KpiRow>

      <Panel id="rooms" title="Rooms" icon={BedDouble}>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {ROOMS.map((r) => (
            <div key={r.no} className="rounded-xl border border-white/10 bg-white/5 p-3">
              <div className="flex items-center justify-between">
                <p className="font-mono text-slate-100">{r.no}</p>
                <Pill tone={r.occupants.length < r.beds ? "green" : "grey"}>
                  {r.occupants.length}/{r.beds} beds
                </Pill>
              </div>
              <p className="mt-1 text-[12px] text-slate-400">{r.block} block</p>
              <p className="mt-2 text-[12.5px] text-slate-200">{r.occupants.join(", ")}</p>
            </div>
          ))}
        </div>
      </Panel>

      <Panel
        id="rollcall"
        title="Night roll call"
        icon={ClipboardCheck}
        action={
          canMark ? (
            <GlassButton tone="gold" disabled={marked < RESIDENTS.length} onClick={() => setSaved(`Roll call saved: ${RESIDENTS.length - absent} present, ${absent} absent.`)}>
              Save roll call
            </GlassButton>
          ) : null
        }
      >
        {saved ? <p className="mb-3 text-[12px] text-emerald-200">{saved}</p> : null}
        <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
          {RESIDENTS.map((s) => {
            const v = present[s.name];
            return (
              <div key={s.name} className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-[13px]">
                <span className="min-w-0 truncate">
                  {s.name} <span className="font-mono text-slate-500">{s.room}</span>
                </span>
                {canMark ? (
                  <span className="flex shrink-0 gap-1">
                    <button
                      type="button"
                      aria-label={`${s.name} present`}
                      onClick={() => setPresent((p) => ({ ...p, [s.name]: true }))}
                      className={cn("rounded-md border p-1", v === true ? "border-emerald-400 bg-emerald-500/30" : "border-white/15")}
                    >
                      <Check className="size-4" />
                    </button>
                    <button
                      type="button"
                      aria-label={`${s.name} absent`}
                      onClick={() => setPresent((p) => ({ ...p, [s.name]: false }))}
                      className={cn("rounded-md border p-1", v === false ? "border-red-400 bg-red-500/30" : "border-white/15")}
                    >
                      <X className="size-4" />
                    </button>
                  </span>
                ) : null}
              </div>
            );
          })}
        </div>
      </Panel>

      <Panel id="leave" title="Leave & outpass" icon={ShieldCheck}>
        <Table head={["ID", "Student", "Reason", "From", "To", "Status"]} minWidth={640}>
          {passes.map((p) => (
            <tr key={p.id}>
              <td className="font-mono">{p.id}</td>
              <td>
                {p.student} <span className="font-mono text-slate-500">{p.room}</span>
              </td>
              <td>{p.reason}</td>
              <td className="font-mono">{ddmmyyyy(p.from)}</td>
              <td className="font-mono">{ddmmyyyy(p.to)}</td>
              <td>
                {p.status === "Pending" && can("hostel", "approve") ? (
                  <span className="flex gap-1">
                    <GlassButton tone="green" onClick={() => setPasses((all) => all.map((x) => (x.id === p.id ? { ...x, status: "Approved" } : x)))}>
                      Approve
                    </GlassButton>
                    <GlassButton tone="red" onClick={() => setPasses((all) => all.map((x) => (x.id === p.id ? { ...x, status: "Rejected" } : x)))}>
                      Reject
                    </GlassButton>
                  </span>
                ) : (
                  <Pill tone={p.status === "Approved" ? "green" : p.status === "Rejected" ? "red" : "amber"}>{p.status}</Pill>
                )}
              </td>
            </tr>
          ))}
        </Table>
      </Panel>

      <Panel id="mess" title="Mess menu" icon={Utensils}>
        <p className="mb-3 text-[13px] text-slate-300">
          Today ({todayMenu.day}): {todayMenu.lunch} for lunch, {todayMenu.dinner} for dinner.
        </p>
        <Table head={["Day", "Breakfast", "Lunch", "Dinner"]} minWidth={600}>
          {MESS_MENU.map((m) => (
            <tr key={m.day}>
              <td>{m.day}</td>
              <td>{m.breakfast}</td>
              <td>{m.lunch}</td>
              <td>{m.dinner}</td>
            </tr>
          ))}
        </Table>
      </Panel>
    </div>
  );
}
