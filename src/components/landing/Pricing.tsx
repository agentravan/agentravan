"use client";

import * as React from "react";
import Link from "next/link";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/radix";
import { cn } from "@/lib/utils";

const PLANS = [
  {
    name: "Fee Autopilot",
    annual: 15,
    monthly: 18,
    pitch: "Runs next to your current ERP. Zero switching.",
    features: [
      "CSV import of students & dues",
      "4-step WhatsApp + UPI reminder sequence",
      "Auto-receipts & Tally XML export",
      "Trustee defaulter dashboard",
      "Instalment requests from parents",
    ],
  },
  {
    name: "Core",
    annual: 25,
    monthly: 29,
    featured: true,
    pitch: "Fees plus the daily parent communication.",
    features: [
      "Everything in Fee Autopilot",
      "30-second offline teacher attendance",
      "Absence alerts to parents",
      "Circulars, homework & read receipts",
      "DPDP media-consent register",
    ],
  },
  {
    name: "Pro",
    annual: 35,
    monthly: 40,
    pitch: "Safety and owner control for larger campuses.",
    features: [
      "Everything in Core",
      "Trip-scoped bus tracking (driver app)",
      "OTP + photo gate-pass verification",
      "Private expense & leakage control",
      "Priority WhatsApp support desk",
    ],
  },
];

export function Pricing() {
  const [annual, setAnnual] = React.useState(true);
  return (
    <div>
      <div className="mb-6 flex items-center justify-center gap-3 text-sm">
        <span className={cn(!annual ? "text-ink" : "text-ink-muted")}>Billed monthly</span>
        <Switch checked={annual} onCheckedChange={setAnnual} aria-label="Annual prepaid billing" />
        <span className={cn(annual ? "text-ink" : "text-ink-muted")}>
          Annual prepaid <span className="ml-1 rounded bg-paid-50 px-1.5 py-0.5 text-2xs font-medium text-paid-700">save ~15%</span>
        </span>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        {PLANS.map((p) => (
          <div
            key={p.name}
            className={cn(
              "flex flex-col rounded-lg border bg-white p-5 shadow-card",
              p.featured ? "border-brand ring-1 ring-brand" : "border-line",
            )}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[15px] font-semibold">{p.name}</h3>
              {p.featured ? <span className="rounded bg-brand-50 px-1.5 py-0.5 text-2xs font-medium text-brand">Most schools</span> : null}
            </div>
            <p className="mt-1 text-[13px] text-ink-muted">{p.pitch}</p>
            <p className="mt-4 flex items-baseline gap-1">
              <span className="font-mono text-3xl font-semibold num">₹{annual ? p.annual : p.monthly}</span>
              <span className="text-[13px] text-ink-muted">/ student / month</span>
            </p>
            <p className="mt-1 font-mono text-2xs text-ink-faint num">
              {annual
                ? `₹${(p.annual * 12).toLocaleString("en-IN")} per student per year, billed in April`
                : "Billed monthly, cancel anytime"}
            </p>
            <ul className="mt-5 flex-1 space-y-2 text-[13px] text-ink-soft">
              {p.features.map((f) => (
                <li key={f} className="flex gap-2">
                  <Check className="mt-0.5 size-3.5 shrink-0 text-paid" /> {f}
                </li>
              ))}
            </ul>
            <Button asChild variant={p.featured ? "primary" : "secondary"} className="mt-5 w-full">
              <Link href="/">Try {p.name} in the demo</Link>
            </Button>
          </div>
        ))}
      </div>
      <p className="mt-4 text-center text-xs text-ink-muted">
        One-time setup & data migration: ₹10,000–25,000. WhatsApp utility messages included up to 12 per student per month.
      </p>
    </div>
  );
}
