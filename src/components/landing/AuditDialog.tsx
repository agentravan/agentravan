"use client";

import * as React from "react";
import { CheckCircle2, ShieldCheck } from "lucide-react";
import { Button, type ButtonProps } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/primitives";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/radix";

export function AuditDialog({ variant = "secondary", size = "lg", className }: Pick<ButtonProps, "variant" | "size" | "className">) {
  const [open, setOpen] = React.useState(false);
  const [done, setDone] = React.useState<null | { name: string; phone: string }>(null);
  const [error, setError] = React.useState("");

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const phone = String(data.get("phone") ?? "").replace(/\D/g, "");
    if (!/^[6-9]\d{9}$/.test(phone.slice(-10))) {
      setError("Enter a valid 10-digit Indian mobile number.");
      return;
    }
    setError("");
    setDone({ name: String(data.get("name")), phone: phone.slice(-10) });
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (!o) setDone(null);
      }}
    >
      <DialogTrigger asChild>
        <Button variant={variant} size={size} className={className}>
          <ShieldCheck /> Book Free DPDP Readiness Audit
        </Button>
      </DialogTrigger>
      <DialogContent
        title="Free DPDP readiness audit"
        description="A 30-minute call. We review consent, photo usage, CCTV, bus tracking and vendor contracts against the DPDP Act 2023 and Rules 2025."
      >
        {done ? (
          <div className="py-4 text-center">
            <CheckCircle2 className="mx-auto size-8 text-paid" />
            <p className="mt-3 font-medium">Request received, {done.name.split(" ")[0]}.</p>
            <p className="mt-1 text-sm text-ink-muted">
              We will WhatsApp you on <span className="font-mono num">+91 {done.phone.slice(0, 5)} {done.phone.slice(5)}</span> within one
              working day to fix a slot.
            </p>
            <Button className="mt-5" variant="secondary" onClick={() => setOpen(false)}>
              Close
            </Button>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-3">
            <div>
              <Label htmlFor="a-name">Your name</Label>
              <Input id="a-name" name="name" required placeholder="Dr. Meenakshi Raghuvanshi" />
            </div>
            <div>
              <Label htmlFor="a-school">School name</Label>
              <Input id="a-school" name="school" required placeholder="Shri Vidya Niketan Public School" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="a-phone">WhatsApp number</Label>
                <Input id="a-phone" name="phone" required inputMode="numeric" placeholder="98260 12345" />
              </div>
              <div>
                <Label htmlFor="a-size">Students</Label>
                <Select id="a-size" name="size" className="w-full" defaultValue="500-1500">
                  <option value="<500">Under 500</option>
                  <option value="500-1500">500–1,500</option>
                  <option value="1500-3000">1,500–3,000</option>
                  <option value="3000+">3,000+</option>
                </Select>
              </div>
            </div>
            <div>
              <Label htmlFor="a-city">City</Label>
              <Input id="a-city" name="city" required placeholder="Indore" />
            </div>
            {error ? <p className="text-xs text-overdue">{error}</p> : null}
            <Button type="submit" className="w-full">
              Request audit slot
            </Button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
