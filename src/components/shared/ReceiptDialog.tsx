"use client";

import * as React from "react";
import { Download, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/radix";
import { Mono } from "@/components/ui/primitives";
import { QUARTERS, SCHOOL, SESSION, classLabel, splitFeeHeads } from "@/data/mockSchoolData";
import type { Payment, Student } from "@/data/types";
import { formatDateTime, formatINR } from "@/lib/utils";
import { amountInWords, downloadReceiptPdf } from "@/utils/receiptPdf";

export function ReceiptDialog({
  payment,
  student,
  open,
  onOpenChange,
}: {
  payment: Payment | null;
  student: Student | null;
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const [busy, setBusy] = React.useState(false);
  if (!payment || !student) return null;
  const q = QUARTERS.find((x) => x.q === payment.quarter)!;

  const printReceipt = () => {
    const node = document.getElementById("printable-receipt");
    if (!node) return;
    const w = window.open("", "_blank", "width=720,height=900");
    if (!w) return;
    w.document.write(
      `<html><head><title>${payment.id}</title><style>
        body{font-family:Inter,system-ui,sans-serif;color:#0F172A;padding:32px;max-width:640px;margin:auto}
        .mono{font-family:"JetBrains Mono",ui-monospace,monospace;font-variant-numeric:tabular-nums}
        table{width:100%;border-collapse:collapse;font-size:13px}td{padding:6px 0;border-bottom:1px solid #E2E8F0}
        .r{text-align:right}.muted{color:#64748B;font-size:12px}h2{margin:0;font-size:18px}
      </style></head><body>${node.innerHTML}</body></html>`,
    );
    w.document.close();
    w.focus();
    w.print();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title="Fee receipt" description="Sent to the parent on WhatsApp automatically.">
        <div id="printable-receipt" className="rounded-md border border-line p-4 text-sm">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-[15px] font-semibold leading-tight">{SCHOOL.name}</h2>
              <p className="muted mt-0.5 text-2xs text-ink-muted">
                CBSE Aff. No. {SCHOOL.affiliationNo} · {SCHOOL.city}
              </p>
            </div>
            <Mono className="mono rounded bg-slate-50 px-1.5 py-0.5 text-[11px] text-ink-soft">{payment.id}</Mono>
          </div>
          <dl className="mt-3 grid grid-cols-[110px_1fr] gap-y-1 text-[13px]">
            <dt className="text-ink-muted">Student</dt>
            <dd className="font-medium">{student.name}</dd>
            <dt className="text-ink-muted">Admission No.</dt>
            <dd>
              <Mono className="mono">{student.id}</Mono>
            </dd>
            <dt className="text-ink-muted">Class</dt>
            <dd>
              {classLabel(student.classLevel, student.section)} · Roll {student.roll}
            </dd>
            <dt className="text-ink-muted">Period</dt>
            <dd>
              {payment.quarter} ({q.label}) · {SESSION}
            </dd>
            <dt className="text-ink-muted">Paid on</dt>
            <dd>
              <Mono className="mono">{formatDateTime(payment.paidAt)}</Mono>
            </dd>
            <dt className="text-ink-muted">Mode</dt>
            <dd>
              {payment.mode} · <Mono className="mono">{payment.ref}</Mono>
            </dd>
          </dl>
          <table className="mt-3 w-full text-[13px]">
            <tbody>
              {splitFeeHeads(payment.amount).map((h) => (
                <tr key={h.head} className="border-b border-line">
                  <td className="py-1.5">{h.head}</td>
                  <td className="r py-1.5 text-right">
                    <Mono className="mono">{formatINR(h.amount)}</Mono>
                  </td>
                </tr>
              ))}
              <tr>
                <td className="py-2 font-semibold">Total received</td>
                <td className="r py-2 text-right font-semibold">
                  <Mono className="mono text-[13px]">{formatINR(payment.amount)}</Mono>
                </td>
              </tr>
            </tbody>
          </table>
          <p className="muted text-xs italic text-ink-soft">Rupees {amountInWords(payment.amount)} Only</p>
          <p className="muted mt-2 text-2xs text-ink-muted">
            GST exempt: services by an educational institution to its students (Notif. 12/2017-CT (Rate), Sl. 66).
            Computer-generated receipt.
          </p>
        </div>
        <div className="mt-4 flex flex-wrap justify-end gap-2">
          <Button variant="secondary" onClick={printReceipt}>
            <Printer /> Print
          </Button>
          <Button
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              await downloadReceiptPdf(payment, student);
              setBusy(false);
            }}
          >
            <Download /> {busy ? "Preparing…" : "Download PDF"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
