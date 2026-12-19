"use client";

import * as React from "react";
import { BookOpen, CalendarDays, GraduationCap, Library, NotebookPen, Percent } from "lucide-react";
import { GlassKpi, KpiRow, Panel } from "@/components/shell/Glass";
import { useScrollToHash } from "@/components/shell/useHash";
import { Pill, Table } from "@/components/erp/ui";
import { useSchool } from "@/context/SchoolContext";
import { useSession } from "@/context/SessionContext";
import { DEMO_TODAY, classLabel } from "@/data/mockSchoolData";
import { BOOKS, RESULTS, SEED_LOANS, STUDENT_HOMEWORK, TIMETABLE, ddmmyyyy } from "@/data/erpData";
import { daysBetween } from "@/lib/utils";

const grade = (pct: number) => (pct >= 91 ? "A1" : pct >= 81 ? "A2" : pct >= 71 ? "B1" : pct >= 61 ? "B2" : pct >= 51 ? "C1" : pct >= 41 ? "C2" : "D");

export default function StudentPage() {
  useScrollToHash();
  const { user } = useSession();
  const { studentMap } = useSchool();
  // The student is fixed by the server session, never chosen in the browser.
  const me = user.studentId ? studentMap.get(user.studentId) : undefined;
  const total = RESULTS.reduce((a, r) => a + r.got, 0);
  const max = RESULTS.reduce((a, r) => a + r.max, 0);
  const pct = Math.round((total / max) * 1000) / 10;
  const myLoans = SEED_LOANS.filter((l) => l.student === (me?.name ?? user.name));

  return (
    <div className="space-y-4">
      <p className="text-[13px] text-slate-300">
        {me ? `${me.name} • Class ${classLabel(me.classLevel, me.section)} • Roll No. ${String(me.roll).padStart(2, "0")}` : user.name}
      </p>
      <KpiRow>
        <GlassKpi title="Attendance" value="94.2%" sub="This session" icon={Percent} tone="green" progress={0.942} />
        <GlassKpi title="Homework due" value={String(STUDENT_HOMEWORK.length)} sub="This week" icon={NotebookPen} tone="amber" />
        <GlassKpi title="Half-yearly" value={`${pct}%`} sub={`Grade ${grade(pct)}`} icon={GraduationCap} tone="violet" />
        <GlassKpi title="Library books" value={String(myLoans.length)} sub="With you now" icon={Library} tone="blue" />
      </KpiRow>

      <Panel id="timetable" title="Today's timetable" icon={CalendarDays}>
        <Table head={["Period", "Time", "Subject", "Teacher"]} minWidth={420}>
          {TIMETABLE.map((t) => (
            <tr key={t.time} className={t.subject === "Recess" ? "text-slate-500" : undefined}>
              <td className="font-mono">{t.period}</td>
              <td className="font-mono">{t.time}</td>
              <td>{t.subject}</td>
              <td>{t.teacher}</td>
            </tr>
          ))}
        </Table>
      </Panel>

      <Panel id="homework" title="Homework" icon={BookOpen}>
        <ul className="space-y-2 text-[13px]">
          {STUDENT_HOMEWORK.map((h) => {
            const d = daysBetween(DEMO_TODAY, h.due);
            return (
              <li key={h.task} className="flex flex-wrap items-start justify-between gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-2">
                <span className="min-w-0">
                  <span className="text-slate-100">{h.subject}</span>
                  <span className="block text-slate-300">{h.task}</span>
                </span>
                <Pill tone={d <= 2 ? "amber" : "grey"}>Due {ddmmyyyy(h.due)}</Pill>
              </li>
            );
          })}
        </ul>
      </Panel>

      <Panel id="results" title="Half-yearly results" icon={GraduationCap}>
        <Table head={["Subject", "Marks", "Grade"]} minWidth={360}>
          {RESULTS.map((r) => {
            const p = (r.got / r.max) * 100;
            return (
              <tr key={r.subject}>
                <td>{r.subject}</td>
                <td className="font-mono">
                  {r.got} / {r.max}
                </td>
                <td>
                  <Pill tone={p >= 81 ? "green" : p >= 61 ? "blue" : "amber"}>{grade(p)}</Pill>
                </td>
              </tr>
            );
          })}
          <tr>
            <td className="font-semibold">Total</td>
            <td className="font-mono font-semibold">
              {total} / {max}
            </td>
            <td>{pct}%</td>
          </tr>
        </Table>
      </Panel>

      <Panel id="library" title="My library books" icon={Library}>
        {myLoans.length ? (
          <Table head={["Book", "Due"]} minWidth={320}>
            {myLoans.map((l) => (
              <tr key={l.id}>
                <td>{BOOKS.find((b) => b.acc === l.acc)?.title}</td>
                <td>
                  <Pill tone={daysBetween(l.due, DEMO_TODAY) > 0 ? "red" : "grey"}>{ddmmyyyy(l.due)}</Pill>
                </td>
              </tr>
            ))}
          </Table>
        ) : (
          <p className="text-[13px] text-slate-400">No books issued.</p>
        )}
      </Panel>
    </div>
  );
}
