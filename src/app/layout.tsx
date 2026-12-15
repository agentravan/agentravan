import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/600.css";
import "@fontsource/inter/700.css";
import "@fontsource/jetbrains-mono/400.css";
import "@fontsource/jetbrains-mono/500.css";
import "./globals.css";
import { SchoolProvider } from "@/context/SchoolContext";
import { BRAND } from "@/config/brand";

export const metadata: Metadata = {
  title: `${BRAND.name} – Fee Autopilot for Indian Schools`,
  description:
    "Recover overdue school fees on autopilot with WhatsApp + UPI reminders, Tally XML sync and DPDP Act 2023 ready consent records.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#1E40AF",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  // Reading the request headers opts every page into dynamic rendering, so Next.js
  // can stamp the per-request CSP nonce (set in middleware) on its own scripts.
  headers().get("x-nonce");
  return (
    <html lang="en-IN">
      <body>
        <SchoolProvider>{children}</SchoolProvider>
      </body>
    </html>
  );
}
