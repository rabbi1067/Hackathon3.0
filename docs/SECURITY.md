# Security Architecture — ShrutiSathi

- **Authentication:** Server-side `HttpOnly` + `SameSite=Lax` session cookie (`Secure` in production). Session ID regenerated on login to prevent session fixation. No tokens in `localStorage`.
- **Passwords:** BCrypt with cost factor 12.
- **Authorization & BOLA Prevention:** Role-based route guards (`EXAMINEE`, `SCRIBE`, `AUTHORITY`, `ADMIN`) plus per-resource ownership checks in `ExaminationController` and `MatchController`.
- **Rate Limiting:** `RateLimitFilter` enforces sliding-window per-IP limits on `/api/v1/auth/*` (20/min), `/api/v1/sos/*` (10/min), and default routes (120/min).
- **Privacy-Safe SOS & Safeguarding Tokens:** Only SHA-256 hashes are stored in the database. Public SOS responses omit examinee names, phones, disability details, and certificates.
- **Audit Logging:** Sensitive actions record actor, action, resource, timestamp, and redacted details in `audit_logs`.
- **Zero Secrets in Repo:** Only `.env.example` templates are committed; real credentials belong in host secret managers.
