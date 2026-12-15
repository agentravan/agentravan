# VidyaFlow – Fee Autopilot, Safety & Admin for Indian K-12 schools

Interactive demo built with Next.js 14 (App Router), TypeScript, Tailwind CSS and shadcn-style Radix components.

## Run locally

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # production build (zero TypeScript / ESLint errors)
```

## Deploy to Vercel

Push the folder to GitHub and import it in Vercel. No environment variables are needed.
Optional: set `NEXT_PUBLIC_BRAND_NAME` to white-label the product name (see `src/config/brand.ts`).

## Routes

| Route | What it is |
| --- | --- |
| `/` | Marketing page: hero, ROI calculator, 3-step workflow, pricing, DPDP section, audit booking |
| `/login` | Phone OTP (demo OTP `123456`) / email sign-in + 1-click role switcher |
| `/dashboard/trustee` | KPIs, expected vs collected chart, defaulter heatmap, safety pulse, private expense control |
| `/dashboard/admin` | Student master, CSV import, WhatsApp reminder sequence, instalment requests, receipts + Tally XML, DPDP consent register, circulars |
| `/dashboard/teacher` | Mobile-first 30-second attendance (offline mode), homework broadcast, OTP + photo gate pass |
| `/dashboard/parent` | UPI QR / intent payment, receipts (PDF), safety timeline, trip-scoped live bus map, OTP consent toggle |

## Try the cross-panel flow

1. Parent: pay Aarav's Q3 fee of ₹12,500. The trustee KPIs and live feed update, and the receipt appears in Admin › Receipts & Tally.
2. Teacher: mark Aarav absent. The parent timeline shows the absence and a safety alert, because he had already entered through the gate.
3. Admin: run Autopilot. Simulated parents pay through the link over the next few seconds.
4. Admin: export Tally XML. Exported receipts are marked Synced.

State lives in React Context and is persisted to `localStorage`, and it stays in sync across tabs. Use **Reset** in the header to restore the seed data.

## Structure

```
src/
  app/                    routes (landing, login, dashboard/*)
  components/ui           Button, Card, Badge, Dialog, Switch, Slider, Tabs …
  components/{admin,parent,landing,shared}
  context/SchoolContext.tsx   shared state, derived KPIs, all actions
  data/mockSchoolData.ts      deterministic ~1,250-student CBSE dataset (seeded PRNG)
  data/types.ts
  utils/tallyExport.ts        Tally Prime receipt-voucher XML builder
  utils/receiptPdf.ts         jsPDF receipt (amount in Indian words)
  utils/messages.ts           WhatsApp template bodies, UPI intent + short link
```

## Production notes

- The demo date is fixed at 15 Dec 2026 (`DEMO_TODAY`) so the overdue ageing is reproducible.
- Payment confirmation, OTP delivery and WhatsApp sending are simulated. In production, connect a payment gateway webhook, an SMS/OTP provider and a WhatsApp BSP.
- The "DPDP readiness" score is an internal checklist, not a legal certification.
