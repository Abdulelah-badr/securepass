# ADR-004: Signed analysis summaries for history

**Status:** Accepted

**Context.** The browser forwards analysis results to Node for history (plan 6.2 step 7). Without integrity
protection, users could post arbitrary scores, and aggregate statistics (FR-08) would be meaningless.

**Decision.** The engine returns `summaryToken` = base64url(canonical JSON) + HMAC-SHA256 with a secret shared only
between the two backends. Node verifies the signature (constant-time), a 15-minute age limit, the schema (issue and
recommendation codes must be known enums) and stores a unique `jti` so each analysis is saved once.

**Consequences.** History and statistics are trustworthy without Node ever seeing the password. Both services need
the same `ANALYSIS_SIGNING_SECRET`.
