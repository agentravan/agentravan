import type { ConsentRecord, Student } from "@/data/types";

export interface DpdpCheck {
  label: string;
  ok: boolean;
  weight: number;
  detail: string;
}

/** Simple, explainable readiness score. Not a legal certification. */
export function dpdpChecks(students: Student[], consentFor: (id: string) => ConsentRecord): DpdpCheck[] {
  const recorded = students.filter((s) => consentFor(s.id).verifiedVia !== "—").length;
  const coverage = students.length ? recorded / students.length : 0;
  return [
    {
      label: "Media consent recorded",
      ok: coverage >= 0.95,
      weight: 30,
      detail: `${Math.round(coverage * 100)}% of students have a recorded parent decision (target 95%+)`,
    },
    { label: "Data Processing Agreement signed", ok: true, weight: 20, detail: "DPA v2.1 signed 02 Apr 2026" },
    { label: "Data hosted in India, encrypted", ok: true, weight: 15, detail: "AWS ap-south-1, AES-256 at rest" },
    { label: "Bus location auto-deleted (30 days)", ok: true, weight: 15, detail: "Trip-scoped capture only" },
    { label: "Breach runbook & 72-hour drill", ok: true, weight: 10, detail: "Last drill 18 Nov 2026" },
    {
      label: "Grievance officer named on website",
      ok: false,
      weight: 10,
      detail: "Add name and email to the school website footer",
    },
  ];
}

export function dpdpScore(checks: DpdpCheck[], coverage: number): number {
  return Math.round(
    checks.reduce((sum, c) => {
      if (c.label === "Media consent recorded") return sum + c.weight * Math.min(1, coverage / 0.95);
      return sum + (c.ok ? c.weight : 0);
    }, 0),
  );
}
