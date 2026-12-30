# High-Level Design (HLD) — ShrutiSathi

```text
User Browser (Mobile / Desktop / Screen Reader)
  │
  ▼ HTTPS
Cloudflare Edge / CDN / WAF (Production)
  │
  ▼
Frontend: Next.js App Router (frontend/)
  │  Same-origin /api/v1/* rewrite proxy (HttpOnly session cookie)
  ▼
Backend: Spring Boot 3.4.5 Modular Monolith (backend/)
  ├── RateLimitFilter (sliding window per IP + route group)
  ├── Spring Security (BCrypt, HttpOnly cookie, RBAC)
  ├── EligibilityPolicyService (SOLID Strategy: ScribeEligibilityRule)
  ├── ScribeMatchingService (Hard filters + soft score + atomic backup promotion)
  ├── GuardianConsentService (hashed opaque tokens + expiry + attempt cap)
  ├── SosService (zero-PII public link + interest queue)
  ├── ReadinessTrackerService (7-day internal milestone target)
  ├── AuthorityController (human decision + audit trail)
  └── SimulatedNotificationAdapter (explicitly labeled demo SMS/email)
  │
  ▼
PostgreSQL (Supabase prod w/ Flyway V1__init.sql) / H2 PostgreSQL-mode (local)
```

## Scaling & Trade-Offs

- **Strong Consistency:** Policy evaluation, primary/backup reservation, withdrawal promotion, and authority approvals (`@Transactional` + `@Version` optimistic locking).
- **Eventual Consistency:** Notifications and non-critical telemetry.
- **Future Triggers:** Introduce Redis when horizontal scaling requires shared rate limiting/sessions; RabbitMQ when async notification throughput warrants a broker.
