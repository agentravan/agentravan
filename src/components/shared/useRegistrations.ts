"use client";

import * as React from "react";
import { api } from "@/lib/api";
import type { AppRole } from "@/lib/security/rbac";

export interface Approval {
  by: string;
  name: string;
  role: AppRole;
  at: string;
}

export interface ReviewRequest {
  id: string;
  parentName: string;
  relation: string;
  mobile: string;
  studentName: string;
  classLevel: number;
  section: "A" | "B" | "C";
  admissionNo: string;
  submittedAt: string;
  status: "pending" | "approved" | "rejected" | "hold";
  approvals: { principal?: Approval; admin?: Approval };
  history: { at: string; by: string; action: string; note?: string }[];
  matchedStudentId: string | null;
  checks: { name: boolean; class: boolean; phoneOnFile: boolean };
  parentLoginId?: string;
  record: { name: string; classLevel: number; section: string; parentName: string } | null;
}

/** Server-backed review queue, refreshed every 15 s so Principal and Admin see each other's decisions. */
export function useRegistrations() {
  const [list, setList] = React.useState<ReviewRequest[] | null>(null);
  const [error, setError] = React.useState("");

  const refresh = React.useCallback(async () => {
    const r = await api<{ requests: ReviewRequest[] }>("/api/registrations");
    if (r.ok) {
      setList(r.data.requests);
      setError("");
    } else setError(r.data.error ?? "Could not load requests");
  }, []);

  React.useEffect(() => {
    void refresh();
    const t = window.setInterval(() => void refresh(), 15_000);
    return () => window.clearInterval(t);
  }, [refresh]);

  const decide = React.useCallback(
    async (id: string, decision: "approve" | "reject" | "hold") => {
      const r = await api<{ request: ReviewRequest }>(`/api/registrations/${encodeURIComponent(id)}/decision`, {
        body: { decision },
      });
      if (!r.ok) return r.data.error ?? "Could not save the decision";
      await refresh();
      return null;
    },
    [refresh],
  );

  return { list, error, refresh, decide, pending: (list ?? []).filter((r) => r.status === "pending" || r.status === "hold").length };
}
