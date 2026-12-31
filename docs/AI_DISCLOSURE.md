# AI & Third-Party Disclosure — ShrutiSathi

## Team work vs tool contribution

**Registered team:** problem definition, policy interpretation, product
decisions, code review, testing, and competition submission are the team's
responsibility. Every tool output below was reviewed by the team before use.

**Tools that assisted:**

- **Antigravity / Gemini:** scaffolding code, drafting documentation, and
  generating initial local editorial illustrations.
- **OpenAI Codex:** implementation, tests, and documentation assistance.
- **OpenAI ImageGen:** created `frontend/public/brand/exam.webp` for this
  project (the only bundled image; see `docs/ASSET_SOURCES.md`).
- **Muse (Meta):** implementation, testing, and documentation assistance.
- **Claude:** code review and a frontend/docs honesty-hardening pass
  (removing dead/unused items, aligning disclosures, labelling simulated
  features).

No AI model decides eligibility or approval. Matching and policy outcomes are
deterministic backend rules with human authority decisions. An optional
runtime **Help Assistant** (`POST /api/v1/public/assistant`, implemented in
`HelpAssistantController`) can call the Google Gemini REST API
(`gemini-2.5-flash`) server-side when `AI_PROVIDER_ENABLED=true` and
`GEMINI_API_KEY` are configured in backend environment variables (never
hardcoded or exposed to the browser); when unset or unavailable, it falls back
honestly to a deterministic `LOCAL_FAQ` responder. Voice intake and read-aloud
use the device/browser Web Speech API, and the user confirms any draft before
saving. No external student dataset is used.

## Open-source libraries & frameworks

- **Frontend** (versions in `frontend/package.json` / `package-lock.json`):
  Next.js 15, React 19, TypeScript, Tailwind CSS v4 with PostCSS, Lucide
  React (icons), and qrcode (browser QR rendering for zero-PII passes; QR
  payloads are Ed25519-signed server-side, no secret in the browser).
- **Backend** (versions in `backend/pom.xml`): Java 21 LTS, Spring Boot
  3.4.5 (Web, Security, Data JPA, Validation, Actuator), Flyway, PostgreSQL
  driver, H2 (local demo), springdoc OpenAPI 2.8.6, Spring test libraries.
- **Fonts:** Inter and Noto Sans Bengali, supplied by Google Fonts via
  `next/font` (see `frontend/src/app/layout.tsx`).
- **Tooling:** Docker / Docker Compose and GitHub Actions provide
  environment and build configuration. The smoke script
  (`backend/smoke.py`) uses only Python's standard library.

## Simulated / synthetic elements (labelled in UI and docs)

- All user accounts, scribe profiles, examination requests, and audit
  entries seeded for the demo are **synthetic demo data**. Use fictional
  data only.
- Guardian SMS/consent notices, SOS volunteer notifications, and exam
  centre notifications are **simulated** — no real SMS or email is sent.
  The guardian consent link is admin-only and labelled "Simulated guardian
  SMS (demo)"; examinees and scribes see consent status only.
- The `/features` page demonstrations run on synthetic in-browser data and
  are labelled demo/simulated where they do so. Demo stories on the home
  page are labelled demo stories pending consented real stories.
- Printed Bengali applications are drafts, not official approvals.
- Accessibility: the build is designed towards WCAG 2.2 AA; it is **not**
  WCAG certified and no accessibility badge is claimed.
