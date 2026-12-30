"""Common-password, dictionary, leet-speak and personal-information detection
(FR-03.1, FR-03.2, FR-03.5, FR-03.7).
"""

import re
from functools import lru_cache
from itertools import product
from math import comb
from pathlib import Path

from .types import Match

DATA_DIR = Path(__file__).resolve().parent.parent / "data"

# Leet substitutions: one symbol may stand for several letters.
LEET_TABLE: dict[str, tuple[str, ...]] = {
    "4": ("a",), "@": ("a",), "8": ("b",), "(": ("c",), "{": ("c",), "3": ("e",),
    "6": ("g",), "9": ("g",), "1": ("i", "l"), "!": ("i",), "|": ("i", "l"), "0": ("o",),
    "$": ("s",), "5": ("s",), "7": ("t",), "+": ("t",), "%": ("x",), "2": ("z",),
}
MAX_LEET_VARIANTS = 64
MAX_TOKEN_LENGTH = 24  # longest dictionary entry we bother to look for
WORD_GUESSES = 2000.0  # attacker tries the whole starter word list for each word slot
MIN_WORD_LENGTH = 4
MIN_COMMON_LENGTH = 3
MIN_USER_TOKEN_LENGTH = 3
_EMAIL_DOMAIN_WORDS = {"com", "net", "org", "edu", "gov", "mail", "gmail", "yahoo", "hotmail", "outlook", "icloud", "live", "example"}


def _read_list(name: str) -> list[str]:
    path = DATA_DIR / name
    out: list[str] = []
    for line in path.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if line and not line.startswith("#"):
            out.extend(token.lower() for token in line.split())
    return out


@lru_cache(maxsize=1)
def common_password_ranks() -> dict[str, int]:
    ranks: dict[str, int] = {}
    for i, pw in enumerate(_read_list("common_passwords.txt"), start=1):
        ranks.setdefault(pw, i)
    return ranks


@lru_cache(maxsize=1)
def word_list() -> tuple[str, ...]:
    return tuple(_read_list("words.txt"))


@lru_cache(maxsize=1)
def word_set() -> frozenset[str]:
    """Words used for dictionary detection: the word list plus common names and places."""
    return frozenset(word_list()) | frozenset(w for w in _read_list("names.txt") if len(w) >= MIN_WORD_LENGTH)


def deleet_variants(token: str) -> set[str]:
    """All plain-letter readings of a leet token (bounded to MAX_LEET_VARIANTS)."""
    options = [LEET_TABLE.get(ch, (ch,)) for ch in token.lower()]
    variants: set[str] = set()
    for combo in product(*options):
        variants.add("".join(combo))
        if len(variants) >= MAX_LEET_VARIANTS:
            break
    return variants


def user_input_tokens(user_inputs) -> set[str]:
    """Split names, usernames and emails into lowercase tokens worth looking for."""
    tokens: set[str] = set()
    for raw in user_inputs or ():
        if not isinstance(raw, str):
            continue
        value = raw.strip().lower()
        if not value:
            continue
        if "@" in value:
            local = value.split("@", 1)[0]
            parts = re.split(r"[^\w]+|_", local)
            tokens.add(re.sub(r"[^\w]", "", local))
        else:
            parts = re.split(r"[\s\W_]+", value)
        for part in parts:
            if len(part) >= MIN_USER_TOKEN_LENGTH and part not in _EMAIL_DOMAIN_WORDS:
                tokens.add(part)
                letters = re.sub(r"\d+", "", part)
                if len(letters) >= MIN_USER_TOKEN_LENGTH:
                    tokens.add(letters)
    return {t for t in tokens if len(t) >= MIN_USER_TOKEN_LENGTH}


def uppercase_variations(token: str) -> float:
    """How many capitalisation patterns an attacker tries (zxcvbn-style)."""
    letters = [c for c in token if c.isalpha()]
    upper = sum(1 for c in letters if c.isupper())
    lower = sum(1 for c in letters if c.islower())
    if upper == 0:
        return 1.0
    if (token[:1].isupper() and upper == 1) or (token[-1:].isupper() and upper == 1) or lower == 0:
        return 2.0
    return float(sum(comb(upper + lower, i) for i in range(1, min(upper, lower) + 1)))


def leet_variations(token: str) -> float:
    substituted = sum(1 for c in token if c in LEET_TABLE)
    return float(2 ** min(substituted, 10)) if substituted else 1.0


def _lookup(candidate: str, ranks: dict[str, int], words: frozenset[str], user_tokens: set[str]):
    """Return (subtype, base_guesses) for the cheapest list that contains candidate."""
    found: list[tuple[str, float]] = []
    if candidate in user_tokens:
        found.append(("user_input", 1.0))
    if len(candidate) >= MIN_COMMON_LENGTH and candidate in ranks:
        found.append(("common_password", float(ranks[candidate])))
    if len(candidate) >= MIN_WORD_LENGTH and candidate in words:
        found.append(("word", WORD_GUESSES))
    return found


def find_dictionary_matches(password: str, user_inputs=()) -> list[Match]:
    ranks = common_password_ranks()
    words = word_set()
    user_tokens = user_input_tokens(user_inputs)
    lowered = password.lower()
    n = len(password)
    matches: list[Match] = []

    for i in range(n):
        for j in range(i + MIN_COMMON_LENGTH, min(n, i + MAX_TOKEN_LENGTH) + 1):
            token = password[i:j]
            plain = lowered[i:j]
            upper_mult = uppercase_variations(token)

            for subtype, base in _lookup(plain, ranks, words, user_tokens):
                matches.append(Match(i, j, "dictionary", base * upper_mult, subtype=subtype))

            reversed_plain = plain[::-1]
            if reversed_plain != plain:
                for subtype, base in _lookup(reversed_plain, ranks, words, user_tokens):
                    matches.append(Match(i, j, "dictionary", base * upper_mult * 2, subtype=subtype, reversed=True))

            if any(c in LEET_TABLE for c in plain):
                best: dict[str, float] = {}
                for variant in deleet_variants(plain):
                    if variant == plain:
                        continue
                    for subtype, base in _lookup(variant, ranks, words, user_tokens):
                        best[subtype] = min(best.get(subtype, float("inf")), base)
                for subtype, base in best.items():
                    matches.append(
                        Match(i, j, "dictionary", base * upper_mult * leet_variations(plain), subtype=subtype, leet=True)
                    )
    return matches
