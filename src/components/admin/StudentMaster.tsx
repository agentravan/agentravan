"use client";

import * as React from "react";
import { ChevronLeft, ChevronRight, IndianRupee, Search, Send, Upload } from "lucide-react";
import { FeeStatusBadge } from "@/components/shared/FeeStatusBadge";
import { ReceiptDialog } from "@/components/shared/ReceiptDialog";
import { Button } from "@/components/ui/button";
import { Badge, Card, CardHeader, Empty, Input, Label, Mono, Select } from "@/components/ui/primitives";
import { Dialog, DialogContent } from "@/components/ui/radix";
import { useSchool } from "@/context/SchoolContext";
import { CLASS_ROMAN, classLabel } from "@/data/mockSchoolData";
import type { Payment, PaymentMode, Quarter, Student } from "@/data/types";
import { formatINR, maskPhone } from "@/lib/utils";
import { CsvImportDialog } from "./CsvImportDialog";

const PAGE = 20;

export function StudentMaster() {
  const { students, feeStatus, payFee, studentMap, sendReminder } = useSchool();
  const [q, setQ] = React.useState("");
  const [cls, setCls] = React.useState("all");
  const [status, setStatus] = React.useState("all");
  const [concession, setConcession] = React.useState("all");
  const [page, setPage] = React.useState(0);
  const [importOpen, setImportOpen] = React.useState(false);
  const [collectFor, setCollectFor] = React.useState<Student | null>(null);
  const [receipt, setReceipt] = React.useState<Payment | null>(null);
  const [toast, setToast] = React.useState("");

  const filtered = React.useMemo(() => {
    const needle = q.trim().toLowerCase();
    return students.filter((s) => {
      if (cls !== "all" && String(s.classLevel) !== cls) return false;
      if (concession !== "all" && (concession === "any" ? s.concession === "None" : s.concession !== concession)) return false;
      if (status !== "all" && feeStatus(s).kind !== status) return false;
      if (!needle) return true;
      return (
        s.name.toLowerCase().includes(needle) ||
        s.id.toLowerCase().includes(needle) ||
        s.parentName.toLowerCase().includes(needle) ||
        s.parentPhone.includes(needle)
      );
    });
  }, [students, q, cls, status, concession, feeStatus]);

  React.useEffect(() => setPage(0), [q, cls, status, concession]);
  React.useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(""), 2600);
    return () => window.clearTimeout(t);
  }, [toast]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE));
  const rows = filtered.slice(page * PAGE, page * PAGE + PAGE);
  const counts = React.useMemo(() => {
    const c = { paid: 0, due: 0, overdue: 0 };
    for (const s of filtered) c[feeStatus(s).kind]++;
    return c;
  }, [filtered, feeStatus]);

  return (
    <Card>
      <CardHeader
        title="Student master"
        description={`${filtered.length.toLocaleString("en-IN")} students · ${counts.overdue} overdue · ${counts.due} due soon · ${counts.paid} up to date`}
        action={
          <Button size="sm" onClick={() => setImportOpen(true)}>
            <Upload /> Bulk CSV import
          </Button>
        }
      />
      <div className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-2.5">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-ink-faint" />
          <Input
            placeholder="Search name, admission no., parent or phone"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="pl-8"
          />
        </div>
        <Select value={cls} onChange={(e) => setCls(e.target.value)} aria-label="Class filter">
          <option value="all">All classes</option>
          {CLASS_ROMAN.slice(1).map((c, i) => (
            <option key={c} value={String(i + 1)}>
              Class {c}
            </option>
          ))}
        </Select>
        <Select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status filter">
          <option value="all">All statuses</option>
          <option value="overdue">Overdue</option>
          <option value="due">Due soon</option>
          <option value="paid">Paid / up to date</option>
        </Select>
        <Select value={concession} onChange={(e) => setConcession(e.target.value)} aria-label="Concession filter">
          <option value="all">All concessions</option>
          <option value="any">Any concession</option>
          <option value="Sibling 10%">Sibling 10%</option>
          <option value="Merit 15%">Merit 15%</option>
          <option value="Staff Ward 50%">Staff Ward 50%</option>
          <option value="RTE 25% Quota">RTE 25% Quota</option>
        </Select>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[860px] text-[13px]">
          <thead>
            <tr className="border-b border-line bg-slate-50/60 text-left text-xs text-ink-muted">
              <th className="px-4 py-2 font-medium">Admission no.</th>
              <th className="px-2 py-2 font-medium">Student</th>
              <th className="px-2 py-2 font-medium">Class</th>
              <th className="px-2 py-2 font-medium">Parent</th>
              <th className="px-2 py-2 font-medium">Concession</th>
              <th className="px-2 py-2 text-right font-medium">Annual fee</th>
              <th className="px-2 py-2 text-right font-medium">Pending</th>
              <th className="px-2 py-2 font-medium">Status</th>
              <th className="px-4 py-2 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={9}>
                  <Empty>No students match these filters.</Empty>
                </td>
              </tr>
            ) : (
              rows.map((s) => {
                const st = feeStatus(s);
                return (
                  <tr key={s.id} className="border-b border-line last:border-0 hover:bg-slate-50/60">
                    <td className="px-4 py-2">
                      <Mono className="text-ink-soft">{s.id}</Mono>
                    </td>
                    <td className="px-2 py-2 font-medium">{s.name}</td>
                    <td className="px-2 py-2">{classLabel(s.classLevel, s.section)}</td>
                    <td className="px-2 py-2">
                      <div>{s.parentName}</div>
                      <Mono className="text-2xs text-ink-muted">{maskPhone(s.parentPhone)}</Mono>
                    </td>
                    <td className="px-2 py-2">
                      {s.concession === "None" ? (
                        <span className="text-ink-faint">—</span>
                      ) : (
                        <Badge tone="brand">{s.concession}</Badge>
                      )}
                    </td>
                    <td className="px-2 py-2 text-right">
                      <Mono>{formatINR(s.annualFee)}</Mono>
                    </td>
                    <td className="px-2 py-2 text-right">
                      <Mono className={st.kind === "overdue" ? "text-overdue" : undefined}>
                        {st.kind === "paid" ? "—" : formatINR(st.amount)}
                      </Mono>
                    </td>
                    <td className="px-2 py-2">
                      <FeeStatusBadge status={st} />
                    </td>
                    <td className="px-4 py-2 text-right">
                      {st.kind !== "paid" ? (
                        <div className="flex justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              const log = sendReminder(s.id);
                              setToast(
                                log
                                  ? `WhatsApp reminder delivered to ${s.parentName} (${maskPhone(s.parentPhone)})`
                                  : "Nothing pending for this student",
                              );
                            }}
                          >
                            <Send /> Remind
                          </Button>
                          <Button variant="secondary" size="sm" onClick={() => setCollectFor(s)}>
                            <IndianRupee /> Collect
                          </Button>
                        </div>
                      ) : (
                        <span className="text-2xs text-ink-faint">Up to date</span>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
      <div className="flex items-center justify-between border-t border-line px-4 py-2 text-xs text-ink-muted">
        <span className="num">
          {filtered.length ? page * PAGE + 1 : 0}–{Math.min(filtered.length, (page + 1) * PAGE)} of {filtered.length}
        </span>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" disabled={page === 0} onClick={() => setPage((p) => p - 1)} aria-label="Previous page">
            <ChevronLeft />
          </Button>
          <span className="font-mono num">
            {page + 1}/{pages}
          </span>
          <Button
            variant="ghost"
            size="icon"
            disabled={page >= pages - 1}
            onClick={() => setPage((p) => p + 1)}
            aria-label="Next page"
          >
            <ChevronRight />
          </Button>
        </div>
      </div>

      <CsvImportDialog open={importOpen} onOpenChange={setImportOpen} />
      <CollectDialog
        student={collectFor}
        onClose={() => setCollectFor(null)}
        onCollected={(p) => {
          setCollectFor(null);
          setReceipt(p);
        }}
        payFee={payFee}
      />
      <ReceiptDialog
        payment={receipt}
        student={receipt ? (studentMap.get(receipt.studentId) ?? null) : null}
        open={Boolean(receipt)}
        onOpenChange={(o) => !o && setReceipt(null)}
      />
      {toast ? (
        <div className="fixed bottom-4 left-1/2 z-50 -translate-x-1/2 rounded-md bg-ink px-3.5 py-2 text-[13px] text-white shadow-pop animate-slide-up">
          {toast}
        </div>
      ) : null}
    </Card>
  );
}

function CollectDialog({
  student,
  onClose,
  onCollected,
  payFee,
}: {
  student: Student | null;
  onClose: () => void;
  onCollected: (p: Payment) => void;
  payFee: (id: string, q: Quarter, amount: number, mode: PaymentMode) => Payment;
}) {
  const { feeStatus } = useSchool();
  const st = student ? feeStatus(student) : null;
  const [mode, setMode] = React.useState<PaymentMode>("Cash");
  const [amount, setAmount] = React.useState(0);

  React.useEffect(() => {
    if (st && st.kind !== "paid") setAmount(st.amount);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [student?.id]);

  return (
    <Dialog open={Boolean(student)} onOpenChange={(o) => !o && onClose()}>
      {student && st && st.kind !== "paid" ? (
        <DialogContent title="Record counter payment" description={`${student.name} · ${classLabel(student.classLevel, student.section)} · ${st.quarter}`}>
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (amount <= 0 || amount > st.amount) return;
              onCollected(payFee(student.id, st.quarter, amount, mode));
            }}
          >
            <div>
              <Label htmlFor="c-amt">Amount (max {formatINR(st.amount)})</Label>
              <Input
                id="c-amt"
                type="number"
                min={1}
                max={st.amount}
                value={amount}
                onChange={(e) => setAmount(Number(e.target.value))}
                className="font-mono num"
              />
            </div>
            <div>
              <Label htmlFor="c-mode">Mode</Label>
              <Select id="c-mode" value={mode} onChange={(e) => setMode(e.target.value as PaymentMode)} className="w-full">
                <option>Cash</option>
                <option>Cheque</option>
                <option>UPI</option>
                <option>NEFT</option>
              </Select>
            </div>
            <Button type="submit" className="w-full" disabled={amount <= 0 || amount > st.amount}>
              Save & generate receipt
            </Button>
          </form>
        </DialogContent>
      ) : null}
    </Dialog>
  );
}
