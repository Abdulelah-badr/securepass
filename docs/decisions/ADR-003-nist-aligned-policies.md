# ADR-003: Password policies without composition rules

**Status:** Accepted

**Context.** FR-05.4 asks for "configurable password restrictions". NIST SP 800-63B tells verifiers not to impose
composition rules (e.g. "must contain an uppercase letter and a symbol") and to use length plus blocklists instead.

**Decision.** Policies support minimum/maximum length, blocking common, breached and personal-information passwords,
a maximum run of identical characters, and a minimum strength level. The policy schema rejects unknown fields on both
services, so composition rules can't be configured. Character classes are shown to users as information and contribute
to brute-force pool size, not as requirements.

**Consequences.** The app practises what its recommendations preach. Admins wanting "must include a symbol" will find
no such option; the admin UI explains why.
