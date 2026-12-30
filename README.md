# ShrutiSathi (শ্রুতিসাথী)

**Policy-Aware Accessible Examination Support & Scribe Coordination Platform**

- **Competition:** SEU CS SPARK 2026 Preliminary Round
- **Domain:** **Domain B — UN SDG 10: Reduced Inequalities**
- **UN Target:** **Target 10.2**
- **Repository:** https://github.com/rabbi1067/Hackathon3.0

> **Honesty & Scope Notice:** Only **ShrutiSathi** is implemented in this competition build. Long-term ShomotaSetu modules (DressAble AI, MedAssist, MoveAble, VoiceBridge, LearnAble, WorkBridge, SafeConnect, CareCircle) are roadmap-only. All accounts, SMS/OTP notices, exam records, and documents are **synthetic / simulated demo data**.

## Architecture (Separate Frontend & Backend)

- `/frontend` — **Next.js 15 (App Router) + React 19 + TypeScript + Tailwind CSS v4 + Lucide React**
  - Accessible Light / Dark / **High-Contrast 7:1 Yellow-Black** themes, text scaling, Bangla/English toggle, keyboard navigation, `aria-live="polite"`.
  - Same-origin `/api/v1/*` rewrite proxy to Spring Boot backend (eliminates cross-origin cookie issues).
- `/backend` — **Java 21 LTS + Spring Boot 3.4.5 (Modular Monolith) + Spring Security + Spring Data JPA + Flyway + PostgreSQL (Supabase prod) / H2 PostgreSQL-mode (local) + OpenAPI/Swagger**
  - SOLID architecture: Strategy Pattern (`ScribeEligibilityRule`), SRP services, constructor DI, `@Version` optimistic locking, BCrypt (cost 12), HttpOnly session cookies, sliding-window rate limiting, redacted audit logs.
- `/docs` — [HLD.md](docs/HLD.md), [SECURITY.md](docs/SECURITY.md), [DEPLOYMENT.md](docs/DEPLOYMENT.md), [ASSET_SOURCES.md](docs/ASSET_SOURCES.md), [AI_DISCLOSURE.md](docs/AI_DISCLOSURE.md).

## Pre-Created Demo Credentials (Instant Access)

| Role | Email | Password | Portal |
|---|---|---|---|
| EXAMINEE | `examinee@shrutisathi.demo` | `DemoPass@2026` | `/examinee` |
| SCRIBE (Class 8) | `scribe@shrutisathi.demo` | `DemoPass@2026` | `/scribe` |
| AUTHORITY | `authority@shrutisathi.demo` | `DemoPass@2026` | `/authority` |
| ADMIN | `admin@shrutisathi.demo` | `DemoPass@2026` | `/authority` |

## Run Locally

### Backend (Spring Boot / Java 21)
```bash
cd backend
export JAVA_HOME=/path/to/jdk-21
mvn spring-boot:run
# API: http://localhost:8080
# Swagger UI: http://localhost:8080/swagger-ui.html
# Health: http://localhost:8080/actuator/health
```

### Frontend (Next.js)
```bash
cd frontend
npm install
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

## Third-Party & AI Disclosure

See [docs/AI_DISCLOSURE.md](docs/AI_DISCLOSURE.md) and the live `/docs` page.
