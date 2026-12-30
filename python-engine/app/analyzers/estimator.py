"""Pattern-aware guess estimation (section 5.2).

The estimator collects every pattern match, then uses dynamic programming to find
the cheapest way an attacker could cover the whole password with those patterns
plus brute force for the leftover characters. ``log2(guesses)`` of that cover is
reported as the pattern-aware entropy.

The naive character-set formula (``length * log2(pool)``) is reported separately
and labelled as a theoretical upper bound: it assumes every character was chosen
at random, which is rarely true for human-made passwords.
"""

import math
from dataclasses import dataclass

from .charset import profile
from .dictionary import find_dictionary_matches
from .patterns import find_dates, find_keyboard_walks, find_repeats, find_sequences
from .types import Match

MATCH_PENALTY_BITS = 1.0
MAX_LOG2 = 1000.0  # keep float guesses finite (2**1000 ~ 1e301)  # cost of the attacker also having to guess *which* pattern was used


@dataclass(frozen=True)
class Estimate:
    log2_guesses: float
    cover: tuple[Match, ...]  # chosen non-overlapping segments, in order, bruteforce merged
    all_matches: tuple[Match, ...]

    @property
    def guesses(self) -> float:
        return 2.0 ** self.log2_guesses


def _bruteforce_bits(pool: int) -> float:
    return math.log2(max(pool, 10))


def _collect_matches(password: str, user_inputs) -> list[Match]:
    matches: list[Match] = []
    matches += find_dictionary_matches(password, user_inputs)
    matches += find_sequences(password)
    matches += find_keyboard_walks(password)
    matches += find_dates(password)
    matches += find_repeats(password, unit_guesses=lambda unit: _estimate_unit(unit, user_inputs))
    return matches


def _estimate_unit(unit: str, user_inputs) -> float:
    """Guesses for the repeated unit of a repeat match (``abc`` in ``abcabcabc``)."""
    if len(unit) == 1:
        return float(max(profile(unit).pool_size, 10))
    sub = _best_cover(unit, find_dictionary_matches(unit, user_inputs) + find_sequences(unit) + find_keyboard_walks(unit))
    return 2.0 ** min(sub[0], MAX_LOG2)


def _best_cover(password: str, matches: list[Match], exclude_full: bool = False) -> tuple[float, list[Match]]:
    n = len(password)
    if n == 0:
        return 0.0, []
    bf_bits = _bruteforce_bits(profile(password).pool_size)
    by_end: dict[int, list[Match]] = {}
    for m in matches:
        if exclude_full and m.start == 0 and m.end == n:
            continue
        by_end.setdefault(m.end, []).append(m)

    best = [0.0] + [math.inf] * n
    back: list[Match | None] = [None] * (n + 1)
    for k in range(1, n + 1):
        best[k] = best[k - 1] + bf_bits
        back[k] = Match(k - 1, k, "bruteforce", 2.0 ** bf_bits)
        for m in by_end.get(k, ()):
            cost = best[m.start] + math.log2(max(m.guesses, 1.0)) + MATCH_PENALTY_BITS
            if cost < best[k]:
                best[k], back[k] = cost, m

    cover: list[Match] = []
    k = n
    while k > 0:
        m = back[k]
        cover.append(m)
        k = m.start
    cover.reverse()
    return best[n], _merge_bruteforce(cover, bf_bits)


def _merge_bruteforce(cover: list[Match], bf_bits: float) -> list[Match]:
    merged: list[Match] = []
    for m in cover:
        if m.kind == "bruteforce" and merged and merged[-1].kind == "bruteforce":
            prev = merged.pop()
            length = m.end - prev.start
            merged.append(Match(prev.start, m.end, "bruteforce", 2.0 ** min(bf_bits * length, MAX_LOG2)))
        else:
            merged.append(m)
    return merged


def estimate(password: str, user_inputs=()) -> Estimate:
    matches = _collect_matches(password, user_inputs)
    bits, cover = _best_cover(password, matches)
    return Estimate(log2_guesses=bits, cover=tuple(cover), all_matches=tuple(matches))


def explain_full_match(password: str, est: Estimate, user_inputs=()) -> list[Match]:
    """When the best cover is one whole-password dictionary hit (e.g. a famous common
    password), also compute the structure underneath it so feedback can say *why*
    it is predictable (word + sequence, etc.)."""
    if len(est.cover) == 1 and est.cover[0].kind == "dictionary" and len(password) > 0:
        _, cover = _best_cover(password, list(est.all_matches), exclude_full=True)
        return cover
    return []


def naive_entropy_bits(password: str) -> float:
    p = profile(password)
    return p.length * math.log2(p.pool_size) if p.pool_size else 0.0
