"""Structural pattern detectors (FR-02.7, FR-02.8, FR-03.3, FR-03.4).

Each detector returns ``Match`` objects with an estimate of how many guesses an
attacker needs for that piece when they know the pattern exists. The estimates
follow the approach popularised by Dropbox's zxcvbn and are deliberately simple;
see docs/security/analysis-algorithm.md for the assumptions.
"""

import math
import re
from typing import Callable

from .types import Match

# --- Sequences ------------------------------------------------------------

_OBVIOUS_STARTS = set("aAzZ019")


def _seq_class(ch: str) -> str | None:
    if ch.isascii() and ch.isalpha():
        return "alpha"
    if ch.isascii() and ch.isdigit():
        return "digit"
    return None


def find_sequences(password: str, min_len: int = 3) -> list[Match]:
    """Runs like ``abc``, ``9876`` or ``FEDcba`` (constant step of +1 or -1)."""
    matches: list[Match] = []
    lowered = password.lower()
    n = len(password)
    i = 0
    while i < n - 1:
        cls = _seq_class(lowered[i])
        step = ord(lowered[i + 1]) - ord(lowered[i]) if cls else 0
        if cls is None or step not in (1, -1) or _seq_class(lowered[i + 1]) != cls:
            i += 1
            continue
        j = i + 1
        while j + 1 < n and _seq_class(lowered[j + 1]) == cls and ord(lowered[j + 1]) - ord(lowered[j]) == step:
            j += 1
        length = j - i + 1
        if length >= min_len:
            if password[i] in _OBVIOUS_STARTS:
                base = 4
            elif cls == "digit":
                base = 10
            else:
                base = 26
            if step == -1:
                base *= 2
            matches.append(Match(i, j + 1, "sequence", float(base * length)))
        i = j + 1 if length >= min_len else i + 1
    return matches


# --- Keyboard walks -------------------------------------------------------

_ROWS = ["`1234567890-=", "qwertyuiop[]\\", "asdfghjkl;'", "zxcvbnm,./"]
_ROW_OFFSETS = [0.0, 1.5, 1.75, 2.25]
_SHIFTED = dict(zip('~!@#$%^&*()_+{}|:"<>?', "`1234567890-=[]\\;',./"))

_KEY_POS: dict[str, tuple[int, float]] = {}
for _r, (_row, _off) in enumerate(zip(_ROWS, _ROW_OFFSETS)):
    for _c, _ch in enumerate(_row):
        _KEY_POS[_ch] = (_r, _c + _off)


def _key(ch: str) -> tuple[int, float] | None:
    ch = _SHIFTED.get(ch, ch.lower())
    return _KEY_POS.get(ch)


def _adjacent(a: str, b: str) -> bool:
    pa, pb = _key(a), _key(b)
    if pa is None or pb is None or pa == pb:
        return False
    (ra, xa), (rb, xb) = pa, pb
    if ra == rb:
        return abs(xa - xb) == 1
    return abs(ra - rb) == 1 and abs(xa - xb) <= 1.0


def find_keyboard_walks(password: str, min_len: int = 4) -> list[Match]:
    """Chains of physically adjacent keys on a QWERTY keyboard (``qwerty``, ``1qaz2wsx``)."""
    matches: list[Match] = []
    n = len(password)
    i = 0
    while i < n:
        j = i
        while j + 1 < n and _adjacent(password[j], password[j + 1]):
            j += 1
        length = j - i + 1
        if length >= min_len:
            turns = sum(1 for k in range(i + 1, j + 1) if _key(password[k])[0] != _key(password[k - 1])[0])
            # ~47 starting keys, ~4 average neighbours, more turns = more possibilities
            guesses = 47 * 4 * length * (1 + turns)
            shifted = sum(1 for ch in password[i : j + 1] if ch in _SHIFTED or ch.isupper())
            if shifted:
                guesses *= 2
            matches.append(Match(i, j + 1, "keyboard", float(guesses)))
        i = j + 1
    return matches


# --- Repeats --------------------------------------------------------------

_REPEAT_UNIT = re.compile(r"(.+?)\1+", re.DOTALL)


def find_repeats(password: str, unit_guesses: Callable[[str], float] | None = None) -> list[Match]:
    """``aaaa`` (3+ identical characters) and repeated units like ``abcabc``."""
    from .charset import profile  # local import avoids a cycle at module load

    def default_unit_guesses(unit: str) -> float:
        return 2.0 ** min(len(unit) * math.log2(max(profile(unit).pool_size, 10)), 1000.0)

    estimate = unit_guesses or default_unit_guesses
    matches: list[Match] = []
    n = len(password)
    pos = 0
    while pos < n:
        m = _REPEAT_UNIT.search(password, pos)
        if not m:
            break
        unit = m.group(1)
        count = len(m.group(0)) // len(unit)
        long_enough = (len(unit) == 1 and count >= 3) or (len(unit) > 1 and len(m.group(0)) >= 4)
        if long_enough:
            matches.append(Match(m.start(), m.end(), "repeat", estimate(unit) * count))
            pos = m.end()
        else:
            pos = m.start() + 1
    return matches


# --- Dates and years ------------------------------------------------------

_YEAR = re.compile(r"(?<!\d)(19\d\d|20[0-3]\d)(?!\d)")
_DATE_DMY = re.compile(r"(?<!\d)(\d{1,2})([-/._]?)(\d{1,2})\2(\d{4}|\d{2})(?!\d)")
_DATE_YMD = re.compile(r"(?<!\d)(\d{4})([-/._]?)(\d{1,2})\2(\d{1,2})(?!\d)")

YEAR_SPACE = 140  # 1900-2039
DATE_SPACE = 365 * YEAR_SPACE


def _valid_year(y: str) -> bool:
    return len(y) == 2 or 1900 <= int(y) <= 2039


def _valid_dm(a: int, b: int) -> bool:
    return (1 <= a <= 31 and 1 <= b <= 12) or (1 <= a <= 12 and 1 <= b <= 31)


def find_dates(password: str) -> list[Match]:
    matches: list[Match] = []
    for m in _YEAR.finditer(password):
        matches.append(Match(m.start(), m.end(), "year", float(YEAR_SPACE)))
    for m in _DATE_DMY.finditer(password):
        a, b, y = int(m.group(1)), int(m.group(3)), m.group(4)
        if m.end() - m.start() >= 6 and _valid_dm(a, b) and _valid_year(y):
            matches.append(Match(m.start(), m.end(), "date", float(DATE_SPACE if m.group(2) == "" else DATE_SPACE * 4)))
    for m in _DATE_YMD.finditer(password):
        y, a, b = m.group(1), int(m.group(3)), int(m.group(4))
        if _valid_year(y) and 1 <= a <= 12 and 1 <= b <= 31:
            matches.append(Match(m.start(), m.end(), "date", float(DATE_SPACE if m.group(2) == "" else DATE_SPACE * 4)))
    return matches
