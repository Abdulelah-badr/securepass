# Security Design and Threat Model

## Assets

1. **Passwords submitted for analysis**: the most sensitive asset. Must never be stored, logged or sent to the Node.js backend.
2. **Account passwords**: stored only as Argon2id hashes.
3. **Session tokens and reset tokens**: stored only as SHA-256 hashes.
4. **Analysis history**: scores and issue codes linked to a user.
5. **Admin capabilities**: policy changes, user management.

## Trust boundaries

Browser ↔ Vercel edge ↔ {analysis engine, Node API} ↔ MongoDB, and analysis engine ↔ HIBP.
The analysis engine is the only server-side component that ever holds an analysed password, and only in memory for
the length of one request.

## STRIDE

| Threat | Example | Mitigation | Where |
|---|---|---|---|
| Spoofing | Credential stuffing, session theft | Argon2id hashes; per-IP rate limits; per-account lockout; random 256-bit session tokens in HttpOnly, Secure, SameSite=Strict cookies; tokens hashed at rest; session rotation on login; all sessions ended on password reset | `server/src/controllers/authController.js`, `security/` |
| Spoofing | User enumeration | Identical login errors and timing (dummy hash verification); identical forgot-password response | `authController.js` |
| Tampering | Forged history or statistics | Engine signs summaries with HMAC-SHA256; Node verifies signature, 15-min age, schema (enum codes) and one-time `jti` | `core/signing.py`, `security/analysisToken.js` |
| Tampering | NoSQL operator injection | Strict zod schemas (strings only, unknown fields rejected); Express 5 "simple" query parser; regex search input escaped | `validation/schemas.js`, `app.js` |
| Tampering | CSRF | SameSite=Strict cookies + Origin/Referer allow-list on every state-changing request | `middleware/csrf.js` |
| Repudiation | Untraceable admin actions | Audit events for auth, policy, admin and account actions (no payloads, no IPs), with retention TTL | `services/audit.js` |
| Information disclosure | Password leakage | Engine never logs bodies; custom 422 handler strips FastAPI's `input` echo; Node never receives analysed passwords; results contain codes and indexes only; `Cache-Control: no-store`; no password in URL/storage (verified in browser test) | `main.py`, `routes.py`, `Analyzer.jsx` |
| Information disclosure | Breach-check leakage | k-anonymity: only the 5-char SHA-1 prefix leaves the engine; `Add-Padding` hides response size; prefix never logged | `analyzers/breach.py` |
| Information disclosure | Stack traces / internals | Generic 500 responses; logs record method, path and error type only | `errorHandler.js`, `main.py` |
| Denial of service | Request floods, huge bodies, slow analysis | Rate limits on both services; body limits (8 KB engine, 10 KB API); 256-char password cap; analysis of max-length input < 50 ms; HIBP timeout 3 s | `core/middleware.py`, `app.js` |
| Elevation of privilege | Regular user calling admin API | `requireRole('admin')` server-side on every admin route; role not accepted at registration; admins can't demote/delete themselves; last admin can't be deleted | `middleware/auth.js`, `routes/index.js` |

## Additional controls

- **Security headers**: helmet on the API; CSP, HSTS, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy: no-referrer` on the frontend (`client/vercel.json`) and engine.
- **Password reset tokens** travel in the URL fragment (`#token=`), which browsers don't send to servers or in `Referer`, and the page removes it from the address bar immediately.
- **CSV export** neutralises spreadsheet formula injection.
- **Secrets** come from environment variables; production refuses to start without a ≥32-character signing secret.

## Design decisions that trade off risk

1. **The engine receives full passwords.** Pattern analysis needs the plaintext. The alternative, client-side-only
   analysis, would remove this exposure entirely but conflicts with the plan's architecture. Mitigated by keeping
   the engine stateless, log-free and narrowly scoped. Documented as a future improvement (WASM/JS engine).
2. **Real-time feedback is client-side only.** Keystrokes are never sent; the full analysis runs on explicit submit,
   so partial passwords don't travel (see ADR-002).
3. **In-memory rate limiting in the engine** is per-process. With several instances, move it to a shared store.
4. **`TRUST_PROXY`** must match the real number of proxies, or rate limits can be bypassed with forged
   `X-Forwarded-For`. Keep the engine reachable only through the Vercel rewrite where possible.

## Residual risks / known limitations

- A malicious or compromised engine deployment could log passwords; users must trust the operator (true of any server-side checker).
- Starter word and common-password lists are small; replace them with larger ranked lists for production (see `data-sources.md`).
- Development mailer prints reset links to the console; production needs a real email provider.
- No MFA for SecurePass accounts yet.
