"use client";

import * as React from "react";
import { QRCodeSVG } from "qrcode.react";
import { CheckCircle2, Loader2, ShieldCheck, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Mono } from "@/components/ui/primitives";
import { Dialog, DialogContent } from "@/components/ui/radix";
import { useSchool } from "@/context/SchoolContext";
import { SCHOOL } from "@/data/mockSchoolData";
import type { Payment, Quarter, Student } from "@/data/types";
import { formatINR } from "@/lib/utils";
import { upiIntent } from "@/utils/messages";

const APPS = [
  { name: "Google Pay", short: "GPay", color: "#1A73E8" },
  { name: "PhonePe", short: "PhonePe", color: "#5F259F" },
  { name: "Paytm", short: "Paytm", color: "#00BAF2" },
  { name: "BHIM", short: "BHIM", color: "#F47920" },
];

type Stage = "choose" | "waiting" | "success";

export function PayDialog({
  open,
  onOpenChange,
  student,
  quarter,
  amount,
  onPaid,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  student: Student;
  quarter: Quarter;
  amount: number;
  onPaid: (p: Payment) => void;
}) {
  const { payFee } = useSchool();
  const [stage, setStage] = React.useState<Stage>("choose");
  const [app, setApp] = React.useState<string>("");
  const [payment, setPayment] = React.useState<Payment | null>(null);
  const intent = upiIntent(student, quarter, amount);

  React.useEffect(() => {
    if (open) {
      setStage("choose");
      setPayment(null);
    }
  }, [open]);

  // Simulated bank confirmation (webhook from the payment gateway in production).
  React.useEffect(() => {
    if (stage !== "waiting") return;
    const t = window.setTimeout(() => {
      const p = payFee(student.id, quarter, amount, "UPI");
      setPayment(p);
      setStage("success");
    }, 2200);
    return () => window.clearTimeout(t);
  }, [stage, payFee, student.id, quarter, amount]);

  return (
    <Dialog open={open} onOpenChange={(o) => stage !== "waiting" && onOpenChange(o)}>
      <DialogContent title={`Pay ${formatINR(amount)} via UPI`} description={`${quarter} fee · ${student.name} · to ${SCHOOL.upiVpa}`}>
        {stage === "choose" ? (
          <div>
            <div className="flex flex-col items-center rounded-md border border-line p-4">
              <QRCodeSVG value={intent} size={164} level="M" marginSize={1} />
              <p className="mt-2 text-xs text-ink-muted">Scan with any UPI app</p>
              <Mono className="mt-0.5 text-ink-soft">{SCHOOL.upiVpa}</Mono>
            </div>
            <p className="mb-2 mt-4 flex items-center gap-1.5 text-xs font-medium text-ink-soft">
              <Smartphone className="size-3.5" /> Or pay on this phone
            </p>
            <div className="grid grid-cols-2 gap-2">
              {APPS.map((a) => (
                <a
                  key={a.name}
                  href={intent}
                  onClick={() => {
                    setApp(a.name);
                    setStage("waiting");
                  }}
                  className="flex h-11 items-center justify-center gap-2 rounded-md border border-line text-[13px] font-medium hover:bg-slate-50"
                >
                  <span className="size-2.5 rounded-full" style={{ background: a.color }} />
                  {a.short}
                </a>
              ))}
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="mt-3 w-full text-ink-muted"
              onClick={() => {
                setApp("UPI QR");
                setStage("waiting");
              }}
            >
              I have scanned and paid (demo: simulate bank confirmation)
            </Button>
            <p className="mt-3 flex items-start gap-1.5 text-2xs text-ink-muted">
              <ShieldCheck className="mt-px size-3 shrink-0 text-paid" /> Money goes straight to the school&apos;s bank account. UPI
              has zero charges for parents.
            </p>
          </div>
        ) : stage === "waiting" ? (
          <div className="py-8 text-center">
            <Loader2 className="mx-auto size-7 animate-spin text-brand" />
            <p className="mt-3 font-medium">Waiting for confirmation from {app}…</p>
            <p className="mt-1 text-xs text-ink-muted">Do not close this window. Usually takes under 10 seconds.</p>
          </div>
        ) : (
          <div className="py-6 text-center animate-slide-up">
            <CheckCircle2 className="mx-auto size-9 text-paid" />
            <p className="mt-3 text-lg font-semibold">{formatINR(amount)} paid</p>
            <p className="mt-1 text-xs text-ink-muted">
              Receipt <Mono>{payment?.id}</Mono> sent on WhatsApp
            </p>
            <Button
              className="mt-5"
              onClick={() => {
                if (payment) onPaid(payment);
                onOpenChange(false);
              }}
            >
              View & download receipt
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
