"""Top-level password analysis (FR-02, FR-03, FR-04, section 5).

``analyze`` is a pure function: it holds the password only in local variables
and returns codes, numbers and index ranges, never characters of the password.
"""

import math

from .breach import BreachResult
from .charset import profile
from .estimator import estimate, explain_full_match, naive_entropy_bits
from .recommendations import crack_times, recommendations_for, sort_issues

STRENGTH_LEVELS = ("Very Weak", "Weak", "Fair", "Strong", "Very Strong")
# log2(guesses) thresholds for each level after "Very Weak"
LEVEL_THRESHOLDS = (20.0, 33.0, 50.0, 70.0)
SCORE_FULL_BITS = 90.0  # bits that map to a score of 100
RECOMMENDED_LENGTH = 15  # NIST SP 800-63B-4 minimum for single-factor passwords
MINIMUM_LENGTH = 8


def level_for_bits(bits: float) -> str:
    level = 0
    for threshold in LEVEL_THRESHOLDS:
        if bits >= threshold:
            level += 1
    return STRENGTH_LEVELS[level]


def _issues_from_matches(matches) -> set[str]:
    codes: set[str] = set()
    for m in matches:
        if m.kind == "dictionary":
            codes.add({"common_password": "COMMON_PASSWORD", "word": "DICTIONARY_WORD", "user_input": "PERSONAL_INFO"}[m.subtype])
            if m.leet:
                codes.add("LEET_SUBSTITUTION")
        elif m.kind == "sequence":
            codes.add("SEQUENCE")
        elif m.kind == "keyboard":
            codes.add("KEYBOARD_PATTERN")
        elif m.kind in ("date", "year"):
            codes.add("DATE_OR_YEAR")
    return codes


def analyze(password: str, user_inputs=(), breach: BreachResult | None = None) -> dict:
    breach = breach or BreachResult("skipped")
    prof = profile(password)
    est = estimate(password, user_inputs)
    bits = est.log2_guesses

    explained = list(est.cover) + explain_full_match(password, est, user_inputs)
    issue_codes = _issues_from_matches(explained)
    issue_codes |= _repeat_issue_codes(password, explained)

    if prof.length < MINIMUM_LENGTH:
        issue_codes.add("TOO_SHORT")
    elif prof.length < RECOMMENDED_LENGTH:
        issue_codes.add("BELOW_RECOMMENDED_LENGTH")
    if prof.length and prof.classes_used == 1 and prof.length < 20:
        issue_codes.add("LOW_CHARACTER_VARIETY")

    breached = breach.status == "found"
    if breached:
        issue_codes.add("BREACHED")

    level = level_for_bits(bits)
    score = int(round(min(100.0, bits * 100.0 / SCORE_FULL_BITS)))
    if breached:
        level, score = STRENGTH_LEVELS[0], min(score, 10)

    return {
        "length": prof.length,
        "characterSets": {
            "lowercase": prof.lowercase,
            "uppercase": prof.uppercase,
            "digits": prof.digits,
            "symbols": prof.symbols,
            "other": prof.other,
        },
        "score": score,
        "strengthLevel": level,
        "entropyBits": round(bits, 1),
        "naiveEntropyBits": round(naive_entropy_bits(password), 1),
        "guessesLog10": round(bits * math.log10(2), 2),
        "issues": sort_issues(issue_codes),
        "recommendations": recommendations_for(issue_codes, prof.length),
        "crackTimes": crack_times(bits, breached),
        "segments": [{"start": m.start, "end": m.end, "kind": m.kind} for m in est.cover],
        "breach": {"status": breach.status, "count": breach.count},
    }


def _repeat_issue_codes(password: str, matches) -> set[str]:
    """Distinguish single-character runs (``aaaa``) from repeated units (``abab``)."""
    codes: set[str] = set()
    for m in matches:
        if m.kind == "repeat":
            unit_is_single = len(set(password[m.start:m.end])) == 1
            codes.add("REPEATED_CHARACTERS" if unit_is_single else "REPEATED_PATTERN")
    return codes
