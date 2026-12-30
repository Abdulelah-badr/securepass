"""Shared data types for the analysis engine.

A ``Match`` describes *where* a pattern was found (start/end indices) and how
many guesses an attacker who knows about that pattern would need. It never
stores the matched text, so results can't leak password fragments.
"""

from dataclasses import dataclass


@dataclass(frozen=True)
class Match:
    start: int  # inclusive index
    end: int  # exclusive index
    kind: str  # dictionary | sequence | keyboard | repeat | date | year | bruteforce
    guesses: float
    subtype: str = ""  # dictionary: common_password | word | user_input
    leet: bool = False
    reversed: bool = False

    @property
    def length(self) -> int:
        return self.end - self.start

    @property
    def word_like(self) -> bool:
        return self.kind == "dictionary"
