"use client";

import * as React from "react";
import { Camera, CameraOff, Download, Search, Send } from "lucide-react";
import { Kpi, KpiStrip } from "@/components/shared/Kpi";
import { Button } from "@/components/ui/button";
import { Badge, Card, CardHeader, Empty, Input, Mono, Select } from "@/components/ui/primitives";
import { useSchool } from "@/context/SchoolContext";
import { CLASS_ROMAN, classLabel } from "@/data/mockSchoolData";
import { downloadBlob, formatDate } from "@/lib/utils";

export function ConsentRegister() {
  const { students, consentFor } = useSchool();
  const [q, setQ] = React.useState("");
  const [cls, setCls] = React.useState("8");
  const [filter, setFilter] = React.useState<"all" | "granted" | "restricted" | "missing">("all");
  const [requested, setRequested] = React.useState<number | null>(null);

  const stats = React.useMemo(() => {
    let granted = 0;
    let restricted = 0;
    let missing = 0;
    for (const s of students) {
      const c = consentFor(s.id);
      if (c.verifiedVia === "—") missing++;
      else if (c.media) granted++;
      else restricted++;
    }
    return { granted, restricted, missing };
  }, [students, consentFor]);

  const rows = React.useMemo(() => {
    const needle = q.trim().toLowerCase();
    return students.filter((s) => {
      if (cls !== "all" && String(s.classLevel) !== cls) return false;
      const c = consentFor(s.id);
      if (filter === "granted" && !(c.media && c.verifiedVia !== "—")) return false;
      if (filter === "restricted" && !(c.verifiedVia !== "—" && !c.media)) return false;
      if (filter === "missing" && c.verifiedVia !== "—") return false;
      return !needle || s.name.toLowerCase().includes(needle) || s.id.toLowerCase().includes(needle);
    });
  }, [students, consentFor, q, cls, filter]);

  // Neutralise spreadsheet formula injection (=, +, -, @) and quote every cell.
  const cell = (v: string) => `"${(/^[=+\-@\t\r]/.test(v) ? `'${v}` : v).replace(/"/g, '""')}"`;
  const exportCsv = () => {
    const head = "admission_no,student,class,media_consent,verified_via,updated_at\n";
    const body = rows
      .map((s) => {
        const c = consentFor(s.id);
        return [s.id, s.name, classLabel(s.classLevel, s.section), c.verifiedVia === "—" ? "not recorded" : c.media ? "granted" : "restricted", c.verifiedVia, c.updatedAt]
          .map(cell)
          .join(",");
      })
      .join("\n");
    downloadBlob(head + body, `consent-register-${cls === "all" ? "all" : `class-${CLASS_ROMAN[Number(cls)]}`}.csv`, "text/csv");
  };

  return (
    <div className="space-y-4">
      <KpiStrip cols={4}>
        <Kpi label="Photo / event consent granted" value={stats.granted.toLocaleString("en-IN")} tone="paid" />
        <Kpi label="Restricted (do not publish)" value={stats.restricted.toLocaleString("en-IN")} tone="overdue" />
        <Kpi label="Not recorded" value={stats.missing.toLocaleString("en-IN")} sub="Treat as restricted" />
        <Kpi
          label="Coverage"
          value={`${(((stats.granted + stats.restricted) / students.length) * 100).toFixed(1)}%`}
          tone="brand"
          sub="Target 95%+ before Annual Day"
        />
      </KpiStrip>
      <Card>
        <CardHeader
          title="DPDP media-consent register"
          description="Check before posting any photo on social media, the website or brochures. Parents change consent via OTP."
          action={
            <div className="flex gap-2">
              <Button variant="secondary" size="sm" onClick={exportCsv}>
                <Download /> Export CSV
              </Button>
              <Button size="sm" onClick={() => setRequested(stats.missing)} disabled={!stats.missing}>
                <Send /> Request from {stats.missing} parents
              </Button>
            </div>
          }
        />
        {requested !== null ? (
          <p className="border-b border-line bg-paid-50 px-4 py-2 text-[13px] text-paid-700">
            OTP consent request sent on WhatsApp to {requested} parents (Meta cost ₹{(requested * 0.145).toFixed(2)}). Each parent&apos;s answer updates this register.
          </p>
        ) : null}
        <div className="flex flex-wrap gap-2 border-b border-line px-4 py-2.5">
          <div className="relative min-w-[200px] flex-1">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-ink-faint" />
            <Input placeholder="Search student or admission no." className="pl-8" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <Select value={cls} onChange={(e) => setCls(e.target.value)} aria-label="Class">
            <option value="all">All classes</option>
            {CLASS_ROMAN.slice(1).map((c, i) => (
              <option key={c} value={String(i + 1)}>
                Class {c}
              </option>
            ))}
          </Select>
          <Select value={filter} onChange={(e) => setFilter(e.target.value as typeof filter)} aria-label="Consent filter">
            <option value="all">All</option>
            <option value="granted">Granted</option>
            <option value="restricted">Restricted</option>
            <option value="missing">Not recorded</option>
          </Select>
        </div>
        <div className="max-h-[480px] overflow-auto scrollbar-thin">
          <table className="w-full min-w-[620px] text-[13px]">
            <thead className="sticky top-0 bg-slate-50">
              <tr className="text-left text-xs text-ink-muted">
                <th className="px-4 py-2 font-medium">Student</th>
                <th className="px-2 py-2 font-medium">Class</th>
                <th className="px-2 py-2 font-medium">Photos & events</th>
                <th className="px-2 py-2 font-medium">Verified via</th>
                <th className="px-4 py-2 font-medium">Last updated</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={5}>
                    <Empty>No students match.</Empty>
                  </td>
                </tr>
              ) : (
                rows.slice(0, 200).map((s) => {
                  const c = consentFor(s.id);
                  return (
                    <tr key={s.id} className="border-t border-line">
                      <td className="px-4 py-2">
                        <div className="font-medium">{s.name}</div>
                        <Mono className="text-ink-muted">{s.id}</Mono>
                      </td>
                      <td className="px-2 py-2">{classLabel(s.classLevel, s.section)}</td>
                      <td className="px-2 py-2">
                        {c.verifiedVia === "—" ? (
                          <Badge tone="neutral">Not recorded</Badge>
                        ) : c.media ? (
                          <Badge tone="paid">
                            <Camera className="size-3" /> Allowed
                          </Badge>
                        ) : (
                          <Badge tone="overdue">
                            <CameraOff className="size-3" /> Restricted
                          </Badge>
                        )}
                      </td>
                      <td className="px-2 py-2 text-ink-soft">{c.verifiedVia}</td>
                      <td className="px-4 py-2">
                        <Mono className="text-ink-muted">{formatDate(c.updatedAt)}</Mono>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
          {rows.length > 200 ? (
            <p className="border-t border-line px-4 py-2 text-2xs text-ink-muted">Showing 200 of {rows.length}. Filter by class to narrow.</p>
          ) : null}
        </div>
      </Card>
    </div>
  );
}
