"use client";

import * as React from "react";
import { CheckCircle2, Link2, Phone, Send, Unplug, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Badge,
  Card,
  CardHeader,
  Input,
  Label,
} from "@/components/ui/primitives";
import { useSchool } from "@/context/SchoolContext";
import { useSession } from "@/context/SessionContext";
import { AiCallTester } from "./AiCallTester";
import { api } from "@/lib/api";
import { classLabel } from "@/data/mockSchoolData";
import { formatDateTime, formatINR } from "@/lib/utils";

interface HookRow {
  event: string;
  label: string;
  connected: boolean;
  enabled: boolean;
  url: string;
  lastStatus: number | null;
  lastSentAt: string | null;
}

const HELP: Record<string, string> = {
  fee_defaulter:
    "WhatsApp + SMS fee reminder to each parent with the amount due.",
  fee_paid: "Receipt message after a payment.",
  attendance_absent: "Message to parents when a child is marked absent.",
  admission_enquiry: "New enquiry from the gate's registration form.",
  gate_pass_issued: "Note to the guardian when a gate pass is issued.",
  voice_call_reminder:
    "Hands defaulters to an AI calling tool (via Pabbly) for a polite Hindi reminder call.",
};

/** Automations: connect Pabbly Connect webhooks and send fee-recovery batches. */
export function PabblyHub() {
  const { user } = useSession();
  const canEdit = user.role === "admin" || user.role === "superadmin";
  const [rows, setRows] = React.useState<HookRow[] | null>(null);
  const [drafts, setDrafts] = React.useState<Record<string, string>>({});
  const [note, setNote] = React.useState<{
    tone: "ok" | "err";
    text: string;
  } | null>(null);
  const [busy, setBusy] = React.useState("");

  const load = React.useCallback(async () => {
    const r = await api<{ events: HookRow[] }>("/api/integrations/pabbly");
    if (r.ok) setRows(r.data.events);
    else
      setNote({
        tone: "err",
        text: r.data.error ?? "Could not load automations",
      });
  }, []);
  React.useEffect(() => {
    void load();
  }, [load]);

  async function call(path: string, body: unknown, ok: string) {
    setBusy(path + JSON.stringify(body));
    setNote(null);
    const r = await api<{ status?: number; sent?: number }>(path, { body });
    setBusy("");
    if (r.ok)
      setNote({
        tone: "ok",
        text: ok + (r.data.status ? ` (Pabbly answered ${r.data.status})` : ""),
      });
    else setNote({ tone: "err", text: r.data.error ?? `Failed (${r.status})` });
    void load();
    return r.ok;
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader
          title="Automations (Pabbly Connect)"
          description="Paste a webhook URL from a Pabbly workflow for each event. VidyaFlow sends the data; Pabbly sends the WhatsApp, SMS or call."
        />
        <div className="divide-y divide-white/5">
          {rows === null ? (
            <p className="p-4 text-sm text-slate-400">Loading…</p>
          ) : null}
          {rows?.map((r) => (
            <div
              key={r.event}
              className="grid gap-3 p-4 lg:grid-cols-[1fr_1.4fr]"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-medium text-slate-100">{r.label}</p>
                  {r.connected ? (
                    <Badge tone={r.enabled ? "paid" : "neutral"}>
                      {r.enabled ? "On" : "Paused"}
                    </Badge>
                  ) : (
                    <Badge tone="neutral">Not connected</Badge>
                  )}
                </div>
                <p className="mt-1 text-[12px] text-slate-400">
                  {HELP[r.event]}
                </p>
                {r.connected ? (
                  <p className="mt-1 break-all font-mono text-[11px] text-slate-500">
                    {r.url}
                    {r.lastSentAt
                      ? ` · last send ${formatDateTime(r.lastSentAt)} (${r.lastStatus || "no answer"})`
                      : ""}
                  </p>
                ) : null}
              </div>
              {canEdit ? (
                <div className="flex min-w-0 flex-wrap items-end gap-2">
                  <div className="min-w-0 flex-1 basis-56">
                    <Label htmlFor={`hook-${r.event}`}>
                      {r.connected ? "Replace webhook URL" : "Webhook URL"}
                    </Label>
                    <Input
                      id={`hook-${r.event}`}
                      placeholder="https://connect.pabbly.com/workflow/sendwebhookdata/…"
                      value={drafts[r.event] ?? ""}
                      onChange={(e) =>
                        setDrafts((d) => ({ ...d, [r.event]: e.target.value }))
                      }
                      className="font-mono text-[12px]"
                    />
                  </div>
                  <Button
                    size="sm"
                    disabled={!drafts[r.event] || Boolean(busy)}
                    onClick={async () => {
                      if (
                        await call(
                          "/api/integrations/pabbly",
                          {
                            event: r.event,
                            action: "save",
                            url: drafts[r.event],
                          },
                          "Webhook saved",
                        )
                      )
                        setDrafts((d) => ({ ...d, [r.event]: "" }));
                    }}
                  >
                    <Link2 /> Save
                  </Button>
                  {r.connected ? (
                    <>
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={Boolean(busy)}
                        onClick={() =>
                          void call(
                            "/api/integrations/pabbly/test",
                            { event: r.event },
                            "Test ping sent",
                          )
                        }
                      >
                        <Zap /> Test ping
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={Boolean(busy)}
                        onClick={() =>
                          void call(
                            "/api/integrations/pabbly",
                            {
                              event: r.event,
                              action: r.enabled ? "disable" : "enable",
                            },
                            r.enabled ? "Paused" : "Switched on",
                          )
                        }
                      >
                        {r.enabled ? <Unplug /> : <CheckCircle2 />}{" "}
                        {r.enabled ? "Pause" : "Switch on"}
                      </Button>
                    </>
                  ) : null}
                </div>
              ) : (
                <p className="text-[12px] text-slate-400">
                  The School Admin manages these connections.
                </p>
              )}
            </div>
          ))}
        </div>
        {note ? (
          <p
            className={`mx-4 mb-4 rounded-md px-3 py-2 text-xs ${note.tone === "ok" ? "bg-paid-50 text-paid-700" : "bg-overdue-50 text-overdue-700"}`}
            role="status"
          >
            {note.text}
          </p>
        ) : null}
      </Card>
      <AiCallTester
        connected={Boolean(
          rows?.find(
            (r) =>
              r.event === "voice_call_reminder" && r.connected && r.enabled,
          ),
        )}
      />
      <FeeRecovery onSend={call} busy={Boolean(busy)} />
    </div>
  );
}

function FeeRecovery({
  onSend,
  busy,
}: {
  onSend: (path: string, body: unknown, ok: string) => Promise<boolean>;
  busy: boolean;
}) {
  const { students, feeStatus } = useSchool();
  const top = React.useMemo(() => {
    const list: {
      id: string;
      name: string;
      cls: string;
      amount: number;
      days: number;
    }[] = [];
    for (const s of students) {
      const st = feeStatus(s);
      if (st.kind === "overdue")
        list.push({
          id: s.id,
          name: s.name,
          cls: classLabel(s.classLevel, s.section),
          amount: st.amount,
          days: st.days,
        });
    }
    return list
      .sort((a, b) => b.days - a.days || b.amount - a.amount)
      .slice(0, 25);
  }, [students, feeStatus]);
  const total = top.reduce((a, r) => a + r.amount, 0);
  const items = top.map((r) => ({
    studentId: r.id,
    amount: r.amount,
    daysOverdue: r.days,
  }));

  return (
    <Card>
      <CardHeader
        title="Fee recovery"
        description={`${top.length} longest-overdue students, ${formatINR(total)} due. Phone numbers go to the demo phone only.`}
      />
      <div className="flex flex-wrap gap-2 px-4 pb-3">
        <Button
          size="sm"
          disabled={busy || !top.length}
          onClick={() =>
            void onSend(
              "/api/integrations/pabbly/send",
              { mode: "message", items },
              `${top.length} reminders sent to Pabbly`,
            )
          }
        >
          <Send /> WhatsApp + SMS
        </Button>
        <Button
          size="sm"
          variant="secondary"
          disabled={busy || !top.length}
          onClick={() =>
            void onSend(
              "/api/integrations/pabbly/send",
              { mode: "voice", items },
              `${top.length} AI call jobs sent to Pabbly`,
            )
          }
        >
          <Phone /> AI voice call
        </Button>
      </div>
      <div className="max-h-72 overflow-auto px-4 pb-4">
        <table className="w-full text-left text-[12px]">
          <thead className="text-slate-400">
            <tr>
              <th className="py-1.5 font-normal">Student</th>
              <th className="py-1.5 font-normal">Class</th>
              <th className="py-1.5 text-right font-normal">Due</th>
              <th className="py-1.5 text-right font-normal">Days late</th>
            </tr>
          </thead>
          <tbody className="text-slate-200">
            {top.map((r) => (
              <tr key={r.id} className="border-t border-white/5">
                <td className="py-1.5">{r.name}</td>
                <td className="py-1.5">{r.cls}</td>
                <td className="py-1.5 text-right font-mono">
                  {formatINR(r.amount)}
                </td>
                <td className="py-1.5 text-right font-mono">{r.days}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
