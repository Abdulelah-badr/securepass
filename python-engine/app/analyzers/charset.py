"""Character classification (FR-02.2 to FR-02.6)."""

import string
from dataclasses import dataclass

LOWER_POOL = 26
UPPER_POOL = 26
DIGIT_POOL = 10
SYMBOL_POOL = 33  # ASCII punctuation + space
OTHER_POOL = 100  # rough allowance for non-ASCII characters (Arabic, emoji, ...)

_SYMBOLS = set(string.punctuation + " ")


@dataclass(frozen=True)
class CharsetProfile:
    length: int
    lowercase: int
    uppercase: int
    digits: int
    symbols: int
    other: int

    @property
    def classes_used(self) -> int:
        return sum(1 for n in (self.lowercase, self.uppercase, self.digits, self.symbols, self.other) if n)

    @property
    def pool_size(self) -> int:
        return (
            (LOWER_POOL if self.lowercase else 0)
            + (UPPER_POOL if self.uppercase else 0)
            + (DIGIT_POOL if self.digits else 0)
            + (SYMBOL_POOL if self.symbols else 0)
            + (OTHER_POOL if self.other else 0)
        )


def char_class(ch: str) -> str:
    if "a" <= ch <= "z":
        return "lowercase"
    if "A" <= ch <= "Z":
        return "uppercase"
    if "0" <= ch <= "9":
        return "digits"
    if ch in _SYMBOLS:
        return "symbols"
    return "other"


def profile(password: str) -> CharsetProfile:
    counts = {"lowercase": 0, "uppercase": 0, "digits": 0, "symbols": 0, "other": 0}
    for ch in password:
        counts[char_class(ch)] += 1
    return CharsetProfile(length=len(password), **counts)
