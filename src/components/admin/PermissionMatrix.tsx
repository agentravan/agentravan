"use client";

import * as React from "react";
import { RotateCcw, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, Select } from "@/components/ui/primitives";
import { refreshPerms } from "@/components/shared/usePerms";
import { api } from "@/lib/api";
import { ACTIONS, DEFAULT_MATRIX, MODULES, ROLES, ROLE_LABEL, type AppRole, type Matrix, type PermAction } from "@/lib/security/rbac";

const ACTION_LABEL: Record<PermAction, string> = {
  view: "View",
  create: "Create",
  edit: "Edit",
  delete: "Delete",
  approve: "Approve",
  export: "Export",
};
const EDITABLE = ROLES.filter((r) => r !== "superadmin");

/** Super Admin: role x module x action grid, saved on the server. */
export function PermissionMatrix() {
  const [matrix, setMatrix] = React.useState<Matrix | null>(null);
  const [role, setRole] = React.useState<AppRole>("admin");
  const [dirty, setDirty] = React.useState(false);
  const [note, setNote] = React.useState<{ ok: boolean; text: string } | null>(null);

  React.useEffect(() => {
    api<{ matrix: Matrix }>("/api/permissions").then((r) => {
      if (r.ok) setMatrix(r.data.matrix);
      else setNote({ ok: false, text: r.data.error ?? "Could not load permissions" });
    });
  }, []);

  if (!matrix) return <Card className="p-4 text-sm text-slate-400">{note?.text ?? "Loading…"}</Card>;
  const row = matrix[role] ?? {};

  function toggle(mod: string, act: PermAction) {
    setMatrix((m) => {
      const cur = new Set((m?.[role]?.[mod as keyof typeof row] ?? []) as PermAction[]);
      if (cur.has(act)) {
        cur.delete(act);
        if (act === "view") cur.clear(); // no view means no access at all
      } else {
        cur.add(act);
        cur.add("view");
      }
      return { ...m, [role]: { ...(m?.[role] ?? {}), [mod]: ACTIONS.filter((a) => cur.has(a)) } };
    });
    setDirty(true);
  }

  async function save() {
    setNote(null);
    const r = await api<{ matrix: Matrix }>("/api/permissions", { body: { matrix } });
    if (!r.ok) return setNote({ ok: false, text: r.data.error ?? "Save failed" });
    setMatrix(r.data.matrix);
    setDirty(false);
    refreshPerms();
    setNote({ ok: true, text: "Permissions saved. They apply the next time each person opens a page." });
  }

  return (
    <Card>
      <CardHeader
        title="Role permissions"
        description="Tick what each role may do in each module. The sidebar hides modules a role cannot view, and the server checks these rules on every protected action."
        action={
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setMatrix((m) => ({ ...m, [role]: DEFAULT_MATRIX[role] ?? {} }));
                setDirty(true);
              }}
            >
              <RotateCcw /> Reset role
            </Button>
            <Button size="sm" disabled={!dirty} onClick={() => void save()}>
              <Save /> Save
            </Button>
          </div>
        }
      />
      <div className="px-4">
        <label className="text-xs text-slate-400" htmlFor="perm-role">
          Role
        </label>
        <Select id="perm-role" className="mt-1 w-full sm:w-72" value={role} onChange={(e) => setRole(e.target.value as AppRole)}>
          {EDITABLE.map((r) => (
            <option key={r} value={r}>
              {ROLE_LABEL[r]}
            </option>
          ))}
        </Select>
      </div>
      <div className="overflow-x-auto p-4">
        <table className="w-full min-w-[560px] text-[12.5px]">
          <thead>
            <tr className="text-left text-slate-400">
              <th className="py-2 pr-2 font-normal">Module</th>
              {ACTIONS.map((a) => (
                <th key={a} className="px-1 py-2 text-center font-normal">
                  {ACTION_LABEL[a]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {MODULES.map((m) => {
              const acts = (row[m.key] ?? []) as PermAction[];
              return (
                <tr key={m.key} className="border-t border-white/5">
                  <td className="py-2 pr-2 text-slate-200">{m.label}</td>
                  {ACTIONS.map((a) => (
                    <td key={a} className="px-1 py-2 text-center">
                      <input
                        type="checkbox"
                        className="size-4 accent-sky-500"
                        checked={acts.includes(a)}
                        onChange={() => toggle(m.key, a)}
                        aria-label={`${ROLE_LABEL[role]}: ${ACTION_LABEL[a]} ${m.label}`}
                      />
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {note ? (
        <p className={`mx-4 mb-4 rounded-md px-3 py-2 text-xs ${note.ok ? "bg-paid-50 text-paid-700" : "bg-overdue-50 text-overdue-700"}`} role="status">
          {note.text}
        </p>
      ) : null}
    </Card>
  );
}
