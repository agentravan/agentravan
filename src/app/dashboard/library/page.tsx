"use client";

import * as React from "react";
import { AlertTriangle, BookCheck, BookOpen, Download, Library, Undo2 } from "lucide-react";
import { GlassButton, GlassKpi, KpiRow, Panel } from "@/components/shell/Glass";
import { useScrollToHash } from "@/components/shell/useHash";
import { usePerms } from "@/components/shared/usePerms";
import { useDemoState } from "@/components/shared/useDemoState";
import { Field, Pill, Table, inputCls } from "@/components/erp/ui";
import { DEMO_TODAY } from "@/data/mockSchoolData";
import { BOOKS, FINE_PER_DAY, SEED_LOANS, ddmmyyyy, type Loan } from "@/data/erpData";
import { daysBetween, downloadBlob, formatINR } from "@/lib/utils";

const title = (acc: string) => BOOKS.find((b) => b.acc === acc)?.title ?? acc;

export default function LibraryPage() {
  useScrollToHash();
  const { can } = usePerms();
  const [loans, setLoans] = useDemoState<Loan[]>("library.loans", SEED_LOANS);
  const [msg, setMsg] = React.useState("");
  const late = loans.map((l) => ({ ...l, days: Math.max(0, daysBetween(l.due, DEMO_TODAY)) })).filter((l) => l.days > 0);
  const fines = late.reduce((a, l) => a + l.days * FINE_PER_DAY, 0);

  function issue(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const acc = String(f.get("acc"));
    const student = String(f.get("student") ?? "").trim();
    if (!student) return;
    const due = new Date(DEMO_TODAY);
    due.setDate(due.getDate() + 14);
    setLoans((l) => [{ id: `L-${556 + l.length}`, acc, student, cls: String(f.get("cls") ?? ""), issued: DEMO_TODAY, due: due.toISOString().slice(0, 10) }, ...l]);
    setMsg(`Issued "${title(acc)}" to ${student}. Due ${ddmmyyyy(due.toISOString())}.`);
    e.currentTarget.reset();
  }

  function exportCsv() {
    const esc = (v: string) => `"${v.replace(/"/g, '""').replace(/^[=+\-@]/, "'$&")}"`;
    const rows = [["Accession", "Title", "Student", "Class", "Due", "Days late", "Fine (INR)"], ...late.map((l) => [l.acc, title(l.acc), l.student, l.cls, ddmmyyyy(l.due), String(l.days), String(l.days * FINE_PER_DAY)])];
    downloadBlob(rows.map((r) => r.map(esc).join(",")).join("\n"), "library-overdue.csv", "text/csv");
  }

  return (
    <div className="space-y-4">
      <KpiRow>
        <GlassKpi title="Titles" value={String(BOOKS.length)} sub={`${BOOKS.reduce((a, b) => a + b.copies, 0)} copies`} icon={Library} tone="blue" />
        <GlassKpi title="Books issued" value={String(loans.length)} sub="Currently out" icon={BookOpen} tone="violet" />
        <GlassKpi title="Overdue" value={String(late.length)} sub="Past due date" icon={AlertTriangle} tone="red" />
        <GlassKpi title="Fines pending" value={formatINR(fines)} sub={`₹${FINE_PER_DAY} per day`} icon={BookCheck} tone="amber" />
      </KpiRow>

      <Panel id="issue" title="Issue & return" icon={BookOpen}>
        {can("library", "create") ? (
          <form onSubmit={issue} className="mb-4 grid gap-2 sm:grid-cols-[1.4fr_1fr_0.6fr_auto] sm:items-end">
            <Field label="Book">
              <select name="acc" className={inputCls}>
                {BOOKS.map((b) => (
                  <option key={b.acc} value={b.acc} className="bg-[#0F172A]">
                    {b.title} ({b.acc})
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Student">
              <input name="student" required className={inputCls} placeholder="Student name" />
            </Field>
            <Field label="Class">
              <input name="cls" className={inputCls} placeholder="VIII-B" />
            </Field>
            <GlassButton type="submit" tone="gold">
              <BookCheck /> Issue (14 days)
            </GlassButton>
          </form>
        ) : null}
        {msg ? <p className="mb-3 text-[12px] text-emerald-200">{msg}</p> : null}
        <Table head={["Loan", "Book", "Student", "Issued", "Due", ""]} minWidth={600}>
          {loans.map((l) => (
            <tr key={l.id}>
              <td className="font-mono">{l.id}</td>
              <td>{title(l.acc)}</td>
              <td>
                {l.student} <span className="text-slate-500">{l.cls}</span>
              </td>
              <td className="font-mono">{ddmmyyyy(l.issued)}</td>
              <td className="font-mono">{ddmmyyyy(l.due)}</td>
              <td>
                {can("library", "edit") ? (
                  <GlassButton onClick={() => setLoans((all) => all.filter((x) => x.id !== l.id))}>
                    <Undo2 /> Return
                  </GlassButton>
                ) : null}
              </td>
            </tr>
          ))}
        </Table>
      </Panel>

      <Panel id="catalogue" title="Catalogue" icon={Library}>
        <Table head={["Accession", "Title", "Author", "Shelf", "Available"]}>
          {BOOKS.map((b) => {
            const avail = b.copies - b.out;
            return (
              <tr key={b.acc}>
                <td className="font-mono">{b.acc}</td>
                <td>{b.title}</td>
                <td>{b.author}</td>
                <td className="font-mono">{b.shelf}</td>
                <td>
                  <Pill tone={avail ? "green" : "red"}>
                    {avail} of {b.copies}
                  </Pill>
                </td>
              </tr>
            );
          })}
        </Table>
      </Panel>

      <Panel
        id="overdue"
        title="Overdue & fines"
        icon={AlertTriangle}
        action={
          can("library", "export") || can("reports", "export") ? (
            <GlassButton onClick={exportCsv} disabled={!late.length}>
              <Download /> Export CSV
            </GlassButton>
          ) : null
        }
      >
        {late.length ? (
          <Table head={["Book", "Student", "Due", "Days late", "Fine"]}>
            {late.map((l) => (
              <tr key={l.id}>
                <td>{title(l.acc)}</td>
                <td>{l.student}</td>
                <td className="font-mono">{ddmmyyyy(l.due)}</td>
                <td className="font-mono">{l.days}</td>
                <td className="font-mono">{formatINR(l.days * FINE_PER_DAY)}</td>
              </tr>
            ))}
          </Table>
        ) : (
          <p className="text-[13px] text-slate-400">No overdue books.</p>
        )}
      </Panel>
    </div>
  );
}
