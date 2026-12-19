"use client";

import * as React from "react";
import { Banknote, CalendarDays, Download, IndianRupee, Users } from "lucide-react";
import { GlassButton, GlassKpi, KpiRow, Panel } from "@/components/shell/Glass";
import { useScrollToHash } from "@/components/shell/useHash";
import { usePerms } from "@/components/shared/usePerms";
import { useDemoState } from "@/components/shared/useDemoState";
import { Pill, Table } from "@/components/erp/ui";
import { SEED_LEAVES, STAFF, ddmmyyyy, payslip, type LeaveReq } from "@/data/erpData";
import { downloadBlob, formatINR } from "@/lib/utils";

const MONTH = "December 2026";

export default function HrPage() {
  useScrollToHash();
  const { can } = usePerms();
  const [leaves, setLeaves] = useDemoState<LeaveReq[]>("hr.leaves", SEED_LEAVES);
  const [lop, setLop] = useDemoState<Record<string, number>>("hr.lop", {});
  const [run, setRun] = useDemoState("hr.payrollRun", false);
  const slips = STAFF.map((s) => ({ s, p: payslip(s.basic, lop[s.id] ?? 0) }));
  const totalNet = slips.reduce((a, x) => a + x.p.net, 0);
  const totalGross = slips.reduce((a, x) => a + x.p.gross, 0);

  function exportCsv() {
    const esc = (v: string) => `"${v.replace(/"/g, '""').replace(/^[=+\-@]/, "'$&")}"`;
    const rows = [
      ["Employee ID", "Name", "Role", "Basic", "DA", "HRA", "LOP", "Gross", "PF", "PT", "Net"],
      ...slips.map(({ s, p }) => [s.id, s.name, s.role, p.basic, p.da, p.hra, p.lop, p.gross, p.pf, p.pt, p.net].map(String)),
    ];
    downloadBlob(rows.map((r) => r.map(esc).join(",")).join("\n"), "payroll-december-2026.csv", "text/csv");
  }

  return (
    <div className="space-y-4">
      <KpiRow>
        <GlassKpi title="Staff" value={String(STAFF.length)} sub="On payroll" icon={Users} tone="blue" />
        <GlassKpi title="Gross payroll" value={formatINR(totalGross)} sub={MONTH} icon={IndianRupee} tone="violet" />
        <GlassKpi title="Net to pay" value={formatINR(totalNet)} sub={run ? "Payroll run done" : "Not run yet"} icon={Banknote} tone={run ? "green" : "amber"} />
        <GlassKpi title="Leave requests" value={String(leaves.filter((l) => l.status === "Pending").length)} sub="Pending" icon={CalendarDays} tone="amber" />
      </KpiRow>

      <Panel id="staff" title="Staff directory" icon={Users}>
        <Table head={["ID", "Name", "Role", "Department", "Joined"]}>
          {STAFF.map((s) => (
            <tr key={s.id}>
              <td className="font-mono">{s.id}</td>
              <td>{s.name}</td>
              <td>{s.role}</td>
              <td>{s.dept}</td>
              <td className="font-mono">{ddmmyyyy(s.joined)}</td>
            </tr>
          ))}
        </Table>
      </Panel>

      <Panel
        id="payroll"
        title={`Payroll: ${MONTH}`}
        icon={Banknote}
        action={
          <>
            {can("payroll", "export") ? (
              <GlassButton onClick={exportCsv}>
                <Download /> Export CSV
              </GlassButton>
            ) : null}
            {can("payroll", "approve") ? (
              <GlassButton tone="gold" disabled={run} onClick={() => setRun(true)}>
                {run ? "Payroll run done" : "Run payroll"}
              </GlassButton>
            ) : null}
          </>
        }
      >
        <p className="mb-3 text-[12px] text-slate-400">DA 12% and HRA 10% of basic. PF 12% of basic up to ₹15,000. Professional tax ₹208 above ₹18,000 gross. Demo rules only.</p>
        <Table head={["Name", "Basic", "DA + HRA", "LOP days", "Gross", "PF + PT", "Net"]} minWidth={700}>
          {slips.map(({ s, p }) => (
            <tr key={s.id}>
              <td>
                {s.name} <span className="block text-[11px] text-slate-500">{s.role}</span>
              </td>
              <td className="font-mono">{formatINR(p.basic)}</td>
              <td className="font-mono">{formatINR(p.da + p.hra)}</td>
              <td>
                {can("payroll", "edit") && !run ? (
                  <input
                    type="number"
                    min={0}
                    max={30}
                    value={lop[s.id] ?? 0}
                    onChange={(e) => setLop((l) => ({ ...l, [s.id]: Math.min(30, Math.max(0, Number(e.target.value) || 0)) }))}
                    className="h-8 w-16 rounded-lg border border-white/15 bg-white/5 px-2 font-mono text-[12px] text-slate-100"
                    aria-label={`Loss of pay days for ${s.name}`}
                  />
                ) : (
                  <span className="font-mono">{lop[s.id] ?? 0}</span>
                )}
              </td>
              <td className="font-mono">{formatINR(p.gross)}</td>
              <td className="font-mono">{formatINR(p.pf + p.pt)}</td>
              <td className="font-mono font-semibold">{formatINR(p.net)}</td>
            </tr>
          ))}
        </Table>
      </Panel>

      <Panel id="leave" title="Leave requests" icon={CalendarDays}>
        <Table head={["ID", "Staff", "Type", "From", "To", "Days", "Status"]} minWidth={620}>
          {leaves.map((l) => (
            <tr key={l.id}>
              <td className="font-mono">{l.id}</td>
              <td>{l.staff}</td>
              <td>{l.type}</td>
              <td className="font-mono">{ddmmyyyy(l.from)}</td>
              <td className="font-mono">{ddmmyyyy(l.to)}</td>
              <td className="font-mono">{l.days}</td>
              <td>
                {l.status === "Pending" && can("payroll", "approve") ? (
                  <span className="flex gap-1">
                    <GlassButton tone="green" onClick={() => setLeaves((all) => all.map((x) => (x.id === l.id ? { ...x, status: "Approved" } : x)))}>
                      Approve
                    </GlassButton>
                    <GlassButton tone="red" onClick={() => setLeaves((all) => all.map((x) => (x.id === l.id ? { ...x, status: "Rejected" } : x)))}>
                      Reject
                    </GlassButton>
                  </span>
                ) : (
                  <Pill tone={l.status === "Approved" ? "green" : l.status === "Rejected" ? "red" : "amber"}>{l.status}</Pill>
                )}
              </td>
            </tr>
          ))}
        </Table>
      </Panel>
    </div>
  );
}
