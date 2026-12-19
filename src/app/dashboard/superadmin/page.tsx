"use client";

import * as React from "react";
import { Ban, KeyRound, LogOut as Revoke, RefreshCw, ScrollText, ShieldCheck, UserPlus, Users } from "lucide-react";
import { PageHeader } from "@/components/shared/Kpi";
import { ParentRequestQueue } from "@/components/shared/ParentRequestQueue";
import { PermissionMatrix } from "@/components/admin/PermissionMatrix";
import { Button } from "@/components/ui/button";
import { Badge, Card, CardHeader, Empty, Input, Label, Mono, Select } from "@/components/ui/primitives";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/radix";
import { useSession } from "@/context/SessionContext";
import { useHash } from "@/components/shell/useHash";
import { api } from "@/lib/api";
import { ROLE_LABEL, type AppRole } from "@/lib/security/rbac";
import { PASSWORD_RULES } from "@/lib/security/passwordPolicy";
import { formatDateTime, maskPhone } from "@/lib/utils";

interface PublicUser {
  id: string;
  loginId: string;
  name: string;
  role: AppRole;
  mobile: string;
  studentId?: string;
  classKey?: string;
  status: "active" | "pending_activation" | "disabled";
  createdAt: string;
  createdBy: string;
}

interface AuditEntry {
  at: string;
  event: string;
  actor: string;
  ip: string;
  detail: string;
}

export default function SuperAdminPage() {
  const { policy } = useSession();
  const [hash, setHash] = useHash("users");
  const tab = ["users", "registrations", "permissions", "audit", "policy"].includes(hash) ? hash : "users";
  return (
    <main>
      <PageHeader title="Super Admin" description="Accounts, access control and the security audit trail" />
      <Tabs value={tab} onValueChange={setHash}>
        <TabsList>
          <TabsTrigger value="users">
            <Users /> Users
          </TabsTrigger>
          <TabsTrigger value="registrations">
            <UserPlus /> Parent registrations
          </TabsTrigger>
          <TabsTrigger value="permissions">
            <KeyRound /> Permissions
          </TabsTrigger>
          <TabsTrigger value="audit">
            <ScrollText /> Audit log
          </TabsTrigger>
          <TabsTrigger value="policy">
            <ShieldCheck /> Security policy
          </TabsTrigger>
        </TabsList>
        <TabsContent value="users" className="pt-4">
          <UsersTab />
        </TabsContent>
        <TabsContent value="registrations" className="pt-4">
          <ParentRequestQueue />
        </TabsContent>
        <TabsContent value="permissions" className="pt-4">
          <PermissionMatrix />
        </TabsContent>
        <TabsContent value="audit" className="pt-4">
          <AuditTab />
        </TabsContent>
        <TabsContent value="policy" className="pt-4">
          <Card>
            <CardHeader title="Enforced on the server" description="Change through environment variables; see CLAUDE.md" />
            <dl className="grid gap-px bg-line text-[13px] sm:grid-cols-2">
              {[
                ["Device OTP re-verification", `Every ${policy.otpReverifyDays} days per browser`],
                ["OTP", "6 digits, 5-minute expiry, 5 attempts, hashed at rest, never returned by the API"],
                ["OTP sending", "1 per 45 s and 5 per hour per account, 20 per hour per IP"],
                ["Login lockout", "5 failed attempts per ID → 15-minute lock"],
                ["Passwords", PASSWORD_RULES.join(" · ")],
                ["Password storage", "scrypt (N=32768, r=8, p=1) with per-user salt"],
                ["Sessions", "HttpOnly, SameSite=Lax, Secure cookie; server-side revocation"],
                ["Registrations", "Dual approval: Principal + School Admin, by two different people"],
                ["Demo mode", policy.demoMode ? "ON: synthetic data, all SMS redirected to one test number" : "OFF"],
              ].map(([k, v]) => (
                <div key={k} className="bg-white px-4 py-3">
                  <dt className="text-xs text-ink-muted">{k}</dt>
                  <dd className="mt-0.5">{v}</dd>
                </div>
              ))}
            </dl>
          </Card>
        </TabsContent>
      </Tabs>
    </main>
  );
}

function UsersTab() {
  const { policy } = useSession();
  const showcase = Boolean(policy.showcase);
  const [users, setUsers] = React.useState<PublicUser[] | null>(null);
  const [msg, setMsg] = React.useState("");
  const [error, setError] = React.useState("");
  const [role, setRole] = React.useState<AppRole>("teacher");

  const load = React.useCallback(async () => {
    const r = await api<{ users: PublicUser[] }>("/api/users");
    if (r.ok) setUsers(r.data.users);
    else setError(r.data.error ?? "Could not load users");
  }, []);
  React.useEffect(() => {
    void load();
  }, [load]);

  async function create(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    setError("");
    setMsg("");
    const r = await api<{ user: PublicUser }>("/api/users", {
      body: {
        role,
        name: f.get("name"),
        loginId: f.get("loginId"),
        mobile: f.get("mobile"),
        studentId: f.get("studentId") ?? "",
        classKey: f.get("classKey") ?? "",
        busNumber: f.get("busNumber") ?? "",
        password: showcase ? (f.get("password") ?? "") : undefined,
      },
    });
    if (!r.ok) return setError(r.data.error ?? "Could not create user");
    form.reset();
    setMsg(
      r.data.user.status === "active"
        ? `${r.data.user.loginId} is ready. Sign out and log in with this ID and the password you set.`
        : `${r.data.user.loginId} created. They activate it themselves: Login › First-time login › OTP › set password.`,
    );
    void load();
  }

  async function act(id: string, action: "disable" | "enable" | "revoke" | "reset") {
    const r = await api(`/api/users/${encodeURIComponent(id)}`, { method: "PATCH", body: { action } });
    if (!r.ok) setError(r.data.error ?? "Action failed");
    else void load();
  }

  return (
    <div className="grid gap-4 xl:grid-cols-[1fr_2fr]">
      <Card className="self-start">
        <CardHeader
          title="Create account"
          description={
            showcase
              ? "Demo link: set a starting password so the new account works straight away."
              : "No password is set here. The person verifies their mobile by OTP and chooses their own."
          }
        />
        <form onSubmit={create} className="space-y-3 p-4">
          <div>
            <Label htmlFor="u-role">Role</Label>
            <Select id="u-role" className="w-full" value={role} onChange={(e) => setRole(e.target.value as AppRole)}>
              <option value="trustee">{ROLE_LABEL.trustee}</option>
              <option value="admin">{ROLE_LABEL.admin}</option>
              <option value="teacher">{ROLE_LABEL.teacher}</option>
              <option value="driver">{ROLE_LABEL.driver}</option>
              <option value="parent">{ROLE_LABEL.parent}</option>
              <option value="frontoffice">{ROLE_LABEL.frontoffice}</option>
              <option value="librarian">{ROLE_LABEL.librarian}</option>
              <option value="student">{ROLE_LABEL.student}</option>
              <option value="warden">{ROLE_LABEL.warden}</option>
              <option value="hr">{ROLE_LABEL.hr}</option>
            </Select>
          </div>
          <div>
            <Label htmlFor="u-name">Full name</Label>
            <Input id="u-name" name="name" required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="u-login">Login ID</Label>
              <Input id="u-login" name="loginId" required className="font-mono" placeholder="svn.teacher9a" />
            </div>
            <div>
              <Label htmlFor="u-mobile">Mobile</Label>
              <Input id="u-mobile" name="mobile" required inputMode="numeric" className="font-mono" />
            </div>
          </div>
          {role === "parent" || role === "student" ? (
            <div>
              <Label htmlFor="u-student">Linked admission no.</Label>
              <Input id="u-student" name="studentId" required className="font-mono uppercase" placeholder="SVN/2019/0412" />
            </div>
          ) : null}
          {role === "driver" ? (
            <div>
              <Label htmlFor="u-bus">Bus number</Label>
              <Input id="u-bus" name="busNumber" required inputMode="numeric" className="font-mono" placeholder="4" />
            </div>
          ) : null}
          {role === "teacher" ? (
            <div>
              <Label htmlFor="u-class">Class (optional)</Label>
              <Input id="u-class" name="classKey" className="font-mono uppercase" placeholder="8-B" />
            </div>
          ) : null}
          {showcase ? (
            <div>
              <Label htmlFor="u-password">Starting password (demo link only)</Label>
              <Input id="u-password" name="password" type="password" autoComplete="new-password" required />
              <p className="mt-1 text-[11px] text-slate-400">
                12+ characters with upper and lower case, a number and a symbol. On a real school link the person sets their own password by OTP instead.
              </p>
            </div>
          ) : null}
          <Button type="submit" className="w-full">
            <UserPlus /> Create account
          </Button>
          {msg ? <p className="rounded-md bg-paid-50 px-3 py-2 text-xs text-paid-700">{msg}</p> : null}
          {error ? <p className="rounded-md bg-overdue-50 px-3 py-2 text-xs text-overdue-700">{error}</p> : null}
        </form>
      </Card>

      <Card>
        <CardHeader
          title="Accounts"
          description="Super Admins are defined only in environment variables"
          action={
            <Button variant="ghost" size="icon" onClick={() => void load()} aria-label="Refresh users">
              <RefreshCw />
            </Button>
          }
        />
        {users === null ? (
          <Empty>Loading…</Empty>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-[13px]">
              <thead>
                <tr className="border-b border-line bg-slate-50 text-left text-xs text-ink-muted">
                  <th className="px-4 py-2 font-medium">User</th>
                  <th className="px-2 py-2 font-medium">Role</th>
                  <th className="px-2 py-2 font-medium">Mobile</th>
                  <th className="px-2 py-2 font-medium">Status</th>
                  <th className="px-4 py-2 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id} className="border-b border-line last:border-0">
                    <td className="px-4 py-2">
                      <div className="font-medium">{u.name}</div>
                      <Mono className="text-ink-muted">{u.loginId}</Mono>
                      {u.studentId ? <Mono className="ml-2 text-ink-faint">→ {u.studentId}</Mono> : null}
                    </td>
                    <td className="px-2 py-2">{ROLE_LABEL[u.role]}</td>
                    <td className="px-2 py-2">
                      <Mono>{maskPhone(u.mobile)}</Mono>
                    </td>
                    <td className="px-2 py-2">
                      <Badge tone={u.status === "active" ? "paid" : u.status === "disabled" ? "overdue" : "due"}>
                        {u.status.replace("_", " ")}
                      </Badge>
                    </td>
                    <td className="px-4 py-2 text-right">
                      {u.role === "superadmin" ? (
                        <span className="text-2xs text-ink-faint">env-managed</span>
                      ) : (
                        <div className="flex justify-end gap-1">
                          <Button size="sm" variant="ghost" title="Sign out everywhere" onClick={() => act(u.id, "revoke")}>
                            <Revoke /> Revoke
                          </Button>
                          <Button size="sm" variant="ghost" title="Force OTP re-activation" onClick={() => act(u.id, "reset")}>
                            <KeyRound /> Reset
                          </Button>
                          {u.status === "disabled" ? (
                            <Button size="sm" variant="secondary" onClick={() => act(u.id, "enable")}>
                              Enable
                            </Button>
                          ) : (
                            <Button size="sm" variant="ghost" className="text-overdue hover:bg-overdue-50" onClick={() => act(u.id, "disable")}>
                              <Ban /> Disable
                            </Button>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}

function AuditTab() {
  const [rows, setRows] = React.useState<AuditEntry[] | null>(null);
  const [filter, setFilter] = React.useState("");
  const load = React.useCallback(async () => {
    const r = await api<{ entries: AuditEntry[] }>("/api/audit");
    if (r.ok) setRows(r.data.entries);
  }, []);
  React.useEffect(() => {
    void load();
  }, [load]);
  const list = (rows ?? []).filter((r) => !filter || r.event.startsWith(filter));
  const tone = (e: string) =>
    e.includes("fail") || e.includes("denied") || e.includes("locked") || e.includes("exhausted") || e.includes("ratelimit")
      ? "overdue"
      : e.includes("success") || e.includes("verified") || e.includes("activated") || e.includes("provisioned")
        ? "paid"
        : "neutral";
  return (
    <Card>
      <CardHeader
        title="Audit log"
        description="Masked IPs and mobiles. OTPs and passwords are never logged."
        action={
          <>
            <Select value={filter} onChange={(e) => setFilter(e.target.value)} className="h-8 text-[13px]" aria-label="Filter events">
              <option value="">All events</option>
              <option value="login">Logins</option>
              <option value="otp">OTP</option>
              <option value="registration">Registrations</option>
              <option value="user">User changes</option>
              <option value="access">Access denied</option>
              <option value="ratelimit">Rate limits</option>
            </Select>
            <Button variant="ghost" size="icon" onClick={() => void load()} aria-label="Refresh audit log">
              <RefreshCw />
            </Button>
          </>
        }
      />
      <div className="max-h-[560px] overflow-auto scrollbar-thin">
        <table className="w-full min-w-[720px] text-[12px]">
          <thead className="sticky top-0 bg-slate-50">
            <tr className="text-left text-ink-muted">
              <th className="px-4 py-2 font-medium">Time</th>
              <th className="px-2 py-2 font-medium">Event</th>
              <th className="px-2 py-2 font-medium">Actor</th>
              <th className="px-2 py-2 font-medium">IP</th>
              <th className="px-4 py-2 font-medium">Detail</th>
            </tr>
          </thead>
          <tbody>
            {list.map((r, i) => (
              <tr key={`${r.at}-${i}`} className="border-t border-line">
                <td className="px-4 py-1.5">
                  <Mono className="text-ink-muted">{formatDateTime(r.at)}</Mono>
                </td>
                <td className="px-2 py-1.5">
                  <Badge tone={tone(r.event)}>{r.event}</Badge>
                </td>
                <td className="px-2 py-1.5">
                  <Mono>{r.actor}</Mono>
                </td>
                <td className="px-2 py-1.5">
                  <Mono className="text-ink-muted">{r.ip}</Mono>
                </td>
                <td className="px-4 py-1.5 text-ink-soft">{r.detail}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows && !list.length ? <Empty>No events.</Empty> : null}
      </div>
    </Card>
  );
}
