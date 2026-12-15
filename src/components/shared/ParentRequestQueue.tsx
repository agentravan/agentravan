"use client";

import * as React from "react";
import { AlertTriangle, CheckCircle2, Clock3, PauseCircle, Phone, RefreshCw, UserCheck, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge, Card, CardHeader, Empty, Mono } from "@/components/ui/primitives";
import { useSession } from "@/context/SessionContext";
import { classLabel } from "@/data/mockSchoolData";
import { cn, formatDateTime, formatPhone } from "@/lib/utils";
import { useRegistrations, type ReviewRequest } from "./useRegistrations";

/**
 * Parent registration queue (server data). Dual control: a parent account is
 * created only after BOTH the Principal and the School Admin approve.
 */
export function ParentRequestQueue({ compact }: { compact?: boolean }) {
  const { list, error, refresh, decide, pending } = useRegistrations();
  const [showClosed, setShowClosed] = React.useState(true);
  const visible = (list ?? []).filter((r) => showClosed || r.status === "pending" || r.status === "hold");

  return (
    <Card>
      <CardHeader
        title="Parent registration requests"
        description="Principal + School Admin must both approve before a Parent ID is created"
        action={
          <>
            {pending ? <Badge tone="due">{pending} awaiting</Badge> : <Badge tone="paid">All clear</Badge>}
            <Button variant="ghost" size="sm" onClick={() => setShowClosed((v) => !v)}>
              {showClosed ? "Hide closed" : "Show closed"}
            </Button>
            <Button variant="ghost" size="icon" onClick={() => void refresh()} aria-label="Refresh requests">
              <RefreshCw />
            </Button>
          </>
        }
      />
      {error ? <p className="px-4 py-3 text-xs text-overdue">{error}</p> : null}
      {list === null ? (
        <Empty>Loading requests…</Empty>
      ) : visible.length === 0 ? (
        <Empty>No requests yet. New ones from the campus gate appear here.</Empty>
      ) : (
        <ul className="divide-y divide-line">
          {visible.map((r) => (
            <Row key={r.id} r={r} compact={compact} decide={decide} />
          ))}
        </ul>
      )}
    </Card>
  );
}

function Row({
  r,
  compact,
  decide,
}: {
  r: ReviewRequest;
  compact?: boolean;
  decide: (id: string, d: "approve" | "reject" | "hold") => Promise<string | null>;
}) {
  const { user } = useSession();
  const [busy, setBusy] = React.useState(false);
  const [err, setErr] = React.useState("");
  const iApproved = Object.values(r.approvals).some((a) => a?.by === user.id);
  const recordOk = Boolean(r.matchedStudentId && r.checks.name && r.checks.class);
  const flag = r.history.find((h) => h.action === "flag");

  const act = async (d: "approve" | "reject" | "hold") => {
    setBusy(true);
    setErr((await decide(r.id, d)) ?? "");
    setBusy(false);
  };

  return (
    <li className="px-4 py-3 text-[13px] animate-slide-up">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-medium">{r.parentName}</span>
        <span className="text-ink-muted">({r.relation}) for</span>
        <span className="font-medium">{r.studentName}</span>
        <span className="text-ink-muted">· {classLabel(r.classLevel, r.section)}</span>
        <Mono className="ml-auto text-2xs text-ink-faint">
          {r.id} · {formatDateTime(r.submittedAt)}
        </Mono>
      </div>
      <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-soft">
        <span className="flex items-center gap-1">
          <Phone className="size-3 text-ink-faint" /> <Mono>{formatPhone(r.mobile)}</Mono>
          {r.matchedStudentId ? (
            <Badge tone={r.checks.phoneOnFile ? "paid" : "due"}>{r.checks.phoneOnFile ? "on file" : "new number"}</Badge>
          ) : null}
        </span>
        <span>
          Admission <Mono>{r.admissionNo}</Mono>
        </span>
      </div>

      {r.record ? (
        <div className="mt-2 flex flex-wrap items-center gap-1.5 rounded-md bg-slate-50 px-2.5 py-1.5 text-xs">
          <UserCheck className="size-3.5 text-paid" />
          <span>
            School record: <b>{r.record.name}</b>, {classLabel(r.record.classLevel, r.record.section)} · parent on file{" "}
            {r.record.parentName}
          </span>
          <span className="ml-auto flex gap-1">
            <Badge tone={r.checks.name ? "paid" : "overdue"}>name {r.checks.name ? "✓" : "✗"}</Badge>
            <Badge tone={r.checks.class ? "paid" : "overdue"}>class {r.checks.class ? "✓" : "✗"}</Badge>
          </span>
        </div>
      ) : (
        <p className="mt-2 flex items-center gap-1.5 rounded-md bg-overdue-50 px-2.5 py-1.5 text-xs text-overdue-700">
          <AlertTriangle className="size-3.5" /> No student with this admission no. Call the parent before deciding.
        </p>
      )}
      {flag ? <p className="mt-1.5 text-xs text-due">Flag: {flag.note}</p> : null}

      <div className={cn("mt-2 grid gap-1.5 text-xs", compact ? "grid-cols-1" : "sm:grid-cols-2")}>
        <Slot label="Principal" a={r.approvals.principal} />
        <Slot label="School Admin" a={r.approvals.admin} />
      </div>

      <div className="mt-2.5 flex flex-wrap items-center gap-2">
        {r.status === "approved" ? (
          <Badge tone="paid">
            <CheckCircle2 className="size-3" /> Parent ID <Mono>{r.parentLoginId}</Mono> created · parent activates by OTP
          </Badge>
        ) : r.status === "rejected" ? (
          <Badge tone="overdue">
            <XCircle className="size-3" /> Rejected
          </Badge>
        ) : (
          <>
            <Button size="sm" variant="success" disabled={busy || !recordOk || iApproved} onClick={() => act("approve")}>
              <UserCheck /> {r.approvals.principal || r.approvals.admin ? "Approve & Create Parent ID" : "Approve"}
            </Button>
            {r.status === "hold" ? (
              <Badge tone="due">
                <PauseCircle className="size-3" /> On hold
              </Badge>
            ) : (
              <Button size="sm" variant="secondary" disabled={busy} onClick={() => act("hold")}>
                <PauseCircle /> Hold
              </Button>
            )}
            <Button
              size="sm"
              variant="ghost"
              disabled={busy}
              className="text-overdue hover:bg-overdue-50 hover:text-overdue"
              onClick={() => act("reject")}
            >
              <XCircle /> Reject
            </Button>
            {iApproved ? <span className="text-2xs text-ink-muted">You approved. A second approver is required.</span> : null}
            {!recordOk ? <span className="text-2xs text-overdue">Details must match school records to approve.</span> : null}
          </>
        )}
      </div>
      {err ? <p className="mt-1.5 text-xs text-overdue">{err}</p> : null}
    </li>
  );
}

function Slot({ label, a }: { label: string; a?: { name: string } }) {
  return (
    <span
      className={cn(
        "flex items-center gap-1.5 rounded border px-2 py-1",
        a ? "border-paid-100 bg-paid-50 text-paid-700" : "border-line text-ink-muted",
      )}
    >
      {a ? <CheckCircle2 className="size-3.5" /> : <Clock3 className="size-3.5" />}
      {label}: {a ? `approved by ${a.name}` : "pending"}
    </span>
  );
}
