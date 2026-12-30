# AI & Third-Party Disclosure — ShrutiSathi

## Generative AI Tools Used
- **Antigravity / Gemini:** Used for scaffolding code, drafting documentation, and generating two local editorial illustrations. All architecture decisions, policy checks, code review, testing, and competition submission remain the responsibility of the registered team.

## Open-Source Libraries & Frameworks
- **Frontend:** Next.js 15, React 19, TypeScript, Tailwind CSS v4, Lucide React, Zod.
- **Backend:** Java 21 LTS, Spring Boot 3.4.5, Spring Security, Spring Data JPA, Spring Validation, Spring Actuator, Flyway, PostgreSQL Driver, H2 (local demo), SpringDoc OpenAPI 2.8.6.

## Simulated / Synthetic Elements
- All user accounts, scribe profiles, examination requests, and audit entries seeded in `DemoDataSeeder` are **synthetic demo data**.
- SMS/OTP alerts for guardian consent, SOS volunteer notifications, and exam centre emails are **explicitly simulated** in `SimulatedNotificationAdapter`.
