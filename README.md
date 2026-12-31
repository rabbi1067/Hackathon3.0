# ShrutiSathi (শ্রুতিসাথী)

**Policy-Aware Accessible Examination Support & Scribe Coordination Platform**

- **Competition:** SEU CS SPARK 2026 Preliminary Round
- **Domain:** **Domain B — UN SDG 10: Reduced Inequalities** *(verified directly against page 3 of the official Preliminary Round Problem Booklet PDF: Domain A = SDG 8, **Domain B = SDG 10**, Domain C = SDG 17)*
- **UN Target:** **Target 10.2**
- **Repository:** https://github.com/rabbi1067/Hackathon3.0

## Submission Links (verify before portal freeze)

- **Live HTTPS App:** https://shrutisathi.abidhasan27.me *(platform URL: https://frontend-production-0f2f54ed.up.railway.app; backend: https://backend-production-5016f77c.up.railway.app — health UP verified 31 Dec 2026)*
- **Demo Video (≤ 3 min, public):** https://drive.google.com/file/d/1ab4X1QxtwsqLhz7q6bRzxxvHH-9RIxg3/view?usp=drivesdk
- **GitHub Visibility:** **Public** — verified signed-out 31 Dec 2026, judges can inspect commit history without login.
- **Exact Final Commit SHA:** Copy the latest `main` HEAD (`git rev-parse HEAD`) at portal submission; CI green verified on `5bcf4e2a8cf73df3bd7f6f12d4d150db72cf1007` before this README note.

Students who cannot write independently need a confirmed scribe, a backup and a clear way to see which approvals are still missing. ShrutiSathi brings these steps into one Bengali and English workflow.

> Use fictional data only. Registration, scheduling, eligibility, account review, consent records, reports and assignment changes use the backend. Accounts and exam examples are synthetic. SMS, email and examination centre delivery are simulated. No external identity or government verification is performed.

## Architecture (Separate Frontend & Backend)

- `/frontend` — **Next.js 15 (App Router) + React 19 + TypeScript + Tailwind CSS v4 + Lucide React + qrcode** (fonts: Inter + Noto Sans Bengali via Google Fonts/next/font)
  - Accessible Light / Dark / high contrast themes, text scaling, Bangla/English toggle, keyboard navigation, `aria-live="polite"`.
  - Same-origin `/api/v1/*` rewrite proxy to Spring Boot backend (eliminates cross-origin cookie issues).
- `/backend` — **Java 21 LTS + Spring Boot 3.4.5 (Modular Monolith) + Spring Security + Spring Data JPA + Flyway + PostgreSQL (production profile) / H2 PostgreSQL-mode (local) + OpenAPI/Swagger**
  - SOLID architecture: Strategy Pattern (`ScribeEligibilityRule`), SRP services, constructor DI, `@Version` optimistic locking, BCrypt (cost 12), HttpOnly session cookies, sliding-window rate limiting, redacted audit logs.
- `/docs` is the public guide in [the Next.js app](frontend/src/app/docs/page.tsx).

## Pre-Created Demo Credentials (Instant Access)

| Role | Email | Password | Portal |
|---|---|---|---|
| EXAMINEE | `examinee@shrutisathi.demo` | `DemoPass@2026` | `/examinee` |
| SCRIBE (Class 8) | `scribe@shrutisathi.demo` | `DemoPass@2026` | `/scribe` |
| Backup scribe | `scribe2@shrutisathi.demo` | `DemoPass@2026` | `/scribe` |
| Grade 9 example | `scribe3@shrutisathi.demo` | `DemoPass@2026` | `/scribe` |
| AUTHORITY | `authority@shrutisathi.demo` | `DemoPass@2026` | `/authority` |
| ADMIN | `admin@shrutisathi.demo` | `DemoPass@2026` | `/authority` |

## Run Locally

### Backend (Spring Boot / Java 21)
```bash
cd backend
export JAVA_HOME=/path/to/jdk-21
mvn spring-boot:run -Dspring-boot.run.profiles=local
# API: http://localhost:8080
# Swagger UI: http://localhost:8080/swagger-ui.html
# Health: http://localhost:8080/actuator/health
```

### Frontend (Next.js)
```bash
cd frontend
npm ci
npm run dev
# App: http://localhost:3000
# Docs: http://localhost:3000/docs
```

### Tests
```bash
cd backend && mvn test
cd frontend && npm run typecheck && npm run build
```

## Policy Source & Implementation Notes

- Source: [Official Bangladesh Policy on Scribe Services for Public and Class Examinations — 2025 (PDF)](https://dhakaeducationboard.gov.bd/data/20251222104111802906.pdf)
- SSC rule is configured as max **Class 8** via versioned policy table (`2025.1-BD`), never a blind `grade - 1` formula.
- Extra time: **15 min/hour**, proportional under 1 hour, minimum **10 minutes** (e.g., 180 min → 45 min, 30 min → 10 min, 90 min → 23 min).
- Unmapped exam levels return `NEEDS_AUTHORITY_REVIEW`.
- 7-day readiness tracker is an internal target; guardian consent is a platform safeguarding workflow; printed Bangla letters are drafts, not official approval certificates.

## What changed

- A shorter homepage, eligibility form, responsive header, role-specific navigation and sign-in. The project guide, setup and synthetic activity counts live under /docs. Light, night and high contrast themes use Inter and Noto Sans Bengali (Google Fonts via next/font). Accessibility settings include bigger text, line spacing, reduced motion and optional reading of up to 3,000 characters via the browser's available voices.
- Student and scribe registration uses fictional aliases. An alias signs in directly or with the @shrutisathi.demo suffix. Public registration cannot create an admin or authority. New scribes need profile verification in the admin roster.
- Students choose date and time in Dhaka, language, centre and subject. A scored shortlist explains eligibility. Active slot and availability checks, profile locking and acceptance checks protect nominations. The stored score uses the same calculation as the shortlist.
- The dashboard shows readiness progress (request and scribe nomination target at least 7 days before the exam, with a late-request warning), a practice confirmation, guardian consent status, a printable application and SOS support. Only an admin can create the clearly labelled simulated guardian SMS (demo); examinees and scribes never receive or see the consent link, and no real SMS is sent. The guardian opens that link without a login. Consent decisions cannot be submitted again after completion.
- Scribes can set or clear one continuous availability window for new assignments. They can accept and withdraw invitations. Withdrawal or authority rejection reopens affected readiness tasks, clears stale centre notification state and checks whether a backup can take over while retaining its own acceptance and approval state.
- Authorities can search and filter applications, record a reason, and issue a simulated notice after approval. Admins can verify or pause matching for a scribe and close submitted reports. Users can track their own accessibility, safety and feedback reports. Simulated notifications omit message bodies from server logs.
- Docker supplies the backend URL at frontend build time. For custom hosts set BACKEND_INTERNAL_URL before npm run build or npm run dev. The default is http://localhost:8080. Set APP_ALLOWED_ORIGINS and APP_PUBLIC_BASE_URL to the deployed HTTPS origin and APP_COOKIE_SECURE=true for HTTPS. Configure database credentials outside source control.

## Repeatable evaluation

Use Java 21, Maven, Node 22 and Python 3. Start both services as described above with an empty local H2 database. H2 data resets on restart. With Docker, use a fresh test database and run docker compose up --build. Do not use these demo accounts with personal data.

From the repository root run `python backend/smoke.py 8080` against a disposable local API. Substitute the actual API port. This creates synthetic accounts, reports and applications and changes assignment states. It checks role dashboards, signup restrictions, ownership, scribe verification, availability, report resolution, matching scores, guardian approval and replay handling, practice, print preview, centre notices, withdrawal, rejection recovery and SOS. Use a fresh instance for repeated testing to avoid shared state and login throttling.

For manual evaluation, sign in as the examinee, create a future SSC exam, nominate the two grade 8 scribes and accept each invitation in its own account. As admin, create the simulated guardian SMS (demo) for each match, open the consent page from there and consent, then approve each as the authority. Withdraw the primary. Check the promoted backup and the reopened centre task. Check the same flow using keyboard navigation, high contrast, text scaling and a screen reader. The grade 9 sample should be ineligible for SSC.

## Third-party and AI disclosure

- Frontend dependencies and versions are in frontend/package.json and package-lock.json. They include Next.js, React, TypeScript, Tailwind CSS, PostCSS, Lucide React and qrcode (browser QR rendering for zero-PII passes). Google Fonts supplies Inter and Noto Sans Bengali via next/font. Speech uses the device/browser speech service. The bundled illustration is stored as WebP at frontend/public/brand/exam.webp (the only image in frontend/public; see docs/ASSET_SOURCES.md).
- Backend versions are in backend/pom.xml and the Spring Boot dependency management it imports. Spring Web, Security, Validation, Data JPA, Actuator, Flyway, PostgreSQL, H2, springdoc and Spring test libraries support the service. Docker Compose and GitHub Actions provide environment and build configuration. The smoke script uses only Python's standard library.
- Team work vs tool contribution: problem definition, policy interpretation, product decisions, review, testing and submission are the registered team's responsibility. Tools assisted as follows — Antigravity/Gemini: scaffolding, documentation drafts and initial artwork; OpenAI Codex: implementation, tests and documentation; OpenAI ImageGen: created `frontend/public/brand/exam.webp` for this project (the only bundled image); Muse (Meta): implementation, testing and documentation; Claude: code review and a frontend/docs honesty-hardening pass. **Optional runtime AI API:** `HelpAssistantController` (`POST /api/v1/public/assistant`) can call Google Gemini (`gemini-2.5-flash`) server-side when `AI_PROVIDER_ENABLED=true` and `GEMINI_API_KEY` are configured via backend environment variables; otherwise it uses a deterministic `LOCAL_FAQ` fallback. No external student dataset is used, and no AI model decides eligibility or approval. Full disclosure: `docs/AI_DISCLOSURE.md`; asset provenance: `docs/ASSET_SOURCES.md`.
- The project-specific exam workflow combines eligibility rules, ranking, consent, backup handling, readiness, review and reporting. The app uses deterministic rules and human approval. No AI model decides eligibility. Synthetic counts are not real-world impact measurements.

## Role-by-Role Sidebar & Feature Guide

Every signed-in role opens inside a **pinned-viewport `DashboardShell`** (sidebar & header stay fixed; only the main workspace scrolls). Core **Menu** items talk to real Spring Boot APIs and Flyway-migrated database tables. Unique **Tools** items open inside the same pinned shell on `/features#<tool>` and are clearly labelled as interactive synthetic previews (never used by the backend to decide eligibility or approvals).

| Role | Section | Item | Route | What It Does | Backing |
|---|---|---|---|---|---|
| **EXAMINEE** | Menu | Overview | `/examinee?tab=overview` | Active exam summary, extra-time math, assigned Primary/Backup scribes, SOS link & Bangla print draft | Live API/DB |
| **EXAMINEE** | Menu | Analytics | `/examinee?tab=analytics` | Readiness donut ring, base vs extra time chart, candidate pool breakdown | Live API/DB |
| **EXAMINEE** | Menu | Find scribes | `/examinee?tab=scribes` | Search/filter eligible vs policy-rejected scribes (e.g., Class 9 blocked for SSC) & nominate Primary/Backup | Live API/DB |
| **EXAMINEE** | Menu | Readiness & practice | `/examinee?tab=checklist` | 7-day preparation tracker, late-request warning, evidence checklist & practice confirmation | Live API/DB |
| **EXAMINEE** | Tools | Voice request | `/features#voice` | Dictate a draft request via browser Web Speech API; examinee reviews & confirms manually | Interactive Preview |
| **EXAMINEE** | Tools | Why no match? | `/features#counterfactual` | Counterfactual radius explorer explaining what constraint change unlocks more matches | Interactive Preview |
| **EXAMINEE** | Tools | Accommodations | `/features#bundle` | Pick bundled exam accommodations (extra time, large print, quiet room, scribe) | Interactive Preview |
| **EXAMINEE** | Tools | Exam-day shield | `/features#panic` | T-2h check-in & backup promotion simulation | Interactive Preview |
| **EXAMINEE** | Tools | QR exam pass | `/features#qr` | Zero-PII QR preview (live signed Ed25519 QR pass is issued server-side via `/api/v1/features/qr-pass`) | Preview + Signed API |
| **SCRIBE** | Menu | Overview | `/scribe?tab=overview` | Single 4-card KPI strip, verified profile summary & recent invitations with Accept/Withdraw | Live API/DB |
| **SCRIBE** | Menu | Analytics | `/scribe?tab=analytics` | Reliability score donut & invitation status breakdown chart | Live API/DB |
| **SCRIBE** | Menu | Invitations | `/scribe?tab=invitations` | Searchable/filterable assignment history (`ALL`, `NOMINATED`, `ACCEPTED`, `WITHDRAWN`) | Live API/DB |
| **SCRIBE** | Menu | Availability | `/support` | Set or clear one continuous availability window for matching | Live API/DB |
| **SCRIBE** | Tools | Dictation pace | `/features#pacing` | Guided speech-rate practice so scribes and examinees align dictation speed | Interactive Preview |
| **SCRIBE** | Tools | ECA certificate | `/features#certificate` | Preview of a structured volunteer community-service certificate | Interactive Preview |
| **SCRIBE** | Tools | AAC messages | `/features#chat` | One-tap preset coordination chips with phone-number PII warning | Interactive Preview |
| **AUTHORITY** | Menu | Overview | `/authority?view=overview` | Pending review alert, live KPIs, 7-day activity trend chart, quick actions & recent feed | Live API/DB |
| **AUTHORITY** | Menu | Reviews | `/authority?view=review` | Split-pane review queue with **display-level blind mode toggle** (masks personal names on screen; API also accepts `?blind=true`) & mandatory reason approval/rejection | Live API/DB |
| **AUTHORITY** | Menu | Analytics | `/authority?view=analytics` | Approval rate, verified accounts, audit distribution & exportable reports | Live API/DB |
| **AUTHORITY** | Menu | Audit ledger | `/authority?view=activity` | Scoped immutable log showing only the authority's own actions | Live API/DB |
| **AUTHORITY** | Tools | Policy simulator | `/features#policy` | Explore versioned policy thresholds and rule diffs interactively | Interactive Preview |
| **AUTHORITY** | Tools | Centre access | `/features#centres` | Filter sample centres by ramp, lift, quiet room & large-print availability | Interactive Preview |
| **ADMIN** | Menu | Overview / Reviews | `/authority?view=overview` / `?view=review` | Operations KPIs, approval queue & admin-only **Simulated guardian SMS (demo)** link issuance | Live API/DB |
| **ADMIN** | Menu | Users | `/authority?view=users` | Search/filter user directory, edit (incl. email on non-seeded accounts), block/unblock, delete | Live API/DB |
| **ADMIN** | Menu | Requests | `/authority?view=requests` | Inspect/update examination requests across the platform (history-protected deletion returns `409`) | Live API/DB |
| **ADMIN** | Menu | Reports & analytics | `/authority?view=analytics` | Platform-wide metrics, charts & formula-safe CSV export | Live API/DB |
| **ADMIN** | Menu | Activity log | `/authority?view=activity` | Full system audit trail with IP, filters, tags & deep links to Users/Requests/Stories/Review | Live API/DB |
| **ADMIN** | Menu | SOS interests | `/authority?view=sos` | Review persisted synthetic volunteer interest records submitted via zero-PII SOS links | Live API/DB |
| **ADMIN** | Menu | Stories | `/authority?view=stories` | Create, edit, publish/hide & delete homepage **Success Stories** (public page shows 3 + `See more`) | Live API/DB (`V7`) |
| **ADMIN** | Tools | Policy simulator / Notice reader / Centre access | `/features#policy` / `#notice` / `#centres` | Interactive policy rule diffs, local-only notice speech reader (no upload/OCR), centre accessibility filters | Interactive Preview |

## Feature highlights

Subject/symbol/speed-aware matching, counterfactual no-match advice, exam-day panic-shield check-in with backup promotion, Ed25519-signed zero-PII QR pass, volunteer ECA certificate preview, voice intake draft (browser speech, user confirms), AAC preset chips, pacing practice, accommodation bundle, policy simulator/version diff, hash-chained audit ledger, strict state-machine transitions and display-level blind mode (the dashboard API also supports `?blind=true`). The `/features` page labels synthetic demonstrations as demo.

## Limits and submission checks

This is a competition build. Alias registration has no verified identity or password recovery. Profile review is manual. Guardian links do not independently authenticate guardians. SOS interest and simulated notifications do not guarantee a replacement. A school must validate the configured rules before use. No accessibility certification is claimed.

Before submitting, verify the public HTTPS app and /docs, all accounts, PostgreSQL and the exact public GitHub SHA. Record the same build in a public video up to three minutes, clearly labelling simulated delivery. Include all role credentials in the form. Keep links available through results and observe the portal deadline and freeze.

## Release audit follow-up

- New registrations are distinct from seeded demo accounts. Use fictitious details for both. Members edit their own name and avatar. Administrators can update non-seeded accounts, including email, or verify, block and delete them. Requests with match history return HTTP 409 on deletion. Unsupported content types return 415.
- Participant consent requests reuse existing status. Only an admin can rotate the simulated guardian SMS link. A repeated centre notification returns the previous state without a second dispatch. The smoke test checks these paths, registration, moderation, preference validation and QR signing.
- Pending invitations now reserve time. The V6 PostgreSQL migration adds a GiST time-window exclusion and a unique active slot index. Before migrating a populated database, review overlapping active bookings and duplicate slots. Do not drop historical data to force migration. The database role needs btree_gist available. The concurrent Java integration test uses H2 and cannot validate PostgreSQL DDL.
- The QR endpoint accepts a requestId. An authority can download a signed QR for an approved, unexpired request. Expiry, policy and extra time are server-derived. The example in /features remains unsigned. For the prod profile supply matching base64 DER Ed25519 keys through APP_QR_PRIVATE_KEY (PKCS#8) and APP_QR_PUBLIC_KEY (X.509) via secret management. Signing remains unavailable without them. Local keys rotate at restart. A verifier must trust a separately provisioned public key. No deployed or offline verifier is claimed.
- The settings page and header share a single accessibility state. Non-seeded accounts sync language, theme, reduced motion and text scale (90–150%) to the API. Other reading options stay on the device. CSV export handles spreadsheet formula prefixes. Avatar checks include decoded size and format signatures.
- Backend and frontend responses set framing, content and permissions policies. Use HTTPS termination, configure the public origin and verify response headers on the final host. Compose requires POSTGRES_PASSWORD, defaults to secure cookies and disables demo seeding by default. For an isolated judging environment explicitly set APP_DEMO_MODE=true before initializing its database. Use APP_COOKIE_SECURE=false only for local HTTP. Supply reference policies before using a non-demo database.
- The limiter is process-local. Use a shared limiter for multiple instances and trust forwarded addresses only behind a proxy that replaces incoming forwarded headers. Expired IP buckets are reclaimed, SOS reads use the general quota, and HTTP 429 includes a calculated Retry-After.
- Next.js uses PostCSS 8.5.35 and Sharp 0.35.6 via scoped overrides in the lockfile. Run `npm ci`, `npm audit`, `npm run lint`, `npm run typecheck` and `npm run build` in frontend. CI checks high-severity advisories with read-only repository permissions.
- Login uses the returned session user immediately. Late session reads cannot overwrite a role switch. Only four public directory and overview reads use the 30-second cache. Transient gateway failures get one retry on reads only. The overview counts active profiles in SQL.
- The judging admin has full ADMIN permissions. Successful changes persist. The dashboard reports denied actions without simulating success. All admins are prevented from demoting themselves or modifying protected seed accounts. A block request must specify its state. Demo login is disabled when APP_DEMO_MODE is false, including after a previous judging deployment.
- Flyway V9 adds three shared Bangla notices once. It creates no private history, users or fake applications. Keep judging data synthetic and separate from any real deployment. Public admin credentials grant actual write access.
- To exercise the whole HTTP path, use a fresh disposable PostgreSQL database, the prod profile, demo mode and both test QR keys as described in docs/DEPLOYMENT.md. Build the frontend with BACKEND_INTERNAL_URL pointing at the test backend. Run `python backend/smoke.py 3000` through the local frontend. The test writes and deletes synthetic records, checks persisted role changes and verifies consent retries. Never run it against the public deployment.
- OpenAI Codex assisted with these audit changes, integration tests and documentation. The judging criteria and public links still require operator verification. No production uptime, assistive technology certification or public deployment is implied.
