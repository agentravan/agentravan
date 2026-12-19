# CLAUDE.md: VidyaFlow

This is the guide for anyone who edits this repository, whether an AI agent or a developer.
Read it before you change anything. The **Rules for future edits** in section 9 are binding.

---

## 1. Project overview

VidyaFlow is a SaaS app for Indian K-12 private schools, built with Next.js 14 (App Router), TypeScript and Tailwind. It covers:

- **Campus gate (`/`)**: the sign-in screen: the campus arch photo, doors that swing open, a frosted-glass login card, today's greeting and date, and the Gita / Ramayan Thought of the Day. It also links to **New Registration** and first-time activation.
- **Super Admin (`/dashboard/superadmin`)**: user accounts, the parent registration queue, the audit log and the security policy.
- **Trustee / Principal (`/dashboard/trustee`)**: fee KPIs, the defaulter heatmap, the safety pulse, private expense control and the registration queue.
- **School Admin / Accountant (`/dashboard/admin`)**: Fee Autopilot (WhatsApp + UPI), CSV import, receipts, Tally XML, the DPDP consent register, circulars, parent access and gate settings.
- **Teacher (`/dashboard/teacher`)**: 30-second offline-first attendance, homework, and gate passes verified by a server OTP.
- **Parent (`/dashboard/parent`)**: UPI fee payment, receipts, the trip-scoped safety timeline, and media consent changed by server OTP.

### Two layers. Know which one you are touching.

| Layer | Where | What | Trust |
|---|---|---|---|
| **Security layer** | `src/server/*`, `src/app/api/*`, `src/middleware.ts`, `src/lib/security/*` | Users, sessions, OTP, RBAC, registrations, approvals, audit log | **Authoritative.** It runs on the server and is the only source of truth for who you are and what you may do. |
| **Demo data layer** | `src/data/mockSchoolData.ts`, `src/context/SchoolContext.tsx` | Synthetic fee, attendance, transport and expense data, kept in React Context + `localStorage` | **Not trusted.** It is a synthetic demo dataset and holds no real student data. See the residual risk in section 6.4. |

---

## 2. Folder structure

```
src/
  middleware.ts                Edge: CSP nonce, /dashboard RBAC from the signed cookie, CSRF origin check
  app/
    page.tsx                   Campus gate (login, registration, festival/Gita engine, transitions)
    product/page.tsx           Marketing page (ROI calculator, pricing)
    login/page.tsx             Redirects to "/"
    dashboard/
      layout.tsx               <SessionGate>: loads /api/auth/me and renders only for a valid session
      superadmin|trustee|admin|teacher|parent/page.tsx
    api/
      auth/login               password, then (weekly) OTP, then session
      auth/otp/verify|resend
      auth/activate/start|complete   first-time activation and forgot password (OTP, then set password)
      auth/logout, auth/me
      registrations            POST public request; GET staff queue
      registrations/status     public status (needs id + mobile)
      registrations/[id]/decision   approve | hold | reject (dual control)
      users, users/[id]        Super Admin account management
      audit                    Super Admin audit log
      consent/otp/send|verify  parent media consent by OTP
      gatepass/otp/send|verify teacher gate pass by guardian OTP
  server/                      SERVER-ONLY ("server-only" import guard)
    env.ts                     config + secrets from env; fails closed
    store.ts                   Upstash Redis / Vercel KV (REST) or in-memory (local only)
    crypto.ts                  scrypt passwords, CSPRNG OTP, HMAC OTP hashing, random IDs
    session.ts                 session, weekly device-trust and step cookies
    otp.ts, otpProviders.ts    OTP lifecycle + MSG91 / Twilio / WhatsApp / console(dev)
    rateLimit.ts, audit.ts, users.ts, registrations.ts, authFlow.ts, http.ts
  lib/security/                shared by Edge, server and UI (no secrets)
    token.ts                   HMAC-SHA256 signed tokens (Web Crypto)
    rbac.ts                    roles, panel access map, approver slots
    passwordPolicy.ts
  components/gate/             PhotoGate (photo, door intro, walk-in zoom), GateInfo (greeting, date,
                               Thought of the Day), LoginCard, RegistrationDrawer, LiveClock,
                               ConnectingOverlay, useGateContext
  components/{admin,parent,landing,shared,ui}
  data/calendarEngine.ts       festivals, jayantis, national days, Gita/Ramayan thoughts
  context/SessionContext.tsx   client view of the server session (display only)
  context/SchoolContext.tsx    synthetic demo data store
scripts/hash-password.mjs      generates SUPERADMIN_PASSWORD_HASH
```

---

## 3. Gate animation, festival logic and registration flow

### 3.1 Gate (`components/gate/PhotoGate.tsx`, `GateInfo.tsx`, `app/page.tsx`)

- **Scene:** one photo, `public/gate/campus-gate.jpg` (2688 × 1512, laid out in 1344 × 756 design pixels): the brick-and-sandstone arch with the iron gates open and the school block visible behind the courtyard (so it shows through the glass card). The source image's baked-in title, clock and card were removed; the card area was rebuilt from the courtyard (patch-based inpainting) plus a rectified copy of the photo's own brick building, and the image was upscaled 2× (EDSR).
- **Motion:**
  1. **Intro:** two closed wrought-iron doors (SVG over the opening) swing back in 3D after 0.45 s (`rotateY ±80°`, 1.3 s) and hand over to the open gates in the photo; the glass card rises into the gateway as they open.
  2. **Walk-in:** a valid login fades the card, zooms the scene 1.45× through the arch into a warm light, then "Connecting to Next-Gen School OS…", then `router.replace(home)`.
  - Only `transform` and `opacity` animate. **Skip animation** shows during the intro and the walk-in. `prefers-reduced-motion` or the saved skip setting start with the gates open and go straight to the workspace after login.
- **Overlays:**
  - school name engraved in gold on the lintel;
  - glass live-status widget top right (date, LIVE + ticking clock, "School Portal Active");
  - **today's greeting + Hindi date** (`GreetingPlaque` under the arch; `GreetingChip` in the phone's top band). On a festival day it shows the festival greeting and message instead;
  - **Thought of the Day** (`ThoughtDock`, bottom left; open by default on wide screens, a pill elsewhere): Bhagavad Gita / Valmiki Ramayan / Ramcharitmanas verse in Devanagari, transliteration, meaning and takeaway;
  - the frosted-glass login card over the gateway.
- **Login card:** crest (shield, rising sun, open book, ribbon), school name, "Student & Staff Login", "Login to Enter Campus", User ID / Admission No. and Password, amber "Login & Enter School", "Forgot Password? | Contact Support", plus **New parent? Request access** and **First login? Activate**. The glass is light (blur 9 px, low tint) so the campus shows through.
- **Framing (`.vf-stage`, `.vf-card`, `.vf-ground`, `.vf-plaque`, `.vf-greet-chip`, `.vf-thought` in `globals.css`):** landscape covers the screen and puts the card over the gateway (it moves up on short screens). Portrait keeps the arch, lintel and gates at the top under a slim band (greeting chip left, clock right), the card over the gateway, the paving continuing to the bottom edge, and the thought pill at the bottom. No dark bars.
- **Changing the photo:** keep 16:9 and update `IMG`, `ARCH`, `OPENING` and the title position in `PhotoGate.tsx`, and the offsets in `globals.css`.

### 3.2 Date-aware content (`data/calendarEngine.ts`)

- `festivalFor(date)`:
  - **Lunar festivals** (`LUNAR_FESTIVALS`) are listed per year. Their dates move every year, so **add next year's dates before each session.** The 2026 dates come from the central government holiday list and Drik Panchang.
  - **Fixed observances** (`FIXED`) repeat every year by `MM-DD`: Republic Day, Independence Day, Teachers' Day, Gandhi Jayanti and Children's Day.
- **Festival day:** `festivalFor` returns the festival and a theme (`saffron`, `diya`, `tricolour`, `spring`, `peacock`). The gate shows the festival greeting and message in place of the time-of-day greeting (no garlands on the arch).
- **Normal day:** a time-of-day greeting (सुप्रभात / Good Morning …) plus the **Thought of the Day** (`thoughtFor`). It rotates by day of the year through curated verses from the Bhagavad Gita, the Valmiki Ramayan and the Ramcharitmanas. Each verse shows the Devanagari text, a transliteration, the meaning and a practical takeaway, with the source and reference.
- **Per-school settings:** Admin › Settings toggles `festivalThemes` and `dailyThoughts`, and sets the thought source (`both`, `gita` or `ramayan`).
- **Date:** the gate always uses the device date (any demo override is cleared on the gate).
- **Adding a festival:** add an entry to `LUNAR_FESTIVALS` (`YYYY-MM-DD`) or to `FIXED` (`MM-DD`), with a `theme` of `saffron`, `diya`, `tricolour`, `spring` or `peacock`. Keep the messages respectful and factual. Do not add deity illustrations made with code; use a licensed artwork file if you need one.

### 3.3 New Registration, then Principal & Admin approval

1. **Parent submits** (`POST /api/registrations`, public).
   - **Fields:** parent name, relation, mobile, student name, class/section and admission number.
   - **Consent checkbox** (DPDP) is required.
   - **Bot protection:** a honeypot field, plus rate limits of 5 per hour per IP and 3 per day per mobile.
   - **Server-side matching:** the server matches the admission number against school records and computes name, class and phone-on-file checks. The client never supplies these.
   - **Response:** only `{ id, status }`. The ID is non-sequential (`REG-XXXXXXXXXX`).
2. **Parent waits.** The drawer shows *"Pending Approval from Principal & School Admin"*. The status check (`/api/registrations/status`) needs both the request ID and the mobile number. It returns only the status, the two approval flags and, once approved, the Parent ID. It never returns school data.
3. **Review.** The queue appears in the Trustee, Admin and Super Admin panels and refreshes every 15 s.
   - Approval needs the admission number, name and class to match.
   - **Dual control:**
     - The Principal (trustee role) fills the *principal* slot and the School Admin fills the *admin* slot. A Super Admin may fill an empty slot.
     - **The same person can never fill both slots.**
     - Reject from either reviewer closes the request. Hold pauses it.
4. **Provisioning.** When both slots are filled, the server creates the parent account. It has a `PAR-SVN-<adm>[-n]` login ID, the student ID bound server-side, and status `pending_activation`.
5. **Activation.** *First login? Activate* on the gate starts the flow:
   - The parent enters their mobile and gets an OTP on the registered mobile.
   - They set a strong password and are signed in.
   - **No password is ever created by staff or sent over SMS.**

---

## 4. Authentication, Super Admin and weekly OTP

### 4.1 Roles and RBAC (`lib/security/rbac.ts`)

`superadmin`, `trustee` (Principal), `admin` (School Admin / Accountant), `teacher`, `driver` (Transport, bound to one `busNumber`), `parent`, `frontoffice`, `librarian`, `student` (bound to one `studentId`, like a parent), `warden` (Hostel) and `hr` (HR & Payroll).

| Panel | Roles allowed |
|---|---|
| `/dashboard/superadmin` | superadmin |
| `/dashboard/trustee` | trustee, superadmin |
| `/dashboard/admin` | admin, superadmin |
| `/dashboard/teacher` | teacher, superadmin |
| `/dashboard/driver` | driver, superadmin |
| `/dashboard/parent` | parent only (bound to their own child) |
| `/dashboard/frontoffice` | frontoffice, superadmin |
| `/dashboard/library` | librarian, superadmin |
| `/dashboard/student` | student only (bound to their own record) |
| `/dashboard/hostel` | warden, superadmin |
| `/dashboard/hr` | hr, superadmin |

**Permission matrix:** `MODULES` × `ACTIONS` (view, create, edit, delete, approve, export) in `rbac.ts`, with `DEFAULT_MATRIX`. The Super Admin edits it in Super Admin › Permissions (`/api/permissions`, stored at `rbac:matrix`). The Super Admin row is fixed. APIs that change server data call `requirePerm(role, module, action)` (`server/permissions.ts`); the Pabbly routes do. In the UI, `usePerms()` hides sidebar modules without `view` and hides buttons; that is cosmetic for the synthetic demo panels.

RBAC is enforced at three points:

1. **Edge middleware:** checks the page route against the signed cookie. Unknown `/dashboard/*` paths are denied.
2. **Every API route:** `requireSession([...roles])` re-reads the session from the store. It also checks the account status, the token version and the role.
3. **The UI:** the header shows only the panels you may open. This is cosmetic only.

### 4.2 Super Admin

- Super Admins are defined **only** in environment variables: `SUPERADMIN_LOGIN_ID` and `SUPERADMIN_MOBILE`, plus the optional `SUPERADMIN_PASSWORD_HASH`.
- They are created once at bootstrap. The bootstrap is idempotent per store, using a `bootstrap:v1` key.
- If no hash is set, the Super Admin activates by OTP on first login.
- The API refuses to create, disable or edit any Super Admin. A Super Admin also cannot edit their own account.
- **Super Admin can:**
  - Create trustee, admin, teacher and parent accounts. Every account starts as `pending_activation`, and the person sets their own password through OTP.
  - Disable or enable an account.
  - **Revoke** an account: this bumps its `tokenVersion`, which signs it out of every session and device.
  - **Reset** an account: this forces it back through OTP activation.
  - View the audit log.

### 4.3 Login and weekly OTP flow (all on the server)

```
POST /api/auth/login {identifier, password}
  ├─ per-IP limit (30 / 15 min) + per-identifier lockout (5 failures → 15 min, keyed by ID even if it doesn't exist)
  ├─ scrypt verify (dummy hash for unknown IDs → equal timing); generic "Invalid ID or password"
  ├─ device trusted? (signed vf_device cookie: same user, same tokenVersion, verified < OTP_REVERIFY_DAYS) → session
  └─ else: create OTP challenge → deliver to user's registered mobile → vf_pending cookie → {next:"otp", masked}
POST /api/auth/otp/verify {code}
  └─ success → session cookie + vf_device (7 days) ; activation → vf_activate → set password
```

OTP rules, in `server/otp.ts`:

- **Generation:** 6 digits from `crypto.randomInt` (the CSPRNG).
- **Storage:** only an HMAC of the code is stored (`hashOtp`). The code itself is never stored, never logged (except by the console provider, see below) and **never returned by any API**.
- **Expiry:** `OTP_TTL_SECONDS`, 300 by default.
- **Attempts:** `OTP_MAX_ATTEMPTS`, 5 by default. An atomic counter tracks them, and the challenge is destroyed when they run out.
- **Sending limits:**
  - 1 send per 45 s per account and purpose
  - 5 sends per hour per account and purpose
  - 20 sends per hour per IP
- **Comparison:** constant time. The challenge is bound to a subject, so an OTP for one user or student cannot verify another.

OTP providers are set with `OTP_PROVIDER`:

- **`msg91`:** India, needs a DLT-approved template.
- **`twilio`**
- **`whatsapp`:** Meta Cloud API, using an Authentication template.
- **`console`:** prints to the **server terminal only**. It is refused on Vercel and in production, unless `ALLOW_CONSOLE_OTP=true` is set off Vercel.

**DEMO_MODE:** every OTP is redirected to `OTP_REDIRECT_TO`, so synthetic phone numbers never text a real family.

### 4.4 Sessions and cookies

| Cookie | Content | Flags | Lifetime |
|---|---|---|---|
| `vf_session` | signed `{sid, uid, role, ver, studentId, exp}` + server record `sess:<sid>` | HttpOnly, Secure (prod), SameSite=Lax, Path=/ | `SESSION_HOURS` (12) |
| `vf_device` | signed `{uid, did, ver, verifiedAt}` | HttpOnly, Secure, Lax | `OTP_REVERIFY_DAYS` (7) |
| `vf_pending` | signed `{cid, uid, purpose}` | HttpOnly, Path=/api/auth | OTP TTL |
| `vf_activate` | signed `{uid}` | HttpOnly, Path=/api/auth | 10 min |

- **Signing:** every cookie uses HMAC-SHA256 with keys derived per purpose from `SESSION_SECRET`.
- **Revocation:** logout deletes the server record. A password change, revoke, reset or disable bumps `tokenVersion`, which ends every session and every device trust.

---

### 4.5 Workspace UI and Showcase mode

- **Glass workspace:** `components/shell/AppShell.tsx` puts `theme-glass` on `<body>`. Colours are CSS variables (`globals.css`), so light cards turn into dark glass without per-page edits. The sidebar items are hash links (`#attendance`, `#safety`…) handled by `useHash`.
- **Driver panel:** route progress, manifest (manual / RFID boarding), SOS and breakdown alerts. Alerts appear on the Principal and Admin panels and the bus position on the Parent panel **when they share the same browser** (demo store is `localStorage`).
- **Admin onboarding:** an Admin may create `teacher` and `driver` accounts only (`POST /api/users`). Everything else is Super Admin.
- **AI calling demo** (Admin › Automations › Test AI calling): "Talk to AI in browser" uses the browser's own speech recognition and voice (no server, nothing stored); "Start test call" sends `voice_call_reminder` to Pabbly, which calls Bolna (`api.bolna.ai/call`, agent "VidyaFlow AI Caller"). On Bolna's trial, only numbers verified once by SMS OTP can be called.
- **Pabbly automations** (Admin › Automations): per-event webhook URLs stored on the server (`integrations:pabbly`), only `https://*.pabbly.com` accepted (SSRF guard), test ping, and fee-recovery batches (WhatsApp/SMS or AI voice call). In DEMO_MODE every phone number in a payload is replaced by `OTP_REDIRECT_TO`.
- **Showcase mode** (`SHOWCASE_MODE=true` **and** `DEMO_MODE=true`) exists only for a public demo link with no SMS provider:
  - demo accounts are seeded **active** with the shared `SHOWCASE_PASSWORD_HASH` (password never in code);
  - the weekly OTP step is skipped, and a banner says so on every workspace page;
  - all OTP sends (consent, gate pass, activation) refuse with `SHOWCASE_NO_SMS`;
  - the Super Admin may set a starting password when creating an account, so it is active at once (real links always use OTP activation);
  - signed-in seeded demo accounts (`USR-DEMO-*`) get a **Try another role** switcher (`/api/demo/switch`); accounts visitors create cannot use it;
  - the in-memory store is allowed on Vercel, so sessions are stateless and state resets per instance.
  - **Never** combine Showcase mode with real families, real staff or a real OTP provider.

## 5. Security headers and transport

- **CSP (in middleware):** a per-request nonce with `script-src 'self' 'nonce-…' 'strict-dynamic'`.
  - `frame-ancestors 'none'`, `object-src 'none'`, `base-uri 'self'` and `form-action 'self'`.
  - `upgrade-insecure-requests` on HTTPS.
  - Styles allow `'unsafe-inline'`, because Tailwind and inline transforms need it.
  - The root layout reads `headers()`, so every page renders dynamically and receives the nonce.
- **Other headers (in `next.config.mjs`):**
  - HSTS (2 years, preload), `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`.
  - `Permissions-Policy` allows `microphone=(self)` only, for the in-browser AI call demo (Admin › Automations). Camera, geolocation and payment stay off.
  - `Referrer-Policy: strict-origin-when-cross-origin`, COOP and CORP set to same-origin, and a restrictive `Permissions-Policy`.
  - `Cache-Control: no-store` on `/api/*`.
- **CSRF:**
  - SameSite=Lax cookies.
  - Middleware rejects any unsafe method on `/api/*` whose `Origin` or `Sec-Fetch-Site` is cross-site.
  - Handlers accept only `application/json` (no form posts), capped at 8 KB.
- **Errors:** `route()` maps errors to safe messages. There are no stack traces, and configuration errors show a generic message in production.

---

## 6. Red-team audit: findings and fixes

I ran an offensive pass against the previous build and against this one. `e2e/redteam.py` (run locally) automates **52 checks**, and all of them pass.

### 6.1 Findings in the previous build (all fixed)

| # | Vulnerability | Severity | Fix |
|---|---|---|---|
| 1 | **Authentication was cosmetic.** Hard-coded demo OTP `123456` in client code; "quick demo" buttons and a role switcher entered any panel without credentials. | Critical | Real server auth (password + OTP), signed HttpOnly session, Edge RBAC + per-API role checks. Demo buttons and the open role switcher removed. |
| 2 | **OTPs embedded in the frontend.** Consent OTP `482913` in the parent UI; gate-pass OTPs (`4417`, `9032`) shipped in the seed data and displayed. | Critical | All OTPs are generated, delivered and checked on the server; the OTP field was removed from client data; no API returns a code. |
| 3 | **Self-approval / privilege escalation.** Registration requests and approvals lived in `localStorage`; anyone could approve their own request in DevTools. | Critical | Requests and decisions are on the server, approvers must be trustee/admin/superadmin, **dual approval by two different people**, and parents cannot call the decision API (403). |
| 4 | **IDOR on the parent portal.** The child shown was chosen by a `localStorage` value; editing it showed another family's child. | High | The student ID is bound to the parent account at provisioning and read only from the server session. |
| 5 | **No brute-force protection** on login or OTP. | High | Lockout per identifier, per-IP limits, OTP attempt cap with atomic counter, send cooldowns, 429 + `Retry-After`. |
| 6 | **Account enumeration** through login and activation answers. | Medium | Identical responses; decoy OTP challenges for unknown or disabled accounts; scrypt against a dummy hash to equalise timing; lockout keyed by identifier whether or not it exists. |
| 7 | **No CSRF defence** (needed once cookies exist). | Medium | SameSite=Lax, Origin / Sec-Fetch-Site check, JSON-only bodies. |
| 8 | **No CSP / security headers.** | Medium | Nonce CSP + full header set (section 5). |
| 9 | **Spreadsheet formula injection** in the consent CSV export. | Medium | Cells quoted, and `= + - @` prefixed with `'`. |
| 10 | **Unvalidated CSV import names** (stored-XSS vector if ever rendered unsafely). | Low | Names restricted to letters, spaces and `.'-`. React escaping kept; no `dangerouslySetInnerHTML` anywhere. |
| 11 | **Demo SMS to real people.** Synthetic records contain random but real-looking mobiles. | Medium | `DEMO_MODE` redirects every OTP to `OTP_REDIRECT_TO`. |

### 6.2 Findings while building the new layer (fixed before release)

| # | Issue | Fix |
|---|---|---|
| 12 | An in-memory store on Vercel would split OTPs, sessions and lockouts across instances. | Refuses to start without Redis on Vercel (fails closed). |
| 13 | A missing `SESSION_SECRET` would fall back to a random per-process key, mismatching Edge and Node. | Now required everywhere; fails closed. |
| 14 | OTP attempt counter race (parallel guesses). | Atomic `INCR` counter per challenge. |
| 15 | Random ID modulo bias. | 32-symbol alphabet (256 % 32 = 0). |
| 16 | Super Admin creation or demotion via API. | Blocked; env-only. Super Admins cannot be disabled or edited through the API, and no user can edit themselves. |
| 17 | A teacher could request gate-pass OTPs for any student (SMS spam, data probing). | Teachers are scoped to their `classKey`; 20 per hour per teacher. |
| 18 | Forged role in the cookie payload. | HMAC signature + server session lookup + role/version match → 401. |
| 19 | Verbose errors. | `route()` wrapper; generic 500/503; audit entries mask IP and mobile. |
| 20 | `upgrade-insecure-requests` broke local HTTP testing. | Sent only on HTTPS. |

### 6.3 What `e2e/redteam.py` verifies

- **Unauthenticated access:** 401 on every protected API, and a redirect away from `/dashboard/*`.
- **CSRF:** cross-site POSTs are blocked (403), and form-encoded POSTs are rejected (415).
- **Enumeration:** identical answers for unknown and real IDs, on both login and activation.
- **Brute force:** a 5-failure lockout (423), and 5 wrong OTPs burn the challenge so the right code no longer works.
- **No OTP leaks:** no OTP appears in any API response or in the audit log.
- **Passwords:** weak passwords are rejected, and session cookies are HttpOnly.
- **Weekly OTP:** a trusted device skips the OTP; a new device must verify.
- **Registration input:** an XSS payload in a name is rejected, and so is a request without consent.
- **Registration IDs and status:** IDs are non-sequential, and a status check with the wrong mobile returns 404.
- **Teacher and parent access:** 403 on admin and super admin APIs, and redirects away from other panels.
- **Gate passes:** a teacher outside the student's class is blocked.
- **Dual approval:**
  - The same admin cannot approve twice (409).
  - The second approval provisions the account.
  - An approved parent cannot log in until they activate by OTP.
- **Parent binding:** the parent session is bound to the linked student.
- **Tampering and admin limits:**
  - A tampered cookie returns 401.
  - A revoked session returns 401 immediately.
  - A Super Admin cannot be created or disabled through the API.
  - Oversized bodies return 413.

### 6.4 Residual risks (accepted for demo, MUST be addressed before real data)

1. **Analytics data is client-side and synthetic.** The demo dataset (`mockSchoolData.ts`) ships in the JS bundle, and demo actions persist in `localStorage`. This is acceptable **only** because every record is synthetic. **Before any real student data is used**, move fees, attendance, transport, expenses and consent into server APIs. Each must be filtered by role, class and child, and the client store must be deleted. *Any authenticated user can read the bundle.*
2. **No CAPTCHA** on registration. A honeypot and rate limits are in place. Add Cloudflare Turnstile or hCaptcha for public production.
3. **IP rate limits behind school NAT** may throttle a whole campus. Tune the limits, or key on device + identifier.
4. **`style-src 'unsafe-inline'`** is required by the current styling.
5. **No approval notification by SMS/email yet.** Parents use the status check. Add a non-OTP notification template.
6. **Showcase mode trades security for a frictionless demo** (see 4.5). It must never hold real data.
7. **Dependencies:** run `npm audit` and keep Next.js on the latest 14.2.x patch (currently 14.2.35).

---

## 7. Environment variables

See `.env.example` for the full list.

| Variable | Required | Notes |
|---|---|---|
| `SESSION_SECRET` | **Yes** | 32+ random characters (`openssl rand -base64 48`). Rotating it signs everyone out. |
| `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` (or `KV_REST_API_URL` / `KV_REST_API_TOKEN`) | **Yes on Vercel** | Upstash Redis integration. |
| `SUPERADMIN_LOGIN_ID`, `SUPERADMIN_MOBILE` | Yes | Bootstrap Super Admin. |
| `SUPERADMIN_PASSWORD_HASH` | No | From `npm run hash-password`; otherwise activate by OTP. |
| `OTP_PROVIDER` + provider keys | **Yes in production** | `msg91`, `twilio` or `whatsapp`. |
| `OTP_REVERIFY_DAYS` | No | Default 7. |
| `OTP_TTL_SECONDS`, `OTP_MAX_ATTEMPTS`, `SESSION_HOURS`, `LOGIN_MAX_FAILURES`, `LOCKOUT_MINUTES` | No | Policy tuning. |
| `DEMO_MODE`, `OTP_REDIRECT_TO` | Demo only | Synthetic data; every OTP goes to one phone. |
| `DEMO_SEED_USERS`, `DEMO_USER_MOBILE` | Demo only | Seeds `svn.principal`, `svn.accounts`, `svn.teacher8b`, `svn.driver4` and `PAR-SVN-0412` as `pending_activation`. |
| `NEXT_PUBLIC_DEMO_MODE` | Demo only | Shows the date/festival simulator. Not a secret. |
| `SHOWCASE_MODE`, `SHOWCASE_PASSWORD_HASH` | Public demo only | See 4.5. Hash from `npm run hash-password`. Skips OTP. |
| `ALLOW_CONSOLE_OTP` | Local only | Allows the console OTP provider with `next start` off Vercel. |

**Never** put a secret in a `NEXT_PUBLIC_*` variable.

---

## 8. Local setup, testing and Vercel deployment

### 8.1 Local

```bash
npm install
cp .env.example .env.local     # set SESSION_SECRET, SUPERADMIN_*, OTP_PROVIDER=console
npm run dev                    # http://localhost:3000
npm run check                  # lint + typecheck + production build
```

To sign in locally:

1. On the gate, choose *First login? Activate*.
2. Enter `SUPERADMIN_LOGIN_ID`.
3. Read the OTP **in your terminal**, from the line `[vidyaflow:dev-otp] …`.
4. Set a password.

### 8.2 Deploy to Vercel

1. **Push the repo** to GitHub, then Vercel › *Add New Project* › import it. The framework is auto-detected, with build `next build` and Node 18+.
2. **Add the Redis store:** Vercel › Storage / Marketplace › *Upstash for Redis*, connected to this project. This injects `KV_REST_API_URL` and `KV_REST_API_TOKEN`.
3. **Set the environment variables** per environment (Production / Preview):
   - `SESSION_SECRET` (a different one for Preview and Production)
   - `APP_URL`
   - `SUPERADMIN_LOGIN_ID` and `SUPERADMIN_MOBILE`
   - `OTP_PROVIDER` and its keys
4. **Deploy**, then open the URL. Activate the Super Admin through *First-time login*. The OTP arrives by SMS or WhatsApp.
5. **Add staff** in Super Admin › Users. Each person activates their own account through OTP.
6. **Domain:** Vercel › Domains › add `portal.yourschool.in`, then add the CNAME at your DNS provider. Set `APP_URL` to match.
7. **Protect Preview deployments:** Vercel › Settings › Deployment Protection › *Vercel Authentication*, so preview URLs are not public.

### 8.3 Running a live demo for a school, safely

- Use a **separate Vercel project or environment** with its own `SESSION_SECRET` and Redis database.
- Set `DEMO_MODE=true`, `OTP_REDIRECT_TO=<presenter's phone>`, `DEMO_SEED_USERS=true`, `DEMO_USER_MOBILE=<any 10-digit base>` and `NEXT_PUBLIC_DEMO_MODE=true`.
- Use a real OTP provider. The console provider is blocked on Vercel. A Twilio trial works if the presenter's number is verified.
- **Before the meeting:** activate the demo accounts (`svn.principal`, `svn.accounts`, `svn.teacher8b`, `PAR-SVN-0412`). Every OTP arrives on the presenter's phone.
- **Live script:**
  1. Show the gate and the walk-in.
  2. Submit a New Registration from a phone.
  3. Approve it as the Principal, then as the Admin.
  4. Activate the parent, pay the fee and show the trustee KPI update.
- **Never** enable `DEMO_MODE` on a deployment that holds real families' data.

---

## 9. Rules for future edits (binding)

1. **Never put OTPs, passwords, API keys or secrets in client code**, seed data, logs, API responses or `NEXT_PUBLIC_*` variables. Do not add a "show OTP" or "demo OTP" shortcut, even for testing. Use the console provider locally instead.
2. **Every new API route** must:
   - live under `src/app/api/`
   - be wrapped in `route()`
   - call `requireSession([...roles])`, unless it is deliberately public and rate-limited
   - parse input with `readJson()` and validate every field
   - export `runtime = "nodejs"`
3. **Every new dashboard page** needs an entry in `PANEL_ACCESS` (`lib/security/rbac.ts`). Unknown `/dashboard/*` routes are denied by default; keep it that way.
4. **Authorization comes from the server session**: `user.role`, `user.studentId` and `user.classKey`. Never take it from request bodies, query strings or `localStorage`.
5. **Keep dual control:** account provisioning from a registration needs two different approvers in two different slots.
6. **Super Admins stay env-only.** Do not add API paths that create, promote or edit Super Admins.
7. **Hash secrets at rest:**
   - Store OTPs only as HMACs, and passwords only as scrypt.
   - Compare in constant time.
   - Keep the attempt limits and cooldowns.
8. **No `dangerouslySetInnerHTML`**, no `eval`, and no inline `<script>`. Keep the CSP nonce flow. If you add third-party scripts, load them with the nonce and add them to the CSP deliberately.
9. **Do not weaken the middleware:**
   - Keep the origin check on unsafe methods.
   - Keep the `/dashboard` guard.
   - Keep the security headers.
10. **Audit-log** every security-relevant action. Mask mobiles and IPs, and never log codes or passwords.
11. **Real data requires the server data layer** (section 6.4 #1). Do not import real student data into `mockSchoolData.ts` or `localStorage`.
12. **Motion:**
    - Animate only `transform` and `opacity`.
    - Respect `prefers-reduced-motion`.
    - Keep **Skip animation**.
13. **Festival content:**
    - Keep it respectful and sourced.
    - Update `LUNAR_FESTIVALS` every year.
    - Do not draw deities in code.
14. **Before every merge:** `npm run check` must pass with zero errors, and `python3 e2e/redteam.py` against a local `next start` must report all checks passing.
