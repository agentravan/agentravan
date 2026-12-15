"use client";

import * as React from "react";
import { CheckCircle2, Download, FileText, UploadCloud, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge, Mono } from "@/components/ui/primitives";
import { Dialog, DialogContent } from "@/components/ui/radix";
import { useSchool } from "@/context/SchoolContext";
import { CLASS_ROMAN, SCHOOL_TEMPLATES } from "@/data/mockSchoolData";
import type { Concession, Student } from "@/data/types";
import { cn, downloadBlob, formatINR } from "@/lib/utils";

const CONCESSIONS: Concession[] = ["None", "Sibling 10%", "Staff Ward 50%", "Merit 15%", "RTE 25% Quota"];
const REQUIRED = ["admission_no", "student_name", "class", "section", "parent_name", "parent_phone", "annual_fee"];

interface ParsedRow {
  line: number;
  raw: Record<string, string>;
  student: Student | null;
  errors: string[];
}

function parseCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]!;
    if (ch === '"') {
      if (quoted && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else quoted = !quoted;
    } else if (ch === "," && !quoted) {
      out.push(cur.trim());
      cur = "";
    } else cur += ch;
  }
  out.push(cur.trim());
  return out;
}

function parseCsv(text: string, existingIds: Set<string>): { rows: ParsedRow[]; headerError: string | null } {
  const lines = text.replace(/^﻿/, "").split(/\r?\n/).filter((l) => l.trim());
  if (lines.length < 2) return { rows: [], headerError: "File needs a header row and at least one student." };
  const header = parseCsvLine(lines[0]!).map((h) => h.toLowerCase().replace(/\s+/g, "_"));
  const missing = REQUIRED.filter((r) => !header.includes(r));
  if (missing.length) return { rows: [], headerError: `Missing column(s): ${missing.join(", ")}` };

  const seen = new Set<string>();
  const rows = lines.slice(1).map((line, i): ParsedRow => {
    const cells = parseCsvLine(line);
    const raw: Record<string, string> = {};
    header.forEach((h, j) => (raw[h] = cells[j] ?? ""));
    const errors: string[] = [];

    const id = raw.admission_no ?? "";
    if (!/^[A-Z]{2,5}\/\d{4}\/\d{3,5}$/.test(id)) errors.push("Admission no. format must be like SVN/2026/9501");
    else if (existingIds.has(id) || seen.has(id)) errors.push("Duplicate admission no.");
    seen.add(id);

    if (!/^[\p{L} .'-]{3,60}$/u.test(raw.student_name ?? "")) errors.push("Student name: letters only, 3–60 characters");
    if (raw.parent_name && !/^[\p{L} .'-]{2,60}$/u.test(raw.parent_name)) errors.push("Parent name: letters only");

    const clsRaw = (raw.class ?? "").toUpperCase();
    const level = /^\d+$/.test(clsRaw) ? Number(clsRaw) : CLASS_ROMAN.indexOf(clsRaw);
    if (!(level >= 1 && level <= 12)) errors.push("Class must be I–XII or 1–12");

    const section = (raw.section ?? "").toUpperCase();
    if (!["A", "B", "C"].includes(section)) errors.push("Section must be A, B or C");

    const phone = (raw.parent_phone ?? "").replace(/\D/g, "").replace(/^91(?=\d{10}$)/, "");
    if (!/^[6-9]\d{9}$/.test(phone)) errors.push("Parent phone must be a 10-digit Indian mobile");

    const fee = Number((raw.annual_fee ?? "").replace(/[₹,\s]/g, ""));
    if (!Number.isFinite(fee) || fee <= 0) errors.push("Annual fee must be a positive number");

    const concession = (raw.concession || "None") as Concession;
    if (!CONCESSIONS.includes(concession)) errors.push(`Unknown concession "${raw.concession}"`);

    const student: Student | null = errors.length
      ? null
      : {
          id,
          roll: 0,
          name: raw.student_name!,
          gender: "M",
          classLevel: level,
          section: section as Student["section"],
          parentName: raw.parent_name || "Parent",
          parentPhone: phone,
          concession,
          bus: null,
          annualFee: fee,
        };
    return { line: i + 2, raw, student, errors };
  });
  return { rows, headerError: null };
}

export function CsvImportDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { students, importStudents } = useSchool();
  const [fileName, setFileName] = React.useState("");
  const [rows, setRows] = React.useState<ParsedRow[]>([]);
  const [headerError, setHeaderError] = React.useState<string | null>(null);
  const [dragging, setDragging] = React.useState(false);
  const [done, setDone] = React.useState<number | null>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);

  const reset = () => {
    setFileName("");
    setRows([]);
    setHeaderError(null);
    setDone(null);
  };

  const load = (text: string, name: string) => {
    const res = parseCsv(text, new Set(students.map((s) => s.id)));
    setFileName(name);
    setRows(res.rows);
    setHeaderError(res.headerError);
    setDone(null);
  };

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".csv")) {
      setFileName(file.name);
      setRows([]);
      setHeaderError("Only .csv files are supported. In Excel: File › Save As › CSV UTF-8.");
      return;
    }
    load(await file.text(), file.name);
  };

  const valid = rows.filter((r) => r.student);
  const invalid = rows.length - valid.length;

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        onOpenChange(o);
        if (!o) reset();
      }}
    >
      <DialogContent wide title="Bulk CSV import" description="Students and annual fees. Rows with errors are skipped; nothing is imported until you confirm.">
        {done !== null ? (
          <div className="py-6 text-center">
            <CheckCircle2 className="mx-auto size-8 text-paid" />
            <p className="mt-3 font-medium">{done} students imported</p>
            <p className="mt-1 text-sm text-ink-muted">They now appear in the student master and the Autopilot schedule.</p>
            <div className="mt-5 flex justify-center gap-2">
              <Button variant="secondary" onClick={reset}>
                Import another file
              </Button>
              <Button onClick={() => onOpenChange(false)}>Done</Button>
            </div>
          </div>
        ) : (
          <>
            <div
              role="button"
              tabIndex={0}
              onClick={() => inputRef.current?.click()}
              onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && inputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                void onFile(e.dataTransfer.files[0]);
              }}
              className={cn(
                "flex cursor-pointer flex-col items-center justify-center rounded-md border border-dashed px-4 py-7 text-center transition-colors",
                dragging ? "border-brand bg-brand-50" : "border-slate-300 hover:border-brand/60 hover:bg-slate-50",
              )}
            >
              <UploadCloud className="size-6 text-ink-muted" />
              <p className="mt-2 text-sm font-medium">Drop a .csv here or click to browse</p>
              <p className="mt-0.5 text-xs text-ink-muted">
                Columns: <Mono>{REQUIRED.join(", ")}, concession</Mono>
              </p>
              <input
                ref={inputRef}
                type="file"
                accept=".csv,text/csv"
                className="hidden"
                onChange={(e) => {
                  void onFile(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => downloadBlob(SCHOOL_TEMPLATES.sampleCsv, "vidyaflow-student-import-sample.csv", "text/csv")}
              >
                <Download /> Download sample CSV
              </Button>
              <Button variant="ghost" size="sm" onClick={() => load(SCHOOL_TEMPLATES.sampleCsv, "sample-5-students.csv")}>
                <FileText /> Load sample file
              </Button>
            </div>

            {headerError ? (
              <p className="mt-4 rounded-md border border-overdue-100 bg-overdue-50 px-3 py-2 text-[13px] text-overdue-700">
                {fileName ? <b>{fileName}: </b> : null}
                {headerError}
              </p>
            ) : null}

            {rows.length ? (
              <div className="mt-4">
                <div className="mb-2 flex items-center gap-2 text-[13px]">
                  <Mono className="text-ink-soft">{fileName}</Mono>
                  <Badge tone="paid">{valid.length} valid</Badge>
                  {invalid ? <Badge tone="overdue">{invalid} with errors</Badge> : null}
                </div>
                <div className="max-h-64 overflow-auto rounded-md border border-line scrollbar-thin">
                  <table className="w-full min-w-[640px] text-[12px]">
                    <thead className="sticky top-0 bg-slate-50">
                      <tr className="text-left text-ink-muted">
                        <th className="px-2 py-1.5 font-medium">Line</th>
                        <th className="px-2 py-1.5 font-medium">Admission no.</th>
                        <th className="px-2 py-1.5 font-medium">Student</th>
                        <th className="px-2 py-1.5 font-medium">Class</th>
                        <th className="px-2 py-1.5 font-medium">Phone</th>
                        <th className="px-2 py-1.5 text-right font-medium">Fee</th>
                        <th className="px-2 py-1.5 font-medium">Validation</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((r) => (
                        <tr key={r.line} className={cn("border-t border-line", r.errors.length && "bg-overdue-50/50")}>
                          <td className="px-2 py-1.5 font-mono text-ink-faint">{r.line}</td>
                          <td className="px-2 py-1.5 font-mono">{r.raw.admission_no}</td>
                          <td className="px-2 py-1.5">{r.raw.student_name}</td>
                          <td className="px-2 py-1.5">
                            {r.raw.class}-{r.raw.section}
                          </td>
                          <td className="px-2 py-1.5 font-mono">{r.raw.parent_phone}</td>
                          <td className="px-2 py-1.5 text-right font-mono num">
                            {r.student ? formatINR(r.student.annualFee) : r.raw.annual_fee}
                          </td>
                          <td className="px-2 py-1.5">
                            {r.errors.length ? (
                              <span className="flex items-start gap-1 text-overdue-700">
                                <XCircle className="mt-px size-3 shrink-0" /> {r.errors.join("; ")}
                              </span>
                            ) : (
                              <span className="flex items-center gap-1 text-paid-700">
                                <CheckCircle2 className="size-3" /> Ready
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="mt-4 flex justify-end gap-2">
                  <Button variant="secondary" onClick={reset}>
                    Clear
                  </Button>
                  <Button
                    disabled={!valid.length}
                    onClick={() => {
                      importStudents(valid.map((r) => r.student!));
                      setDone(valid.length);
                    }}
                  >
                    Import {valid.length} valid row{valid.length === 1 ? "" : "s"}
                  </Button>
                </div>
              </div>
            ) : null}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
