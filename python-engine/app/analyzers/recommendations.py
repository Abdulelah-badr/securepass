"""Issue codes, recommendation codes and guessing-scenario estimates (FR-04, section 5.3).

The engine returns stable codes only. Human-readable text lives in the frontend
(English and Arabic) so analysis results never contain password-derived text and
can be stored as history safely.
"""

import math

ISSUE_SEVERITY = {
    "BREACHED": "high",
    "COMMON_PASSWORD": "high",
    "TOO_SHORT": "high",
    "PERSONAL_INFO": "high",
    "DICTIONARY_WORD": "medium",
    "LEET_SUBSTITUTION": "medium",
    "SEQUENCE": "medium",
    "KEYBOARD_PATTERN": "medium",
    "REPEATED_CHARACTERS": "medium",
    "REPEATED_PATTERN": "medium",
    "DATE_OR_YEAR": "medium",
    "BELOW_RECOMMENDED_LENGTH": "medium",
    "LOW_CHARACTER_VARIETY": "low",
}
ISSUE_CODES = tuple(ISSUE_SEVERITY)
_SEVERITY_ORDER = {"high": 0, "medium": 1, "low": 2}

RECOMMENDATION_CODES = (
    "CHANGE_IMMEDIATELY",
    "USE_LONGER",
    "USE_PASSPHRASE",
    "AVOID_COMMON",
    "AVOID_PATTERNS",
    "AVOID_PERSONAL_INFO",
    "AVOID_PREDICTABLE_SUBSTITUTIONS",
    "UNIQUE_PER_ACCOUNT",
    "USE_PASSWORD_MANAGER",
    "ENABLE_MFA",
)

# Guessing scenarios with documented assumptions (section 5.3). Rates are
# illustrative orders of magnitude, not measurements of any specific system.
SCENARIOS = (
    ("online_throttled", 100 / 3600, "Online attack against a login that rate-limits to ~100 guesses per hour"),
    ("online_unthrottled", 10.0, "Online attack against a login with no rate limiting (~10 guesses/second)"),
    ("offline_slow_hash", 1e4, "Offline attack on a stolen database hashed with Argon2id/bcrypt (~10k guesses/second)"),
    ("offline_fast_hash", 1e10, "Offline attack on unsalted fast hashes such as MD5/SHA-1 with GPUs (~10 billion/second)"),
)


def sort_issues(codes: set[str]) -> list[dict]:
    ordered = sorted(codes, key=lambda c: (_SEVERITY_ORDER[ISSUE_SEVERITY[c]], ISSUE_CODES.index(c)))
    return [{"code": c, "severity": ISSUE_SEVERITY[c]} for c in ordered]


def recommendations_for(issue_codes: set[str], length: int) -> list[dict]:
    recs: list[str] = []
    if "BREACHED" in issue_codes:
        recs.append("CHANGE_IMMEDIATELY")
    if length < 15:
        recs += ["USE_LONGER", "USE_PASSPHRASE"]
    if "COMMON_PASSWORD" in issue_codes:
        recs.append("AVOID_COMMON")
    if issue_codes & {"SEQUENCE", "KEYBOARD_PATTERN", "REPEATED_CHARACTERS", "REPEATED_PATTERN", "DATE_OR_YEAR"}:
        recs.append("AVOID_PATTERNS")
    if "PERSONAL_INFO" in issue_codes:
        recs.append("AVOID_PERSONAL_INFO")
    if "LEET_SUBSTITUTION" in issue_codes:
        recs.append("AVOID_PREDICTABLE_SUBSTITUTIONS")
    recs += ["UNIQUE_PER_ACCOUNT", "USE_PASSWORD_MANAGER", "ENABLE_MFA"]
    seen: list[str] = []
    for r in recs:
        if r not in seen:
            seen.append(r)
    return [{"code": r} for r in seen]


def _display_duration(seconds: float) -> str:
    if seconds < 1:
        return "less than a second"
    units = (("century", 3155695200), ("year", 31556952), ("month", 2629746), ("day", 86400), ("hour", 3600), ("minute", 60), ("second", 1))
    if seconds >= 3155695200 * 1000:
        return "centuries"
    for name, size in units:
        if seconds >= size:
            value = int(seconds // size)
            plural = "centuries" if name == "century" and value != 1 else f"{name}s" if value != 1 else name
            return f"{value} {plural}"
    return "less than a second"


def crack_times(log2_guesses: float, breached: bool) -> list[dict]:
    out = []
    for scenario, rate, assumption in SCENARIOS:
        # Worst case for the defender: attacker needs at most `guesses` tries.
        seconds = 0.0 if breached else (2.0 ** min(log2_guesses, 1000)) / rate
        out.append({
            "scenario": scenario,
            "guessesPerSecond": rate,
            "seconds": seconds if math.isfinite(seconds) else 1e300,
            "display": "instant (already in breach lists)" if breached else _display_duration(seconds),
            "assumption": assumption,
        })
    return out
