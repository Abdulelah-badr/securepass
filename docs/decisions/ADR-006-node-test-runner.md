# ADR-006: Node's built-in test runner instead of Jest

**Status:** Accepted

**Context.** The plan lists Jest/Supertest. The server is native ESM on Node 24, where Jest needs experimental flags
or a transform step.

**Decision.** Use `node:test` + `node:assert` for unit and integration tests, keeping Supertest for HTTP and
`mongodb-memory-server` for an in-memory database. Coverage via `--experimental-test-coverage`.

**Consequences.** Zero test-runner dependencies and no ESM transform. Jest-specific features (snapshots, rich mocking)
aren't available.
