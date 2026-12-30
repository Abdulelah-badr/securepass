# ADR-002: Real-time feedback runs in the browser; full analysis on submit

**Status:** Accepted

**Context.** FR-10.2 asks for real-time analysis. Calling the engine on every keystroke would send every prefix of
the password over the network (`P`, `Pa`, `Pas`, …), multiply requests (NFR-02.5) and hit rate limits.

**Decision.** While typing, the browser computes length and character classes locally (`client/src/utils/localStrength.js`),
with no network traffic. The full analysis runs only when the user presses Analyze. Editing the password clears
the previous result.

**Consequences.** Instant feedback with no partial-password exposure, one request per deliberate analysis.
