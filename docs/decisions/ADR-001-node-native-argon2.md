# ADR-001: Use Node's built-in Argon2id for account passwords

**Status:** Accepted

**Context.** NFR-01.4 requires Argon2id. The usual `argon2` npm package is a native add-on that needs a C++ toolchain
on Windows when no prebuilt binary matches.

**Decision.** Use `crypto.argon2` (Node ≥ 24.7) with OWASP minimum parameters (m=19 MiB, t=2, p=1), stored as
standard PHC strings. Output was cross-checked byte-for-byte against Python `cryptography`'s Argon2id.

**Consequences.** No native build step; requires Node 24.7+. Hashes are PHC strings and portable to other libraries.
`needsRehash` upgrades hashes on login if parameters are raised later.
