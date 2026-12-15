"use client";

import * as React from "react";
import { CheckCircle2, Download, FileCode2, Receipt } from "lucide-react";
import { ReceiptDialog } from "@/components/shared/ReceiptDialog";
import { Kpi, KpiStrip } from "@/components/shared/Kpi";
import { Button } from "@/components/ui/button";
import { Badge, Card, CardHeader, Empty, Mono, Select } from "@/components/ui/primitives";
import { useSchool } from "@/context/SchoolContext";
import { DEMO_TODAY, SCHOOL, classLabel } from "@/data/mockSchoolData";
import type { Payment } from "@/data/types";
import { downloadBlob, formatDateTime, formatINR } from "@/lib/utils";

export function ReceiptsTally() {
  const { payments, studentMap, isTallySynced, exportTally } = useSchool();
  const [filter, setFilter] = React.useState<"pending" | "all" | "today">("pending");
  const [receipt, setReceipt] = React.useState<Payment | null>(null);
  const [last, setLast] = React.useState<{ count: number; total: number; preview: string; file: string } | null>(null);

  const pending = React.useMemo(() => payments.filter((p) => !isTallySynced(p)), [payments, isTallySynced]);
  const pendingTotal = pending.reduce((s, p) => s + p.amount, 0);
  const today = payments.filter((p) => p.paidAt.startsWith(DEMO_TODAY));

  const list = React.useMemo(() => {
    const base = filter === "pending" ? pending : filter === "today" ? today : payments;
    return [...base].sort((a, b) => b.paidAt.localeCompare(a.paidAt)).slice(0, 60);
  }, [filter, pending, today, payments]);

  const doExport = () => {
    const res = exportTally();
    if (!res.count) return;
    const file = `Tally-Receipts-${SCHOOL.short}-${DEMO_TODAY}.xml`;
    downloadBlob(res.xml, file, "application/xml");
    const start = res.xml.indexOf("<TALLYMESSAGE");
    const end = res.xml.indexOf("</TALLYMESSAGE>") + "</TALLYMESSAGE>".length;
    setLast({ count: res.count, total: res.total, preview: res.xml.slice(start, end), file });
  };

  return (
    <div className="space-y-4">
      <KpiStrip cols={4}>
        <Kpi label="Receipts not yet in Tally" value={pending.length.toLocaleString("en-IN")} tone={pending.length ? "overdue" : "paid"} />
        <Kpi label="Amount awaiting sync" value={formatINR(pendingTotal)} />
        <Kpi label="Collected today" value={formatINR(today.reduce((s, p) => s + p.amount, 0))} tone="paid" sub={`${today.length} receipts`} />
        <Kpi label="Total receipts 2026-27" value={payments.length.toLocaleString("en-IN")} />
      </KpiStrip>

      <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
        <Card>
          <CardHeader
            title="Fee receipts"
            description="Every receipt is numbered in sequence and sent to the parent on WhatsApp."
            action={
              <Select value={filter} onChange={(e) => setFilter(e.target.value as typeof filter)} aria-label="Receipt filter" className="h-8 text-[13px]">
                <option value="pending">Not in Tally</option>
                <option value="today">Today</option>
                <option value="all">All (latest 60)</option>
              </Select>
            }
          />
          <div className="max-h-[520px] overflow-auto scrollbar-thin">
            <table className="w-full min-w-[640px] text-[13px]">
              <thead className="sticky top-0 bg-slate-50">
                <tr className="text-left text-xs text-ink-muted">
                  <th className="px-4 py-2 font-medium">Receipt no.</th>
                  <th className="px-2 py-2 font-medium">Student</th>
                  <th className="px-2 py-2 font-medium">Paid on</th>
                  <th className="px-2 py-2 font-medium">Mode</th>
                  <th className="px-2 py-2 text-right font-medium">Amount</th>
                  <th className="px-2 py-2 font-medium">Tally</th>
                  <th className="px-4 py-2" />
                </tr>
              </thead>
              <tbody>
                {list.length === 0 ? (
                  <tr>
                    <td colSpan={7}>
                      <Empty>
                        <CheckCircle2 className="mx-auto mb-2 size-5 text-paid" />
                        Everything is in Tally.
                      </Empty>
                    </td>
                  </tr>
                ) : (
                  list.map((p) => {
                    const s = studentMap.get(p.studentId);
                    return (
                      <tr key={p.id} className="border-t border-line hover:bg-slate-50/60">
                        <td className="px-4 py-2">
                          <Mono>{p.id}</Mono>
                        </td>
                        <td className="px-2 py-2">
                          <div className="font-medium">{s?.name}</div>
                          <div className="text-2xs text-ink-muted">
                            {s ? classLabel(s.classLevel, s.section) : ""} · {p.quarter}
                          </div>
                        </td>
                        <td className="px-2 py-2">
                          <Mono className="text-ink-soft">{formatDateTime(p.paidAt)}</Mono>
                        </td>
                        <td className="px-2 py-2">
                          {p.mode}
                          {p.viaAutopilot ? <Badge tone="brand" className="ml-1.5">Autopilot</Badge> : null}
                        </td>
                        <td className="px-2 py-2 text-right">
                          <Mono>{formatINR(p.amount)}</Mono>
                        </td>
                        <td className="px-2 py-2">
                          {isTallySynced(p) ? <Badge tone="paid">Synced</Badge> : <Badge tone="due">Pending</Badge>}
                        </td>
                        <td className="px-4 py-2 text-right">
                          <Button variant="ghost" size="sm" onClick={() => setReceipt(p)}>
                            <Receipt /> View
                          </Button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </Card>

        <Card className="self-start">
          <CardHeader title="Tally XML export" description="Receipt vouchers for Tally Prime / ERP 9 (Import › Transactions)" />
          <div className="space-y-3 p-4 text-[13px]">
            <ul className="space-y-1 text-ink-soft">
              <li>
                Debit: <Mono>{SCHOOL.bankLedger}</Mono> or <Mono>Cash</Mono>
              </li>
              <li>
                Credit: <Mono>Tuition / Development / Lab / Activity Fee Income</Mono>
              </li>
              <li>
                Company: <Mono>{SCHOOL.trust}</Mono>
              </li>
            </ul>
            <Button className="w-full" onClick={doExport} disabled={!pending.length}>
              <Download /> {pending.length ? `Export ${pending.length} vouchers (${formatINR(pendingTotal)})` : "Nothing new to export"}
            </Button>
            {last ? (
              <div className="animate-slide-up">
                <p className="flex items-center gap-1.5 text-paid-700">
                  <FileCode2 className="size-3.5" /> <Mono>{last.file}</Mono> downloaded · {last.count} vouchers ·{" "}
                  {formatINR(last.total)}
                </p>
                <pre className="mt-2 max-h-72 overflow-auto rounded-md border border-line bg-slate-50 p-3 font-mono text-[11px] leading-relaxed text-ink-soft scrollbar-thin">
                  {last.preview}
                </pre>
              </div>
            ) : (
              <p className="text-2xs text-ink-muted">
                After export, receipts are marked Synced so the next file only carries new vouchers. No double entries.
              </p>
            )}
          </div>
        </Card>
      </div>

      <ReceiptDialog
        payment={receipt}
        student={receipt ? (studentMap.get(receipt.studentId) ?? null) : null}
        open={Boolean(receipt)}
        onOpenChange={(o) => !o && setReceipt(null)}
      />
    </div>
  );
}
