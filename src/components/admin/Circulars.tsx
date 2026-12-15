"use client";

import * as React from "react";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge, Card, CardHeader, Input, Label, Mono, Select, Textarea } from "@/components/ui/primitives";
import { useSchool } from "@/context/SchoolContext";
import type { Circular } from "@/data/types";
import { formatDateTime } from "@/lib/utils";

const PRESETS: Record<Circular["kind"], { title: string; body: string }> = {
  PTM: {
    title: "PTM – Class VIII results discussion",
    body: "PTM for Class VIII on Saturday, 19 Dec 2026, 9:00 AM–12:00 PM in respective classrooms. Please bring the almanac.",
  },
  Event: {
    title: "Annual Day 2026 – parent passes",
    body: "Annual Day on 9 Jan 2027, 5:30 PM at Brilliant Convention Centre. Two passes per family will be sent home on 4 Jan.",
  },
  Holiday: {
    title: "Holiday: Christmas, 25 Dec 2026",
    body: "School and bus services remain closed on Friday, 25 Dec 2026 (winter break begins).",
  },
  Exam: {
    title: "Periodic Test 3 date sheet",
    body: "PT-3 for Classes VI–X runs 18–23 Jan 2027. Date sheet is attached on the parent portal.",
  },
  General: { title: "", body: "" },
};

export function Circulars() {
  const { state, sendCircular } = useSchool();
  const [kind, setKind] = React.useState<Circular["kind"]>("PTM");
  const [title, setTitle] = React.useState(PRESETS.PTM.title);
  const [body, setBody] = React.useState(PRESETS.PTM.body);
  const [audience, setAudience] = React.useState("All parents");
  const [sent, setSent] = React.useState(false);

  return (
    <div className="grid gap-4 xl:grid-cols-[1fr_1.25fr]">
      <Card className="self-start">
        <CardHeader title="New circular / event reminder" description="Sent as a WhatsApp Utility template + app push" />
        <form
          className="space-y-3 p-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!title.trim() || !body.trim()) return;
            sendCircular({ kind, title: title.trim(), body: body.trim(), audience });
            setSent(true);
            window.setTimeout(() => setSent(false), 2500);
          }}
        >
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="c-kind">Type</Label>
              <Select
                id="c-kind"
                className="w-full"
                value={kind}
                onChange={(e) => {
                  const k = e.target.value as Circular["kind"];
                  setKind(k);
                  setTitle(PRESETS[k].title);
                  setBody(PRESETS[k].body);
                }}
              >
                <option value="PTM">PTM</option>
                <option value="Event">Event</option>
                <option value="Holiday">Holiday</option>
                <option value="Exam">Exam</option>
                <option value="General">General</option>
              </Select>
            </div>
            <div>
              <Label htmlFor="c-aud">Audience</Label>
              <Select id="c-aud" className="w-full" value={audience} onChange={(e) => setAudience(e.target.value)}>
                <option>All parents</option>
                <option>Class VIII-B parents</option>
                <option>Classes VI–X parents</option>
                <option>Bus users</option>
              </Select>
            </div>
          </div>
          <div>
            <Label htmlFor="c-title">Title</Label>
            <Input id="c-title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} required />
          </div>
          <div>
            <Label htmlFor="c-body">Message</Label>
            <Textarea id="c-body" rows={4} value={body} onChange={(e) => setBody(e.target.value)} maxLength={600} required />
            <p className="mt-1 text-right font-mono text-2xs text-ink-faint num">{body.length}/600</p>
          </div>
          <Button type="submit" className="w-full" disabled={!title.trim() || !body.trim()}>
            <Send /> {sent ? "Sent ✓" : "Send circular"}
          </Button>
        </form>
      </Card>

      <Card>
        <CardHeader title="Sent circulars" description="Delivery and read receipts from WhatsApp" />
        <ul className="divide-y divide-line">
          {state.circulars.map((c) => (
            <li key={c.id} className="px-4 py-3 animate-slide-up">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={c.kind === "Holiday" ? "due" : c.kind === "PTM" ? "brand" : "neutral"}>{c.kind}</Badge>
                <span className="text-[13px] font-medium">{c.title}</span>
                <Mono className="ml-auto text-ink-faint">{formatDateTime(c.sentAt)}</Mono>
              </div>
              <p className="mt-1 text-[13px] text-ink-soft">{c.body}</p>
              <div className="mt-2 flex items-center gap-3 text-2xs text-ink-muted">
                <span>{c.audience}</span>
                <div className="flex flex-1 items-center gap-2">
                  <div className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                    <div className="absolute inset-y-0 left-0 bg-brand-100" style={{ width: `${(c.delivered / c.total) * 100}%` }} />
                    <div className="absolute inset-y-0 left-0 bg-brand transition-all duration-700" style={{ width: `${(c.read / c.total) * 100}%` }} />
                  </div>
                  <Mono className="whitespace-nowrap">
                    {c.delivered}/{c.total} delivered · {Math.round((c.read / c.total) * 100)}% read
                  </Mono>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
