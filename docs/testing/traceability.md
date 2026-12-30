# Requirements Traceability

✅ implemented and tested here · 🟡 implemented, tests written but need a full environment to run · 📝 documented / to do

## Functional requirements

| ID | Implementation | Verification | Status |
|---|---|---|---|
| FR-01.1–01.3 Register / login / logout | `server/src/controllers/authController.js` | integration "Registration and login" | 🟡 |
| FR-01.4 Password recovery | `authController.forgotPassword/resetPassword`, `ResetPassword` page | integration "Password recovery" | 🟡 (email provider 📝) |
| FR-01.5 RBAC | `middleware/auth.js` `requireRole` | unit + integration | ✅ unit / 🟡 integration |
| FR-01.6 Update profile | `profileController.update`, `Profile.jsx` | integration (indirect) | 🟡 |
| FR-02.1–02.6 Length and classes | `analyzers/charset.py` | `test_charset_and_patterns.py` | ✅ |
| FR-02.7–02.8 Patterns, repeats, sequences | `analyzers/patterns.py`, `dictionary.py` | pattern + analyzer tests | ✅ |
| FR-02.9–02.10 Score and 5 levels | `analyzers/analyzer.py` | TC-01..05 | ✅ |
| FR-03.1–03.7 Vulnerability detection | `dictionary.py` (common, words, names, personal info, leet, reversed), `patterns.py` (sequences, keyboard) | `test_dictionary.py`, `test_analyzer.py` | ✅ |
| FR-04.1–04.7 Recommendations | `analyzers/recommendations.py`, localized in `client/src/i18n` | `test_analyzer.py` | ✅ |
| FR-05.1–05.5 Policies | `analyzers/policy.py`, `server` policy routes, admin Policy tab, analyzer compliance card | policy tests ✅, integration 🟡 | ✅/🟡 |
| FR-06.1–06.3 History | `historyController.js`, `Dashboard.jsx` | integration | 🟡 |
| FR-06.4 Downloadable reports | `services/reports.js` (CSV) | unit ✅ | ✅ |
| FR-06.5 Trends | `aggregateStats` daily series, `TrendLine` chart | integration | 🟡 |
| FR-07.1–07.5 Generator | `generators/generator.py`, `Generator.jsx` | generator tests | ✅ |
| FR-08.1–08.5 Dashboards | `statistics.js`, `Dashboard.jsx`, `Admin.jsx` | unit ✅ + integration 🟡 | ✅/🟡 |
| FR-09.1–09.5 Administration | `adminController.js`, `Admin.jsx` | integration | 🟡 |
| FR-10.1 Visibility toggle | `PasswordInput.jsx` | browser run | ✅ |
| FR-10.2 Real-time analysis | `utils/localStrength.js` (offline, see ADR-002) | client tests | ✅ |
| FR-10.3–10.5 Results, responsive, messages | pages + `useErrorMessage` | browser run (desktop + mobile) | ✅ |
| FR-10.6 Light/dark | `hooks/theme.js` | browser run | ✅ |
| FR-10.7 Arabic/English | `i18n/` with RTL | browser run | ✅ |

## Non-functional requirements

| ID | How | Status |
|---|---|---|
| NFR-01.1/01.2/07.1 Never store or forward analysed passwords | Engine is stateless; React sends passwords only to `/engine`; history accepts signed summaries only | ✅ browser check, 🟡 integration |
| NFR-01.3 HTTPS | Vercel/Render TLS, HSTS headers | 📝 deployment |
| NFR-01.4 Argon2id | `security/passwordHash.js` | ✅ |
| NFR-01.5 NoSQL injection | strict zod schemas, simple query parser | ✅ unit, 🟡 integration |
| NFR-01.6 XSS | React escaping, no `dangerouslySetInnerHTML`, CSP | ✅ |
| NFR-01.7–01.9 Auth, CSRF, rate limiting | sessions, Origin check, rate limits | ✅ unit, 🟡 integration |
| NFR-01.10–01.12 Validation, env config, log hygiene | zod/pydantic, `.env.example`, log tests | ✅ |
| NFR-02.1 ≤ 500 ms analysis | 11–21 ms for 256 chars | ✅ |
| NFR-03 Reliability | central error handlers, HIBP fallback | ✅ |
| NFR-04 Usability/accessibility | labels, keyboard focus, aria, contrast-safe palette, reduced motion | ✅ partly; 📝 run an accessibility audit |
| NFR-05 Maintainability | modular services, ADRs, tests | ✅ |
| NFR-07.3 Delete account + history | `profileController.remove` | 🟡 |
