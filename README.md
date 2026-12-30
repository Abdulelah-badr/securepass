# SecurePass: Advanced Password Security Analyzer

SecurePass analyses password strength the way attackers think about it. It looks for dictionary words, names,
dates, keyboard walks, sequences, repeats and leet-speak, estimates how many guesses an attacker would need, checks
breach data with k-anonymity, and gives standards-based advice (NIST SP 800-63B, OWASP).

![Analyzer](screenshots/03-analyzer-weak.png)

## Features

- **Pattern-aware strength analysis**: minimum-guess estimation over detected patterns, five strength levels,
  a 0–100 score, and a view of "how an attacker would see it".
- **Breach detection**: Have I Been Pwned range API with k-anonymity (only 5 hex characters of a SHA-1 hash leave the server).
- **Guessing scenarios**: worst-case time to guess under four documented attack models.
- **Secure generator**: random passwords and passphrases from the OS CSPRNG (`secrets`).
- **NIST-aligned policies**: length, blocklists, breach and personal-info checks; no composition rules.
- **Accounts**: Argon2id hashing, server-side sessions, lockout, password recovery, role-based access.
- **History and dashboards**: signed, password-free summaries; trends; CSV reports; admin statistics and audit log.
- **Accessible UI**: responsive, keyboard-friendly, light/dark themes, English and Arabic (RTL).

## Privacy by design

| Where | What happens to an analysed password |
|---|---|
| Browser | Instant checks run locally while typing; the full analysis is sent only when you press Analyze |
| Analysis engine | Analysed in memory, never stored or logged; validation errors never echo it |
| Breach check | Only the first 5 characters of its SHA-1 hash are sent to HIBP |
| Node.js API / MongoDB | **Never receive it.** History stores an HMAC-signed summary of scores and issue codes |

## Architecture

```mermaid
flowchart LR
    B[React] -->|/engine passwords| E[FastAPI engine]
    B -->|/api accounts, history| N[Express API]
    E -->|SHA-1 prefix| H[(HIBP)]
    N --> M[(MongoDB)]
```

Details: [architecture](docs/architecture/architecture.md) · [API](docs/architecture/api.md) ·
[threat model](docs/security/threat-model.md) · [analysis algorithm](docs/security/analysis-algorithm.md) ·
[decisions (ADRs)](docs/decisions) · [requirements](docs/requirements) · [test plan](docs/testing/test-plan.md) ·
[test results](docs/testing/test-results.md) · [traceability](docs/testing/traceability.md)

## Tech stack

React 19 · Vite 7 · Tailwind CSS 4 · Node.js 24 · Express 5 · Mongoose 8 · zod · Python 3.12+ · FastAPI · Pydantic 2 ·
httpx · MongoDB · pytest · node:test · Supertest · mongodb-memory-server

## Getting started (local development)

Prerequisites: **Node.js 24.7+**, **Python 3.12+**, and MongoDB (Docker or a local install).

```bash
# 1. MongoDB
docker compose up -d            # or run your own MongoDB on 127.0.0.1:27017

# 2. Shared secret (paste the same value into both .env files below)
python -c "import secrets; print(secrets.token_urlsafe(48))"

# 3. Analysis engine  ->  http://localhost:8000/docs
cd python-engine
python -m venv .venv
.venv\Scripts\activate          # Windows  (macOS/Linux: source .venv/bin/activate)
pip install -r requirements-dev.txt
copy .env.example .env          # macOS/Linux: cp .env.example .env  -> set ANALYSIS_SIGNING_SECRET
uvicorn app.main:app --reload --port 8000 --env-file .env

# 4. Node.js server  ->  http://localhost:4000/api/health
cd ../server
npm install
copy .env.example .env          # set ANALYSIS_SIGNING_SECRET (same value)
npm run dev
# optional: create the first admin (prompts for a password)
#   PowerShell:  $env:ADMIN_EMAIL="you@example.com"; npm run seed:admin

# 5. React client  ->  http://localhost:5173
cd ../client
npm install
npm run dev
```

The Vite dev server proxies `/api` to port 4000 and `/engine` to port 8000, so everything runs on one origin,
exactly like production.

## Tests

```bash
cd python-engine && pytest --cov=app/analyzers --cov-report=term-missing
cd server && npm test && npm run test:integration
cd client && npm test
```

Current results and coverage: [docs/testing/test-results.md](docs/testing/test-results.md).

## Deployment

| Component | Host | Config |
|---|---|---|
| React | Vercel (root: `client/`) | `client/vercel.json`: rewrites `/api` and `/engine` to Render, plus security headers |
| Express API | Render | `render.yaml` → `securepass-server` |
| FastAPI engine | Render | `render.yaml` → `securepass-engine` |
| Database | MongoDB Atlas | restrict network access; least-privilege DB user |

Steps: create the Atlas cluster → deploy `render.yaml` as a Blueprint and set `MONGODB_URI` and
`ANALYSIS_SIGNING_SECRET` (same value on both services) → update the Render URLs in `client/vercel.json` and the
Vercel URL in `render.yaml` → deploy `client/` on Vercel → seed an admin → run the production checks in the
[test plan](docs/testing/test-plan.md). Check current free-tier limits first: free Render services sleep when idle.

## Known limitations

- Starter word lists are small; swap in larger ranked lists for production ([data sources](docs/security/data-sources.md)).
- Keyboard-walk detection covers QWERTY only.
- Production email delivery for password resets isn't wired up (the development mailer prints links to the console).
- The engine's rate limiter is in-memory (per instance).
- Strength estimates are orders of magnitude based on documented assumptions, not exact cracking times.

## Future improvements

- Run the analysis engine in the browser (WebAssembly or JS) so no server ever sees analysed passwords
- MFA (TOTP / passkeys) for SecurePass accounts
- Larger ranked dictionaries and Arabic keyboard-layout patterns
- Redis-backed rate limiting; CI pipeline with ZAP baseline scans

## Screenshots

| | |
|---|---|
| ![Home](screenshots/01-home.png) | ![Strong passphrase](screenshots/04-analyzer-strong.png) |
| ![Dashboard](screenshots/07-dashboard.png) | ![Admin](screenshots/08-admin-stats.png) |
| ![Arabic, dark mode](screenshots/11-analyzer-arabic-dark.png) | ![Mobile](screenshots/12-mobile.png) |

## License

[MIT](LICENSE)
