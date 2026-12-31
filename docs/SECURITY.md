# Security Architecture — ShrutiSathi

- **Authentication:** Server-side `HttpOnly` + `SameSite=Lax` session cookie (`Secure` in production). Session ID regenerated on login to prevent session fixation. No tokens in `localStorage`.
- **Passwords:** BCrypt with cost factor 12.
- **Authorization & BOLA Prevention:** Role-based route guards (`EXAMINEE`, `SCRIBE`, `AUTHORITY`, `ADMIN`) plus per-resource ownership checks in `ExaminationController` and `MatchController`. `CurrentUserStateFilter` re-reads account state on each request so blocking, deletion, or role changes take effect immediately.
- **CORS & Origin Validation:** Exact origin allowlist via `APP_ALLOWED_ORIGINS` plus `OriginValidationFilter`, which rejects browser-initiated state-changing requests (`POST`/`PUT`/`PATCH`/`DELETE`) carrying an untrusted `Origin` header (`403 INVALID_ORIGIN`).
- **Rate Limiting:** `RateLimitFilter` enforces per-IP limits on credential-posting endpoints (`POST /api/v1/auth/login`, `/register`, `/forgot-password`: `20/min`), `/api/v1/sos/*` (`10/min`), and default routes (`600/min`). In-memory sliding windows are appropriate for a single instance; multi-instance deployments should back this with a shared store.
- **Privacy-Safe SOS & Safeguarding Tokens:** Only SHA-256 hashes are stored in the database. Public SOS responses omit examinee names, phones, disability details, and certificates. Guardian consent links indicate `TOKEN_POSSESSION_ONLY_UNVERIFIED` (possession of a demo link is not independent identity verification).
- **Audit Logging:** Sensitive actions record actor, action, resource, timestamp, and hash-linked redacted details in `audit_logs`. The hash chain is serialized with an in-JVM lock suitable for single-instance deployment; multi-instance production deployments should use a database advisory lock or serializable sequence.
- **Zero Secrets in Repo:** Only `.env.example` templates are committed; real credentials belong in host secret managers.
