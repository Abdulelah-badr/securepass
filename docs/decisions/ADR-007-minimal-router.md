# ADR-007: Small built-in router instead of React Router

**Status:** Accepted

**Context.** The client has about ten flat routes and no nested layouts or data loaders.

**Decision.** A ~50-line History-API router (`client/src/hooks/router.jsx`) with route guards in `App.jsx`.

**Consequences.** One less dependency and full control over guards. If routing grows (nested routes, loaders,
code-splitting), migrating to React Router is straightforward because pages don't depend on router internals.
