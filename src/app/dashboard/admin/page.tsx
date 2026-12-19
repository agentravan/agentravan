"use client";

import { BellRing, Workflow, FileSpreadsheet, LayoutDashboard, Megaphone, Settings2, ShieldCheck, UserPlus } from "lucide-react";
import { useEnsureRole } from "@/components/shared/useEnsureRole";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/radix";
import { StudentMaster } from "@/components/admin/StudentMaster";
import { ReminderSequence } from "@/components/admin/ReminderSequence";
import { InstalmentRequests } from "@/components/admin/InstalmentRequests";
import { ReceiptsTally } from "@/components/admin/ReceiptsTally";
import { ConsentRegister } from "@/components/admin/ConsentRegister";
import { Circulars } from "@/components/admin/Circulars";
import { GateSettings } from "@/components/admin/GateSettings";
import { PabblyHub } from "@/components/admin/PabblyHub";
import { AdminOverview } from "@/components/admin/AdminOverview";
import { ParentRequestQueue } from "@/components/shared/ParentRequestQueue";
import { useRegistrations } from "@/components/shared/useRegistrations";
import { useHash } from "@/components/shell/useHash";
import { Badge } from "@/components/ui/primitives";
import { useSchool } from "@/context/SchoolContext";

const TABS = ["overview", "fees", "tally", "access", "consent", "circulars", "automations", "settings"];

export default function AdminPage() {
  useEnsureRole("admin");
  const { payments, isTallySynced, state } = useSchool();
  const [hash, setHash] = useHash("overview");
  const tab = TABS.includes(hash) ? hash : "overview";
  const pendingTally = payments.filter((p) => !isTallySynced(p)).length;
  const pendingPlans = state.instalmentRequests.filter((r) => r.status === "pending").length;
  const { pending: pendingAccess } = useRegistrations();

  return (
    <Tabs value={tab} onValueChange={setHash}>
      <TabsList className="rounded-xl border border-white/10 bg-[#0F172A]/55 px-2 backdrop-blur-xl">
        <TabsTrigger value="overview">
          <LayoutDashboard /> Dashboard
        </TabsTrigger>
        <TabsTrigger value="fees">
          <BellRing /> Fee Autopilot
          {pendingPlans ? <Badge tone="due">{pendingPlans}</Badge> : null}
        </TabsTrigger>
        <TabsTrigger value="tally">
          <FileSpreadsheet /> Receipts & Tally
          {pendingTally ? <Badge tone="overdue">{pendingTally}</Badge> : null}
        </TabsTrigger>
        <TabsTrigger value="access">
          <UserPlus /> Parent access
          {pendingAccess ? <Badge tone="due">{pendingAccess}</Badge> : null}
        </TabsTrigger>
        <TabsTrigger value="consent">
          <ShieldCheck /> DPDP consent
        </TabsTrigger>
        <TabsTrigger value="circulars">
          <Megaphone /> Circulars
        </TabsTrigger>
        <TabsTrigger value="automations">
          <Workflow /> Automations
        </TabsTrigger>
        <TabsTrigger value="settings">
          <Settings2 /> Settings
        </TabsTrigger>
      </TabsList>
      <TabsContent value="overview" className="pt-4">
        <AdminOverview />
      </TabsContent>
      <TabsContent value="fees" className="space-y-4 pt-4">
        <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr]">
          <ReminderSequence />
          <InstalmentRequests />
        </div>
        <StudentMaster />
      </TabsContent>
      <TabsContent value="tally" className="pt-4">
        <ReceiptsTally />
      </TabsContent>
      <TabsContent value="access" className="pt-4">
        <ParentRequestQueue />
      </TabsContent>
      <TabsContent value="consent" className="pt-4">
        <ConsentRegister />
      </TabsContent>
      <TabsContent value="circulars" className="pt-4">
        <Circulars />
      </TabsContent>
      <TabsContent value="automations" className="pt-4">
        <PabblyHub />
      </TabsContent>
      <TabsContent value="settings" className="pt-4">
        <GateSettings />
      </TabsContent>
    </Tabs>
  );
}
