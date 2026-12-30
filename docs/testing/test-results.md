# Test Results

## Run 1: build environment (2026-11-19)

Environment: Linux, Python 3.13, Node 24.22. Package downloads were unavailable in this environment, so FastAPI,
Express, MongoDB and Vite couldn't be installed. Suites that need them were written but **not yet run**.

| Suite | Result |
|---|---|
| Engine: analysis, patterns, dictionary, breach, policy, generator, signing, middleware | **80 passed**, 1 skipped (`test_api.py`: FastAPI not installed) |
| Engine core analysis coverage (`app/analyzers`) | **≈96.7 % of lines** (measured with a `sys.monitoring` line counter because `pytest-cov` wasn't installable; confirm with `pytest --cov`) |
| Server unit (`node --test tests/unit`) | **39 passed**, 0 failed; 95.0 % line coverage of the modules they load |
| Server integration (`tests/integration`) | **Not run yet**: needs `npm install` (Supertest, mongodb-memory-server) |
| Client unit | **7 passed** |
| Client build | Bundled with esbuild + Tailwind 4 as a stand-in for `vite build`: 302 KiB JS, 35 KiB CSS, no warnings |
| Browser run (Chromium, Playwright) | All pages rendered in light/dark and English/Arabic, desktop and mobile. No JavaScript errors (only the expected 401 from `/api/auth/me` when signed out) |
| Privacy check (TC-12) | 4 analysed passwords: each appeared only in `POST /engine/analyze` bodies; never in a URL or an `/api` request. Local storage held only `sp_theme`, `sp_lang`; session storage empty |
| Argon2id cross-check | Node `crypto.argon2` output matched Python `cryptography` Argon2id byte-for-byte for the same inputs |
| Signed summary cross-check | A token signed by the Python engine verified in the Node server's unit test |

For the browser run, the real analysis code ran behind a small stand-in server, because FastAPI wasn't available.
Breach results in that run came from a local stand-in list (HIBP was unreachable), and the dashboard and admin data
were sample data.

## Run 2: developer machine (to do)

```bash
cd python-engine && pip install -r requirements-dev.txt && pytest --cov=app/analyzers --cov-report=term-missing
cd server && npm install && npm run test:all
cd client && npm install && npm test && npm run build
```

Record the results here, including the FastAPI tests (`test_api.py`) and the server integration suite.
