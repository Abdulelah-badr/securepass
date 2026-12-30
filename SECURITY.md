# Security Policy

## Reporting a vulnerability

Please **do not** open a public issue for security problems. Use GitHub's private vulnerability reporting
("Security" tab → "Report a vulnerability") with steps to reproduce and the affected component. Expect an
acknowledgement within 7 days.

Only test against your own local or staging deployment. Testing someone else's deployment without permission is
not authorised.

## Scope

- `python-engine/`: analysis, breach checking, generation
- `server/`: authentication, sessions, authorisation, history, administration
- `client/`: browser handling of passwords and sessions

## How SecurePass handles sensitive data

| Data | Handling |
|---|---|
| Passwords submitted for analysis | Sent only to the analysis engine, processed in memory, never stored or logged. Never sent to the Node.js API. |
| Breach lookups | k-anonymity: only the first 5 hex characters of the SHA-1 hash leave the engine, with response padding |
| Generated passwords | Returned to the browser only; never stored or logged |
| Account passwords | Argon2id (19 MiB, t=2, p=1) PHC hashes |
| Session and reset tokens | 256-bit random values; only SHA-256 hashes stored; TTL-expired |
| Analysis history | Score, level, entropy, issue/recommendation codes, breached flag; HMAC-verified |
| Audit events | Action, outcome, user id, timestamp; no request bodies or IPs; retention TTL (default 180 days) |

## Hardening checklist for deployers

- [ ] Strong, unique `ANALYSIS_SIGNING_SECRET` (≥ 32 chars), identical on engine and server
- [ ] `NODE_ENV=production` / `ENVIRONMENT=production` (Secure cookies, HSTS, startup checks)
- [ ] `CLIENT_ORIGINS` and `ALLOWED_ORIGINS` set to the exact frontend origin
- [ ] `TRUST_PROXY` matches the real number of proxies
- [ ] `ENABLE_DOCS=false` on the engine in production
- [ ] MongoDB Atlas IP allow-list and least-privilege user
- [ ] Email provider configured for password resets
- [ ] Dependencies reviewed (`npm audit`, `pip-audit`) before each release

Full threat model: [docs/security/threat-model.md](docs/security/threat-model.md).
