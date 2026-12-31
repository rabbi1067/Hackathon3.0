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

## Judging database checklist (fresh DB, synthetic data only)
- Use a **fresh, empty PostgreSQL database** for judging; never point the judging deploy at a database with real user data. All seeded centres, notices, stories and accounts are synthetic/demo data.
- Set `APP_DEMO_MODE=true` **before first boot** (with `SPRING_PROFILES_ACTIVE=prod`). The demo seeder only runs on an empty user table: if demo mode is off at first boot, or a real user registers first, demo accounts/policy/centres/notices/stories will not seed and judges cannot log in.
- Flyway migrations **V1–V8** run automatically on startup in `prod` (`ddl-auto=validate`); the database user must be able to create extensions — migrations require the **`btree_gist`** extension to be available/creatable.
- Set `SPRING_DATASOURCE_URL/USERNAME/PASSWORD` (no defaults in prod — missing one crash-loops), `APP_ALLOWED_ORIGINS` and `APP_PUBLIC_BASE_URL` to the exact submitted frontend origin, and `APP_COOKIE_SECURE=true`.
- Behind the Next.js proxy all judges share one rate-limit bucket: raise `APP_RATE_LIMIT_AUTH_PER_MINUTE` (e.g. 120) and `APP_RATE_LIMIT_DEFAULT_PER_MINUTE` (e.g. 3000) for judging, or set `APP_TRUST_FORWARDED_HEADERS=true` only behind a trusted proxy that overwrites `X-Forwarded-For`.
- Verify before submitting: `GET /actuator/health` is UP, all demo-role logins work on the live frontend URL, and `GET /api/v1/public/overview` on the frontend origin returns JSON.
- `BACKEND_INTERNAL_URL` is baked into the frontend at **build time** — set the real backend URL before building and rebuild/redeploy if it changes.
