"use client";

import * as React from "react";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { GreetingPanel } from "@/components/gate/GreetingPanel";
import { useGateContext } from "@/components/gate/useGateContext";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, Label, Select } from "@/components/ui/primitives";
import { Switch } from "@/components/ui/radix";
import { useSchool } from "@/context/SchoolContext";
import { SCHOOL } from "@/data/mockSchoolData";
import type { SchoolSettings } from "@/data/types";

export function GateSettings() {
  const { state, updateSettings } = useSchool();
  const { ctx } = useGateContext();
  const s = state.settings;

  return (
    <div className="grid gap-4 xl:grid-cols-[1fr_1.1fr]">
      <Card className="self-start">
        <CardHeader title="Campus gate & greetings" description="Applies to the login gate for every parent and staff member of this school" />
        <div className="divide-y divide-line">
          <Row
            title="Festival & jayanti themes"
            sub="Banner, greeting and marigold / diya accents on festival days (Diwali, Ram Navami, Republic Day …)"
            checked={s.festivalThemes}
            onChange={(v) => updateSettings({ festivalThemes: v })}
          />
          <Row
            title="Daily thought on normal days"
            sub="A short verse from the Bhagavad Gita or Ramayan with a practical takeaway for students"
            checked={s.dailyThoughts}
            onChange={(v) => updateSettings({ dailyThoughts: v })}
          />
          <div className="px-4 py-3">
            <Label htmlFor="th-src">Thought source</Label>
            <Select
              id="th-src"
              className="w-full"
              value={s.thoughtSource}
              disabled={!s.dailyThoughts}
              onChange={(e) => updateSettings({ thoughtSource: e.target.value as SchoolSettings["thoughtSource"] })}
            >
              <option value="both">Bhagavad Gita & Ramayan (alternating)</option>
              <option value="gita">Bhagavad Gita only</option>
              <option value="ramayan">Ramayan & Ramcharitmanas only</option>
            </Select>
          </div>
        </div>
      </Card>
      <Card>
        <CardHeader
          title="Live preview"
          description="Exactly what the gate shows for the active date"
          action={
            <Button asChild size="sm" variant="secondary">
              <Link href="/">
                <ExternalLink /> Open gate
              </Link>
            </Button>
          }
        />
        <div className="p-4">
          <GreetingPanel ctx={ctx} schoolName={SCHOOL.name} />
        </div>
      </Card>
    </div>
  );
}

function Row({ title, sub, checked, onChange }: { title: string; sub: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4 px-4 py-3">
      <span>
        <span className="block text-[13px] font-medium">{title}</span>
        <span className="block text-xs text-ink-muted">{sub}</span>
      </span>
      <Switch checked={checked} onCheckedChange={onChange} aria-label={title} />
    </label>
  );
}
