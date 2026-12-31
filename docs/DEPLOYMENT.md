# Deployment Guide — ShrutiSathi

## Backend (Railway / Docker)
- Build context: `/backend`
- Dockerfile: `/backend/Dockerfile` (multi-stage JDK 21 → JRE 21 Alpine non-root)
- Required env vars:
  - `SPRING_PROFILES_ACTIVE=prod`
  - `SPRING_DATASOURCE_URL` (PostgreSQL JDBC URL with `sslmode=require`)
  - `SPRING_DATASOURCE_USERNAME`
  - `SPRING_DATASOURCE_PASSWORD`
  - `APP_ALLOWED_ORIGINS=https://shrutisathi.me`
  - `APP_PUBLIC_BASE_URL=https://shrutisathi.me`
  - `APP_COOKIE_SECURE=true`
  - `APP_COOKIE_SAMESITE=Lax`
  - `APP_DEMO_MODE=false` *(keep `false` in real production; opt in only for synthetic judging environments)*
  - `APP_TRUST_FORWARDED_HEADERS=false` *(set `true` only behind a trusted proxy overwriting `X-Forwarded-For`)*
  - `AI_PROVIDER_ENABLED=false` *(optional: set `true` and supply `GEMINI_API_KEY` server-side for Help Assistant)*
  - `GEMINI_API_KEY=` *(optional; never expose to frontend)*
- Health endpoint: `GET /actuator/health` (readiness/liveness probes enabled)
- Flyway runs automatically on startup in `prod` with `spring.jpa.hibernate.ddl-auto=validate`.

## Frontend (Cloudflare Pages / Node Host)
- Root directory: `/frontend`
- Build command: `npm ci && npm run build`
- Env vars:
  - `BACKEND_INTERNAL_URL=https://api.shrutisathi.me`
  - `NEXT_PUBLIC_APP_NAME=ShrutiSathi`

## Local Development
- **Quick start (H2 PostgreSQL-mode, zero setup):** backend defaults to `SPRING_PROFILES_ACTIVE=local` with synthetic demo data (`APP_DEMO_MODE=true`).
- **Local PostgreSQL + Docker Compose:**
```bash
POSTGRES_PASSWORD=change-me-local docker compose up --build
```
- Never commit `.env` or `.env.local` files; copy from `backend/.env.example` and `frontend/.env.example`.
