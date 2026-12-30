# AI & Third-Party Disclosure — ShrutiSathi

## Generative AI Tools Used
- **Antigravity / Gemini:** Used for scaffolding code, drafting documentation, and generating two local editorial illustrations. All architecture decisions, policy checks, code review, testing, and competition submission remain the responsibility of the registered team.

## Open-Source Libraries & Frameworks
- **Frontend:** Next.js 15, React 19, TypeScript, Tailwind CSS v4, Lucide React, Zod.
- **Backend:** Java 21 LTS, Spring Boot 3.4.5, Spring Security, Spring Data JPA, Spring Validation, Spring Actuator, Flyway, PostgreSQL Driver, H2 (local demo), SpringDoc OpenAPI 2.8.6.

## Simulated / Synthetic Elements
- All user accounts, scribe profiles, examination requests, and audit entries seeded in `DemoDataSeeder` are **synthetic demo data**.
- SMS/OTP alerts for guardian consent, SOS volunteer notifications, and exam centre emails are **explicitly simulated** in `SimulatedNotificationAdapter`.
- **OpenAI Codex / Muse (Meta AI):** Assisted with redesign, feature implementation, testing and documentation during the round. All output was reviewed by the team; no AI model decides eligibility or approval.
- **OpenAI ImageGen:** Created `frontend/public/brand/exam.webp`. Sharp converted illustrations to WebP. Google Fonts supplies Manrope and Noto Sans Bengali.
- **Browser Web Speech API:** Voice intake draft and read-aloud use the device/browser speech service; the user confirms any draft before saving. No Gemini API call is made by the voice intake in this build.
- **qrcode (npm):** Renders zero-PII QR pass / certificate codes in the browser. QR payloads are Ed25519-signed server-side; no secret is placed in the browser.
- The `/features` page demonstrations are labelled demo/simulated where they use synthetic data. Impact Wall stories are labelled demo stories pending consented real stories.
