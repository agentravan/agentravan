import Link from "next/link";
import {
  ArrowRight,
  BellRing,
  CheckCheck,
  FileSpreadsheet,
  FileUp,
  Lock,
  MapPinned,
  ReceiptIndianRupee,
  ServerCog,
  ShieldCheck,
  Smartphone,
  WifiOff,
} from "lucide-react";
import { Logo } from "@/components/shared/Logo";
import { Button } from "@/components/ui/button";
import { RoiCalculator } from "@/components/landing/RoiCalculator";
import { Pricing } from "@/components/landing/Pricing";
import { AuditDialog } from "@/components/landing/AuditDialog";
import { BRAND } from "@/config/brand";

export default function LandingPage() {
  return (
    <div className="bg-white">
      {/* Nav */}
      <header className="sticky top-0 z-30 border-b border-line bg-white/90 backdrop-blur">
        <div className="container flex h-14 items-center gap-6">
          <Logo />
          <nav className="hidden items-center gap-5 text-[13px] text-ink-soft md:flex">
            <a href="#how" className="hover:text-ink">How it works</a>
            <a href="#roi" className="hover:text-ink">ROI</a>
            <a href="#pricing" className="hover:text-ink">Pricing</a>
            <a href="#dpdp" className="hover:text-ink">DPDP</a>
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <Button asChild variant="ghost" size="sm">
              <Link href="/">Log in</Link>
            </Button>
            <Button asChild size="sm">
              <Link href="/">Live demo</Link>
            </Button>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="border-b border-line bg-canvas">
        <div className="container grid items-center gap-10 py-14 md:py-20 lg:grid-cols-[1.15fr_1fr]">
          <div>
            <p className="inline-flex items-center gap-1.5 rounded border border-line bg-white px-2 py-1 text-2xs font-medium text-ink-soft">
              <span className="size-1.5 rounded-full bg-paid" /> Built for CBSE & state-board private schools
            </p>
            <h1 className="mt-4 text-[34px] font-semibold leading-[1.1] tracking-tight text-ink sm:text-[44px]">
              Recover overdue school fees on autopilot.{" "}
              <span className="text-brand">Cut parent calls by 70%.</span>
            </h1>
            <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-ink-soft">
              {BRAND.name} sends parents a 1-tap WhatsApp UPI link before and after every due date, issues the receipt
              itself, and hands your accountant a Tally XML file. Consent records follow the DPDP Act 2023. It runs
              next to your current ERP from day one.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Button asChild size="lg">
                <Link href="/">
                  Launch Live Interactive Demo <ArrowRight />
                </Link>
              </Button>
              <AuditDialog />
            </div>
            <dl className="mt-9 grid max-w-lg grid-cols-3 gap-4 border-t border-line pt-5">
              {[
                ["7 days", "to go live on fees"],
                ["₹0.15", "Meta cost per reminder"],
                ["0", "apps for parents to install"],
              ].map(([v, l]) => (
                <div key={l}>
                  <dt className="font-mono text-lg font-semibold num">{v}</dt>
                  <dd className="text-xs text-ink-muted">{l}</dd>
                </div>
              ))}
            </dl>
          </div>

          {/* Product preview: composed UI, not an illustration */}
          <div className="relative pb-24 sm:pb-20">
            <div className="rounded-lg border border-line bg-white shadow-pop">
              <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
                <span className="text-xs font-medium text-ink-soft">Fee Autopilot · Q3 (Oct–Dec)</span>
                <span className="rounded bg-paid-50 px-1.5 py-0.5 font-mono text-2xs text-paid-700">LIVE</span>
              </div>
              <div className="grid grid-cols-3 divide-x divide-line border-b border-line">
                {[
                  ["Overdue at T+0", "₹38.6 L", "text-overdue"],
                  ["Recovered", "₹24.1 L", "text-paid"],
                  ["Reminders", "3,912", "text-ink"],
                ].map(([l, v, c]) => (
                  <div key={l} className="px-4 py-3">
                    <p className="text-2xs text-ink-muted">{l}</p>
                    <p className={`font-mono text-lg font-semibold num ${c}`}>{v}</p>
                  </div>
                ))}
              </div>
              <div className="space-y-2 p-4">
                {[
                  ["T-7", "Reminder sent", "1,104", "brand"],
                  ["T0", "Due today nudge", "642", "brand"],
                  ["T+3", "Gentle overdue", "418", "due"],
                  ["T+10", "Escalate to Principal", "96", "overdue"],
                ].map(([k, l, n, tone]) => (
                  <div key={k} className="flex items-center gap-3 text-[13px]">
                    <span
                      className={`w-12 rounded px-1.5 py-0.5 text-center font-mono text-2xs ${
                        tone === "overdue"
                          ? "bg-overdue-50 text-overdue-700"
                          : tone === "due"
                            ? "bg-due-50 text-due"
                            : "bg-brand-50 text-brand"
                      }`}
                    >
                      {k}
                    </span>
                    <span className="flex-1 text-ink-soft">{l}</span>
                    <span className="font-mono num text-ink">{n}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="absolute bottom-0 right-6 hidden w-64 rounded-lg border border-line bg-[#ECE5DD] p-2 shadow-pop sm:block">
              <div className="rounded-md bg-white p-2.5 text-[12px] leading-snug text-ink shadow-card">
                Namaste Rajesh ji, Q3 fee of <b>₹12,500</b> for Aarav Sharma, Class VIII-B, is due on 05 Dec 2026.
                <div className="mt-2 border-t border-line pt-1.5 text-center text-[12px] font-medium text-[#027EB5]">
                  Pay via UPI
                </div>
              </div>
              <p className="mt-1 flex items-center justify-end gap-1 pr-1 font-mono text-[10px] text-ink-muted">
                9:02 AM <CheckCheck className="size-3 text-[#34B7F1]" />
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="container py-16">
        <h2 className="text-2xl font-semibold tracking-tight">Live in a week. Three steps.</h2>
        <p className="mt-1 text-sm text-ink-muted">No ERP switch, no teacher training, no app for parents.</p>
        <ol className="mt-8 grid gap-4 md:grid-cols-3">
          {[
            {
              icon: FileUp,
              t: "Upload your CSV",
              d: "Export students and dues from your current ERP or Excel. We validate phone numbers, classes and fee heads before import.",
            },
            {
              icon: BellRing,
              t: "Automated WhatsApp + UPI reminders",
              d: "T-7, due date, T+3 and T+10 messages as Meta-approved utility templates. Parents pay in 1 tap with GPay, PhonePe or Paytm.",
            },
            {
              icon: FileSpreadsheet,
              t: "Auto-receipt & Tally sync",
              d: "Receipt goes to the parent instantly. Your accountant downloads one Tally XML file with every receipt voucher.",
            },
          ].map((s, i) => (
            <li key={s.t} className="relative rounded-lg border border-line bg-white p-5 shadow-card">
              <div className="flex items-center gap-2">
                <span className="font-mono text-2xs text-ink-faint">0{i + 1}</span>
                <s.icon className="size-4 text-brand" />
              </div>
              <h3 className="mt-3 font-semibold">{s.t}</h3>
              <p className="mt-1.5 text-[13px] leading-relaxed text-ink-soft">{s.d}</p>
              {i < 2 ? (
                <ArrowRight className="absolute -right-3.5 top-1/2 z-10 hidden size-5 -translate-y-1/2 rounded-full border border-line bg-white p-0.5 text-ink-muted md:block" />
              ) : null}
            </li>
          ))}
        </ol>

        <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            [Smartphone, "30-second attendance", "All present by default. Teachers tap only absentees."],
            [WifiOff, "Works offline", "Saves on the phone, syncs when signal returns."],
            [MapPinned, "Trip-scoped bus tracking", "Location only during trips. Auto-deleted after 30 days."],
            [ReceiptIndianRupee, "Instalment requests", "Parents ask for a 2-part plan instead of avoiding calls."],
          ].map(([Icon, t, d]) => {
            const I = Icon as typeof Smartphone;
            return (
              <div key={t as string} className="rounded-lg border border-line p-4">
                <I className="size-4 text-ink-soft" />
                <p className="mt-2 text-sm font-medium">{t as string}</p>
                <p className="mt-0.5 text-xs text-ink-muted">{d as string}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* ROI */}
      <section id="roi" className="border-y border-line bg-canvas">
        <div className="container py-16">
          <h2 className="text-2xl font-semibold tracking-tight">What is overdue fee costing you?</h2>
          <p className="mb-8 mt-1 text-sm text-ink-muted">Move the sliders. Numbers update instantly.</p>
          <RoiCalculator />
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="container py-16">
        <h2 className="text-center text-2xl font-semibold tracking-tight">Per student. No surprises.</h2>
        <p className="mb-8 mt-1 text-center text-sm text-ink-muted">Start with fees. Add attendance and safety when you are ready.</p>
        <Pricing />
      </section>

      {/* DPDP */}
      <section id="dpdp" className="border-t border-line bg-canvas">
        <div className="container grid gap-10 py-16 lg:grid-cols-[1fr_1.2fr]">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">Children&apos;s data, handled like a bank would.</h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">
              Under the DPDP Act 2023, your school is the Data Fiduciary and {BRAND.name} is your Data Processor. We
              sign a Data Processing Agreement with every school and build the product so the safe path is the default
              path.
            </p>
            <div className="mt-6">
              <AuditDialog variant="primary" size="md" />
            </div>
          </div>
          <ul className="grid gap-3 sm:grid-cols-2">
            {[
              [Lock, "Purpose-locked data", "Fee, safety and academic data are tagged by purpose. No ads, no resale, no profiling."],
              [ShieldCheck, "OTP-verified consent", "Parents grant or revoke photo and event consent. Every change is logged."],
              [MapPinned, "No live CCTV to parents", "Safety events (boarded, reached, picked up) instead of video feeds."],
              [ServerCog, "Hosted in India", `${BRAND.hostingRegion}, encrypted at rest, role-based access, audit logs.`],
            ].map(([Icon, t, d]) => {
              const I = Icon as typeof Lock;
              return (
                <li key={t as string} className="rounded-lg border border-line bg-white p-4 shadow-card">
                  <I className="size-4 text-brand" />
                  <p className="mt-2 text-sm font-medium">{t as string}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-ink-muted">{d as string}</p>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* CTA */}
      <section className="container py-16 text-center">
        <h2 className="text-2xl font-semibold tracking-tight">See all four panels working together.</h2>
        <p className="mt-1 text-sm text-ink-muted">
          Pay a fee as a parent and watch the trustee dashboard and Tally export update in real time.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button asChild size="lg">
            <Link href="/">
              Launch Live Interactive Demo <ArrowRight />
            </Link>
          </Button>
          <AuditDialog />
        </div>
      </section>

      <footer className="border-t border-line">
        <div className="container flex flex-col gap-2 py-6 text-xs text-ink-muted sm:flex-row sm:items-center sm:justify-between">
          <span>
            © 2026 {BRAND.name}. {BRAND.tagline}.
          </span>
          <span className="font-mono num">
            {BRAND.supportWhatsApp} · {BRAND.supportEmail}
          </span>
        </div>
      </footer>
    </div>
  );
}
