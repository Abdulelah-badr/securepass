"""Cryptographically secure password and passphrase generation (FR-07).

Every random choice goes through ``secrets.randbelow`` (the OS CSPRNG). Generated
passwords are returned to the caller and never stored or logged.
"""

import math
import secrets
import string

from app.analyzers.dictionary import word_list

LOWER = string.ascii_lowercase
UPPER = string.ascii_uppercase
DIGITS = string.digits
SYMBOLS = "!@#$%^&*()-_=+[]{};:,.?/~"
AMBIGUOUS = set("Il1O0o|`'\";:,.")


def _choice(seq: str | list[str] | tuple[str, ...]):
    return seq[secrets.randbelow(len(seq))]


def _shuffle(items: list[str]) -> None:
    """Fisher-Yates shuffle driven by secrets.randbelow."""
    for i in range(len(items) - 1, 0, -1):
        j = secrets.randbelow(i + 1)
        items[i], items[j] = items[j], items[i]


def build_alphabets(lowercase=True, uppercase=True, digits=True, symbols=True, exclude_ambiguous=False) -> list[str]:
    selected = [(lowercase, LOWER), (uppercase, UPPER), (digits, DIGITS), (symbols, SYMBOLS)]
    alphabets = []
    for enabled, chars in selected:
        if enabled:
            if exclude_ambiguous:
                chars = "".join(c for c in chars if c not in AMBIGUOUS)
            alphabets.append(chars)
    return alphabets


def generate_password(length: int = 20, lowercase=True, uppercase=True, digits=True, symbols=True, exclude_ambiguous=False) -> str:
    alphabets = build_alphabets(lowercase, uppercase, digits, symbols, exclude_ambiguous)
    if not alphabets:
        raise ValueError("Select at least one character category")
    if length < len(alphabets):
        raise ValueError("Length is shorter than the number of selected categories")
    pool = "".join(alphabets)
    # One character from each selected category, the rest from the combined pool.
    chars = [_choice(a) for a in alphabets] + [_choice(pool) for _ in range(length - len(alphabets))]
    _shuffle(chars)
    return "".join(chars)


def password_entropy_bits(length: int, pool_size: int) -> float:
    return length * math.log2(pool_size) if pool_size > 1 else 0.0


def generate_passphrase(words: int = 6, separator: str = "-", capitalize: bool = False, include_number: bool = False) -> str:
    vocabulary = word_list()
    chosen = [_choice(vocabulary) for _ in range(words)]
    if capitalize:
        chosen = [w.capitalize() for w in chosen]
    if include_number:
        idx = secrets.randbelow(len(chosen))
        chosen[idx] = chosen[idx] + str(secrets.randbelow(10))
    return separator.join(chosen)


def passphrase_entropy_bits(words: int, include_number: bool = False) -> float:
    bits = words * math.log2(len(word_list()))
    if include_number:
        bits += math.log2(10) + math.log2(words)
    return bits
