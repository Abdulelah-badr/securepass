# ADR-005: Server-side sessions in HttpOnly cookies instead of JWT

**Status:** Accepted

**Context.** The plan allows "secure sessions or JWT". The app is a single web client behind one origin.

**Decision.** Random 256-bit tokens in `HttpOnly; Secure; SameSite=Strict` cookies; only SHA-256 hashes are stored in
MongoDB with a TTL index. CSRF defence: SameSite=Strict plus an Origin allow-list on state-changing requests.

**Consequences.** Logout, password reset and admin disabling revoke sessions immediately (hard with stateless JWTs).
Tokens are unreadable by JavaScript, limiting XSS impact. Requires the single-origin deployment (Vercel rewrites).
