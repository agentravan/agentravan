"use client";

import { Button } from "@/components/ui/button";
import { Badge, Card, CardHeader, Empty, Mono } from "@/components/ui/primitives";
import { useSchool } from "@/context/SchoolContext";
import { classLabel } from "@/data/mockSchoolData";
import { formatDate, formatINR, formatTime } from "@/lib/utils";

export function InstalmentRequests() {
  const { state, studentMap, decideInstalment, paidFor } = useSchool();
  const reqs = state.instalmentRequests;
  return (
    <Card>
      <CardHeader
        title="Instalment requests"
        description="From parents via the portal or the WhatsApp “PLAN” reply"
        action={reqs.some((r) => r.status === "pending") ? <Badge tone="due">{reqs.filter((r) => r.status === "pending").length} pending</Badge> : null}
      />
      {reqs.length === 0 ? (
        <Empty>No requests yet. Parents can ask for a 2-part plan from the Parent portal.</Empty>
      ) : (
        <ul className="divide-y divide-line">
          {reqs.map((r) => {
            const s = studentMap.get(r.studentId);
            if (!s) return null;
            const total = Math.round(s.annualFee * 0.25) - paidFor(s.id, r.quarter);
            return (
              <li key={r.id} className="px-4 py-3 text-[13px]">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium">{s.name}</span>
                  <span className="text-ink-muted">
                    {classLabel(s.classLevel, s.section)} · {r.quarter}
                  </span>
                  <Mono className="ml-auto text-ink-faint">{formatTime(r.requestedAt)}</Mono>
                </div>
                <p className="mt-1 text-ink-soft">
                  <Mono>{formatINR(r.firstAmount)}</Mono> by {formatDate(r.firstDue)} + balance by {formatDate(r.secondDue)}
                  {total > 0 ? (
                    <>
                      {" "}
                      · outstanding <Mono>{formatINR(total)}</Mono>
                    </>
                  ) : null}
                </p>
                <p className="mt-0.5 text-xs italic text-ink-muted">“{r.reason}”</p>
                <div className="mt-2 flex items-center gap-2">
                  {r.status === "pending" ? (
                    <>
                      <Button size="sm" variant="success" onClick={() => decideInstalment(r.id, true)}>
                        Approve plan
                      </Button>
                      <Button size="sm" variant="secondary" onClick={() => decideInstalment(r.id, false)}>
                        Decline
                      </Button>
                    </>
                  ) : (
                    <Badge tone={r.status === "approved" ? "paid" : "overdue"}>
                      {r.status === "approved" ? "Approved · reminders paused till first due" : "Declined"}
                    </Badge>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
