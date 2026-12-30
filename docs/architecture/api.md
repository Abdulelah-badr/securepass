# API Reference

All responses are JSON unless stated. Errors use `{ "error": "CODE", "message": "...", "details"?: [{ "field", "message" }] }`.
Validation errors never echo submitted values.

## Analysis engine (Python, FastAPI)

Interactive OpenAPI docs: `GET /docs` (disable in production with `ENABLE_DOCS=false`).

| Method | Path | Purpose | Limits |
|---|---|---|---|
| GET | `/health` | Health check | – |
| POST | `/analyze` | Analyse a password | 60/min/IP, body ≤ 8 KB, password 1–256 chars |
| POST | `/generate` | Generate a password or passphrase | 60/min/IP |
| GET | `/docs` | OpenAPI UI | – |

### POST /analyze

```json
{
  "password": "string (1-256)",
  "userInputs": ["optional name/email strings, max 5"],
  "checkBreach": true,
  "policy": { "minimumLength": 12, "maximumLength": 128, "blockCommonPasswords": true,
              "blockBreachedPasswords": true, "blockPersonalInfo": true,
              "maxRepeatedCharacters": 3, "minimumStrengthLevel": "Strong" }
}
```

Response (abridged):

```json
{
  "length": 12,
  "characterSets": { "lowercase": 7, "uppercase": 1, "digits": 3, "symbols": 1, "other": 0 },
  "score": 12, "strengthLevel": "Very Weak",
  "entropyBits": 10.4, "naiveEntropyBits": 78.8, "guessesLog10": 3.13,
  "issues": [{ "code": "COMMON_PASSWORD", "severity": "high" }, { "code": "SEQUENCE", "severity": "medium" }],
  "recommendations": [{ "code": "USE_LONGER" }, { "code": "UNIQUE_PER_ACCOUNT" }],
  "crackTimes": [{ "scenario": "online_throttled", "guessesPerSecond": 0.0278, "seconds": 49000, "display": "13 hours", "assumption": "..." }],
  "segments": [{ "start": 0, "end": 12, "kind": "dictionary" }],
  "breach": { "status": "found|not_found|unavailable|disabled|skipped", "count": 4211 },
  "policyCompliance": { "compliant": false, "rules": [{ "rule": "minimumLength", "passed": true, "required": 12 }] },
  "summaryToken": "base64url(json).base64url(hmac)"
}
```

The response contains no characters of the password. `segments` holds index ranges, which only the browser
that already has the password can turn back into text.

### POST /generate

`{ "mode": "password", "length": 8-128, "lowercase", "uppercase", "digits", "symbols", "excludeAmbiguous" }` or
`{ "mode": "passphrase", "words": 4-12, "separator": "-"|"_"|"."|" "|"", "capitalize", "includeNumber" }`
→ `{ "mode", "password", "entropyBits" }`. Responses carry `Cache-Control: no-store`.

## Application API (Node.js, Express): `/api`

Session: HttpOnly `sp_session` cookie (SameSite=Strict, Secure in production). State-changing requests must come
from an allowed `Origin` (CSRF defence).

| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| GET | `/api/health` | – | Health check |
| POST | `/api/auth/register` | – | Register (`name`, `email`, `password`) and start a session |
| POST | `/api/auth/login` | – | Sign in (lockout after 5 failures for 15 min) |
| POST | `/api/auth/logout` | – | End the current session |
| GET | `/api/auth/me` | user | Current user |
| POST | `/api/auth/forgot-password` | – | Email a reset link (same response whether or not the account exists) |
| POST | `/api/auth/reset-password` | – | Set a new password with a one-time token; ends all sessions |
| GET | `/api/profile` | user | Profile |
| PUT | `/api/profile` | user | Update `name` / `email` (email change needs `currentPassword`) |
| PUT | `/api/profile/password` | user | Change password; ends other sessions |
| DELETE | `/api/profile` | user | Delete account + history + sessions (needs `currentPassword`) |
| GET | `/api/history?page&limit` | user | Own history, newest first |
| POST | `/api/history` | user | Save `{ summaryToken }` from the engine |
| GET | `/api/history/summary` | user | Own statistics (distribution, common issues, 30-day trend) |
| GET | `/api/history/report` | user | CSV download |
| DELETE | `/api/history/:id` | user | Delete one entry |
| DELETE | `/api/history` | user | Delete all own entries |
| GET | `/api/policies` | – | Current password policy |
| PUT | `/api/policies` | admin | Update policy |
| GET | `/api/admin/users?page&limit&search` | admin | List users |
| PATCH | `/api/admin/users/:id` | admin | Change `role` / `disabled` |
| DELETE | `/api/admin/users/:id` | admin | Delete a user and their data |
| GET | `/api/admin/statistics` | admin | Aggregate statistics |
| GET | `/api/admin/audit-logs?page&limit&action` | admin | Audit events |

Rate limits: 300 req/min/IP overall, 20 per 15 min on register/login, 10 per 15 min on recovery, password change
and account deletion.
