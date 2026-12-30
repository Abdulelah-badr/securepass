# Test Plan

Testing is performed only against systems and environments you own or are authorised to assess.

## Suites

| Suite | Location | Runner | Command |
|---|---|---|---|
| Engine unit (analysis, patterns, dictionary, breach, policy, generator, signing) | `python-engine/tests/test_*.py` | pytest | `pytest` |
| Engine middleware (size limit, rate limit, headers) | `python-engine/tests/test_middleware.py` | pytest + Starlette TestClient | `pytest` |
| Engine API | `python-engine/tests/test_api.py` | pytest + FastAPI TestClient | `pytest` |
| Engine coverage | – | pytest-cov | `pytest --cov=app/analyzers --cov-report=term-missing` |
| Server unit (hashing, tokens, signed summaries, middleware, validation, services) | `server/tests/unit/` | node:test | `npm test` |
| Server integration (all endpoints against in-memory MongoDB) | `server/tests/integration/` | node:test + Supertest + mongodb-memory-server | `npm run test:integration` |
| Client unit (offline strength check, formatting) | `client/src/utils/*.test.js` | node:test | `npm test` |
| Browser privacy check | manual / Playwright | DevTools | see "Privacy testing" |
| Security scan | – | OWASP ZAP baseline | see below |

## Essential test cases (plan section 10.1)

| ID | Scenario | Expected | Automated in |
|---|---|---|---|
| TC-01 | Analyze `123456` | Very Weak | `test_analyzer.py::test_tc01_123456_is_very_weak` |
| TC-02 | Analyze `Password123!` | Predictable patterns detected | `test_analyzer.py::test_tc02_...` |
| TC-03 | Long random password | Strong/Very Strong | `test_analyzer.py::test_tc03_...` |
| TC-04 | Repeated characters | Repetition detected | `test_analyzer.py::test_tc04_...` |
| TC-05 | Keyboard sequence | Pattern detected | `test_analyzer.py::test_tc05_...` |
| TC-06 | Empty input | Validation message | `test_api.py::test_tc06_...` |
| TC-07 | Oversized input | Rejected, not echoed | `test_api.py::test_tc07_...`, `test_middleware.py` |
| TC-08 | Generate a password | CSPRNG output | `test_policy_generator_signing.py::test_generator_uses_secrets_module` + uniqueness |
| TC-09 | Admin endpoint as regular user | 403 | `integration/api.test.js` "regular user is denied every admin endpoint", `unit/middleware.test.js` |
| TC-10 | Malformed API input | Validation error | `test_api.py::test_tc10_...`, `unit/middleware.test.js` |
| TC-11 | Inspect analysis history | No plaintext passwords | `integration/api.test.js` "stores a signed summary and never any password field" |
| TC-12 | Inspect network requests | Password not sent to Node | Browser check (below); `integration` "history API rejects a raw password payload" |
| TC-13 | Inspect logs | No passwords | `test_api.py::test_tc13_...`, `unit/middleware.test.js` errorHandler test |
| TC-14 | Breach API failure | Graceful fallback | `test_breach.py`, `test_api.py::test_tc14_...` |
| TC-15 | Delete account | User data deleted | `integration/api.test.js` "Account deletion" |

## Privacy testing (Milestone 7)

1. Open DevTools → Network. Analyze a password. Confirm it appears **only** in the `POST /engine/analyze` body.
   No `/api/*` request contains it, and no URL contains it.
2. DevTools → Application: local storage holds only `sp_theme` and `sp_lang`; session storage is empty.
3. Engine and server logs: search for the password and its SHA-1 prefix. Neither should be present.
4. MongoDB: `db.analysishistories.findOne()` contains only score, level, entropy, codes, breached, jti, timestamps.

## Security testing

- OWASP ZAP baseline against a local or staging deployment you control:
  `docker run -t ghcr.io/zaproxy/zaproxy:stable zap-baseline.py -t https://<your-staging-host>`
- Manual: NoSQL injection payloads in login/search, CSRF from another origin, IDOR on `/api/history/:id`,
  role tampering at registration, session reuse after logout or password reset, rate-limit checks.

## Performance targets (NFR-02)

| Target | How measured | Result |
|---|---|---|
| Analysis ≤ 500 ms | `test_analysis_is_fast_for_maximum_length_input` (256 chars) | 11–21 ms per analysis for 256-char inputs (dev container) |
| Main interface ≤ 3 s | Lighthouse on the deployed frontend | To be measured after deployment |
| Concurrent users | e.g. `autocannon`/`k6` against staging | To be measured after deployment |
