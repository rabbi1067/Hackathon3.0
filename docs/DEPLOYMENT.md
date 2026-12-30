# Deployment Guide — ShrutiSathi

## Backend (Railway / Docker)
- Build context: `/backend`
- Dockerfile: `/backend/Dockerfile` (multi-stage JDK 21 → JRE 21 Alpine non-root)
- Required env vars:
  - `SPRING_PROFILES_ACTIVE=prod`
  - `SPRING_DATASOURCE_URL` (Supabase PostgreSQL JDBC URL with `sslmode=require`)
  - `SPRING_DATASOURCE_USERNAME`
  - `SPRING_DATASOURCE_PASSWORD`
  - `APP_ALLOWED_ORIGINS=https://shrutisathi.me`
  - `APP_COOKIE_SECURE=true`
- Health endpoint: `GET /actuator/health`

## Frontend (Cloudflare Pages / Node Host)
- Root directory: `/frontend`
- Build command: `npm ci && npm run build`
- Env vars:
  - `BACKEND_INTERNAL_URL=https://api.shrutisathi.me`
  - `NEXT_PUBLIC_APP_NAME=ShrutiSathi`

## Local Docker Compose
```bash
docker compose up --build
```
