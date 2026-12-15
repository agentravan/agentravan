"use client";

import * as React from "react";
import {
  AlertTriangle,
  CarFront,
  CheckCircle2,
  Clock3,
  CornerUpRight,
  Megaphone,
  Navigation,
  Phone,
  Play,
  ScanLine,
  Siren,
  UserCheck,
  Users,
  Wrench,
} from "lucide-react";
import { GlassButton, GlassKpi, KpiRow, Panel } from "@/components/shell/Glass";
import { RouteMap } from "@/components/shell/RouteMap";
import { useScrollToHash } from "@/components/shell/useHash";
import { Dialog, DialogContent } from "@/components/ui/radix";
import { useSchool } from "@/context/SchoolContext";
import { useSession } from "@/context/SessionContext";
import { classLabel } from "@/data/mockSchoolData";
import { BUS4_STOPS, DRIVER_NOTIFICATIONS, VEHICLE } from "@/data/panelData";
import { busManifest } from "@/data/transport";
import { cn, formatTime } from "@/lib/utils";


export default function DriverPage() {
  useScrollToHash();
  const { user } = useSession();
  const { students, state, scanBoarding, startTrip, setTripProgress, raiseAlert, broadcast } = useSchool();
  const bus = user.busNumber ?? 4;
  const manifest = React.useMemo(() => busManifest(students, 4), [students]);
  const { trip, boarded, dropped } = state;
  const boardedCount = manifest.filter((m) => boarded[m.student.id]).length;
  const onBoard = boardedCount - manifest.filter((m) => dropped.includes(m.student.id)).length;
  const [confirm, setConfirm] = React.useState<null | "SOS" | "Breakdown">(null);
  const [toast, setToast] = React.useState("");
  const [onDuty, setOnDuty] = React.useState(true);

  // Simulated GPS feed: the bus advances while the trip is in transit.
  React.useEffect(() => {
    if (trip.status !== "in-transit") return;
    const t = window.setInterval(() => setTripProgress(trip.progress + 0.012), 600);
    return () => window.clearInterval(t);
  }, [trip.status, trip.progress, setTripProgress]);

  React.useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(""), 2800);
    return () => window.clearTimeout(t);
  }, [toast]);

  const nextStop = BUS4_STOPS.find((s, i) => i > 0 && s.at > trip.progress) ?? BUS4_STOPS[BUS4_STOPS.length - 1]!;
  const kmLeft = ((nextStop.at - trip.progress) * 9.4).toFixed(1);
  const speed = trip.status === "in-transit" ? 34 + Math.round(Math.sin(trip.progress * 20) * 6 + 6) : 0;
  const etaMin = Math.max(0, Math.round((1 - trip.progress) * 45));
  const nextToScan = manifest.find((m) => !boarded[m.student.id]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Chip tone={trip.status === "in-transit" ? "green" : "blue"}>
          <span className="size-2 rounded-full bg-emerald-400" /> GPS Connected •{" "}
          {trip.status === "in-transit" ? "On Route" : trip.status === "completed" ? "Trip Complete" : "At School"}
        </Chip>
        <Chip tone="neutral">
          Speed: <b className="font-mono">{speed} km/h</b> • Route Status:{" "}
          <b>{trip.status === "in-transit" ? "In Transit" : trip.status === "completed" ? "Completed" : "Boarding"}</b>
        </Chip>
        <div className="ml-auto flex items-center gap-2">
          <GlassButton tone="red" onClick={() => setConfirm("SOS")} className="px-4">
            <Siren /> Emergency SOS
          </GlassButton>
          <label className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-[12.5px] text-slate-200">
            Status: <b>{onDuty ? "On Duty" : "Off Duty"}</b>
            <button
              role="switch"
              aria-checked={onDuty}
              onClick={() => setOnDuty((v) => !v)}
              className={cn("relative h-5 w-9 rounded-full transition-colors", onDuty ? "bg-sky-500" : "bg-white/20")}
            >
              <span className={cn("absolute top-0.5 size-4 rounded-full bg-white transition-transform", onDuty ? "translate-x-[18px]" : "translate-x-0.5")} />
            </button>
          </label>
        </div>
      </div>

      <div id="overview" className="scroll-mt-28">
        <KpiRow>
          <GlassKpi
            title="Route Progress"
            value={`${Math.round(trip.progress * 100)}%`}
            icon={Navigation}
            tone="blue"
            progress={trip.progress}
            sub={trip.status === "completed" ? "All stops served" : `Next stop: ${nextStop.name} • ${kmLeft} km away`}
            href="#route"
          />
          <GlassKpi
            title="Students Onboard"
            value={`${onBoard} / ${manifest.length}`}
            icon={Users}
            tone="amber"
            sub={`Scanned via RFID • ${manifest.length - boardedCount} not boarded yet • ${dropped.length} dropped`}
            href="#manifest"
          />
          <GlassKpi
            title="Vehicle Status"
            value="Healthy"
            valueTone="green"
            icon={CarFront}
            tone="green"
            sub={`Fuel: ${VEHICLE.fuel}% • Engine: ${VEHICLE.engineTemp} • Tyres: OK`}
            href="#vehicle"
          />
          <GlassKpi
            title={trip.status === "completed" ? "Trip Completed" : "ETA Last Stop"}
            value={trip.status === "completed" ? "Done" : trip.status === "in-transit" ? `${etaMin} min` : "02:10 PM"}
            valueTone="blue"
            icon={Clock3}
            tone="violet"
            sub={`Current speed ${speed} km/h • Speed limit ${VEHICLE.speedLimit} km/h`}
          />
        </KpiRow>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.15fr_1fr]">
        <Panel
          id="route"
          title="Live Route Map & GPS Navigation"
          icon={Navigation}
          action={
            trip.status === "boarding" ? (
              <GlassButton tone="gold" onClick={startTrip} disabled={boardedCount === 0}>
                <Play /> Start return trip
              </GlassButton>
            ) : (
              <span className="text-[12px] text-slate-400">Bus #{bus} • {VEHICLE.reg}</span>
            )
          }
        >
          <RouteMap progress={trip.progress} />
          <div className="mt-3 flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-[13px] text-slate-100">
            <CornerUpRight className="size-4 text-sky-300" />
            {trip.status === "completed"
              ? "Trip complete. Return to school depot via Ring Road."
              : trip.status === "boarding"
                ? "Boarding at School Gate 2. Scan every student before departure."
                : `In ${Math.max(100, Math.round(Number(kmLeft) * 1000))} m: continue toward ${nextStop.name}`}
          </div>
          <p className="mt-2 flex flex-wrap gap-x-1.5 text-[11.5px] text-slate-400">
            {BUS4_STOPS.map((s, i) => (
              <span key={s.name} className={cn(s.at <= trip.progress && trip.status !== "boarding" ? "text-emerald-300" : s.name === nextStop.name ? "font-semibold text-white" : "")}>
                {i ? "→ " : ""}
                {s.name} ({s.time})
              </span>
            ))}
          </p>
        </Panel>

        <Panel
          id="manifest"
          title="Stop-by-Stop Student Manifest & RFID Log"
          icon={ScanLine}
          bodyClassName="p-0"
        >
          <div className="border-b border-white/10 px-4 py-2.5 text-[13px] text-slate-200">
            {trip.status === "boarding" ? (
              <>
                Boarding at <b>School Gate 2</b> • {boardedCount}/{manifest.length} scanned
              </>
            ) : (
              <>
                Next Stop: <b>{nextStop.name}</b> ({nextStop.time})
              </>
            )}
          </div>
          <ul className="max-h-[300px] divide-y divide-white/5 overflow-y-auto scrollbar-thin">
            {manifest.map((m) => {
              const b = boarded[m.student.id];
              const d = dropped.includes(m.student.id);
              return (
                <li key={m.student.id} className="flex items-center gap-3 px-4 py-2 text-[13px]">
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-white/10 text-[11px] font-semibold text-slate-200">
                    {m.student.name.split(" ").map((x) => x[0]).join("")}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="text-white">{m.student.name}</span>{" "}
                    <span className="text-slate-400">({classLabel(m.student.classLevel, m.student.section)})</span>
                    <span className="block text-[11px] text-slate-500">Drop: {m.stop}</span>
                  </span>
                  {d ? (
                    <span className="text-[12px] text-sky-300">Dropped ✓</span>
                  ) : b ? (
                    <span className="text-[12px] text-emerald-300">
                      {b.via === "RFID" ? "RFID Scanned ✓" : "Manual ✓"} <span className="font-mono text-slate-400">{formatTime(b.at)}</span>
                    </span>
                  ) : (
                    <span className="text-[12px] text-amber-300">Not boarded</span>
                  )}
                </li>
              );
            })}
          </ul>
          <div className="flex flex-wrap items-center gap-2 border-t border-white/10 px-4 py-3">
            <GlassButton
              tone="blue"
              disabled={!nextToScan || trip.status !== "boarding"}
              onClick={() => nextToScan && scanBoarding([nextToScan.student.id], "Manual")}
            >
              <UserCheck /> Manual Boarding Check
            </GlassButton>
            <GlassButton
              disabled={!nextToScan || trip.status !== "boarding"}
              onClick={() => nextToScan && scanBoarding([nextToScan.student.id], "RFID")}
            >
              <ScanLine /> Scan RFID
            </GlassButton>
            <GlassButton
              className="ml-auto"
              disabled={!nextToScan || trip.status !== "boarding"}
              onClick={() => scanBoarding(manifest.filter((m) => !boarded[m.student.id]).map((m) => m.student.id), "RFID")}
            >
              Scan all (demo)
            </GlassButton>
          </div>
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel id="messages" title="Driver Notifications & Admin Alerts" icon={Megaphone}>
          <ul className="space-y-3 text-[13px]">
            {DRIVER_NOTIFICATIONS.map((n) => (
              <li key={n.text}>
                <p className="flex items-center gap-2 font-semibold text-slate-200">
                  {n.from}:
                  {n.priority ? <span className="rounded border border-red-400/40 bg-red-500/15 px-1.5 text-[10.5px] text-red-200">High Priority</span> : null}
                </p>
                <p className="text-slate-300">{n.text}</p>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel id="vehicle" title="Vehicle Telematics & Inspection" icon={Wrench}>
          <p className="text-[12.5px] text-slate-300">
            Pre-trip checklist: <span className="text-emerald-300">Completed ✓ (01:50 PM)</span>
          </p>
          <div className="mt-3 grid grid-cols-3 gap-2 text-[12px]">
            {[
              ["Brake System", VEHICLE.brakes],
              ["Fuel level", `${VEHICLE.fuel}%`],
              ["CCTV Cameras", VEHICLE.cctv],
              ["Tyre pressure", VEHICLE.tyre],
              ["Engine temp", VEHICLE.engineTemp],
              ["Last service", VEHICLE.lastService],
            ].map(([k, v]) => (
              <div key={k} className="rounded-lg border border-white/10 bg-white/5 p-2">
                <p className="text-slate-400">{k}</p>
                <p className="font-semibold text-white">{v}</p>
              </div>
            ))}
          </div>
          <p className="mt-3 text-[12.5px] text-slate-300">
            Speed warning: <b className="text-white">0 infractions today</b>
          </p>
        </Panel>

        <Panel id="emergency" title="Quick Emergency Actions" icon={AlertTriangle}>
          <div className="grid grid-cols-2 gap-2">
            <button onClick={() => setConfirm("SOS")} className="flex flex-col items-center gap-1 rounded-xl border border-red-400/60 bg-red-500/20 px-2 py-4 text-red-100 hover:bg-red-500/30">
              <Siren className="size-5" /> <b>SOS</b> <span className="text-[11px]">Emergency Alert</span>
            </button>
            <a href="tel:+917314042210" className="flex flex-col items-center gap-1 rounded-xl border border-white/10 bg-white/5 px-2 py-4 text-slate-100 hover:bg-white/10">
              <Phone className="size-5" /> <span className="text-[12px]">Call Transport Manager</span>
            </a>
            <button
              onClick={() => {
                broadcast(`Bus #${bus}: running ${trip.status === "in-transit" ? "on time" : "at school"}, message sent to all parents on the route`);
                setToast("Update sent to parents of Bus #4 students");
              }}
              className="flex flex-col items-center gap-1 rounded-xl border border-white/10 bg-white/5 px-2 py-4 text-slate-100 hover:bg-white/10"
            >
              <Megaphone className="size-5" /> <span className="text-[12px]">Broadcast to Parents</span>
            </button>
            <button onClick={() => setConfirm("Breakdown")} className="flex flex-col items-center gap-1 rounded-xl border border-amber-300/40 bg-amber-400/10 px-2 py-4 text-amber-100 hover:bg-amber-400/20">
              <AlertTriangle className="size-5" /> <span className="text-[12px]">Breakdown / Hazard</span>
            </button>
          </div>
        </Panel>
      </div>

      <Dialog open={confirm !== null} onOpenChange={(o) => !o && setConfirm(null)}>
        <DialogContent
          title={confirm === "SOS" ? "Send Emergency SOS?" : "Report breakdown / hazard?"}
          description="The Principal, Transport Manager and School Admin are alerted immediately with your bus and location."
        >
          <div className="flex gap-2">
            <GlassButton className="flex-1 py-2.5" onClick={() => setConfirm(null)}>
              Cancel
            </GlassButton>
            <GlassButton
              tone="red"
              className="flex-1 py-2.5"
              onClick={() => {
                raiseAlert(confirm!, bus);
                setConfirm(null);
                setToast(confirm === "SOS" ? "SOS sent. Principal & transport manager alerted." : "Hazard reported to the transport desk.");
              }}
            >
              <Siren /> Confirm & alert
            </GlassButton>
          </div>
        </DialogContent>
      </Dialog>

      {toast ? (
        <div className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-xl border border-white/10 bg-[#0F172A]/95 px-4 py-2.5 text-[13px] text-white shadow-2xl animate-slide-up">
          <CheckCircle2 className="mr-1.5 inline size-4 text-emerald-300" /> {toast}
        </div>
      ) : null}
    </div>
  );
}

function Chip({ children, tone }: { children: React.ReactNode; tone: "green" | "blue" | "neutral" }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[12.5px]",
        tone === "green" ? "border-emerald-400/30 bg-emerald-500/10 text-emerald-100" : tone === "blue" ? "border-sky-400/30 bg-sky-500/10 text-sky-100" : "border-white/10 bg-white/5 text-slate-200",
      )}
    >
      {children}
    </span>
  );
}

