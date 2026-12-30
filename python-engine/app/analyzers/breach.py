"""Compromised-password detection with the Have I Been Pwned range API (section 5.1).

k-anonymity: only the first five hex characters of the SHA-1 digest leave this
service. HIBP returns every suffix that shares that prefix (hundreds of them,
plus random padding entries with a count of 0), and the comparison happens here.
A match means the password appeared in a known breach corpus, not that anyone is
currently using it against this user.
"""

import hashlib
import logging
from dataclasses import dataclass

import httpx

HIBP_RANGE_URL = "https://api.pwnedpasswords.com/range/"
logger = logging.getLogger("securepass.breach")


@dataclass(frozen=True)
class BreachResult:
    status: str  # found | not_found | unavailable | disabled | skipped
    count: int = 0


def sha1_prefix_suffix(password: str) -> tuple[str, str]:
    digest = hashlib.sha1(password.encode("utf-8")).hexdigest().upper()  # noqa: S324 - required by the HIBP API
    return digest[:5], digest[5:]


async def check_pwned(password: str, client: httpx.AsyncClient, timeout: float = 3.0) -> BreachResult:
    prefix, suffix = sha1_prefix_suffix(password)
    try:
        response = await client.get(
            HIBP_RANGE_URL + prefix,
            headers={"Add-Padding": "true", "User-Agent": "SecurePass-Analyzer"},
            timeout=timeout,
        )
        response.raise_for_status()
    except httpx.HTTPError as exc:
        # Log the failure type only: never the prefix, which narrows the password down.
        logger.warning("Pwned Passwords lookup unavailable: %s", type(exc).__name__)
        return BreachResult("unavailable")

    for line in response.text.splitlines():
        candidate, _, count = line.strip().partition(":")
        if candidate.upper() == suffix:
            n = int(count) if count.strip().isdigit() else 0
            return BreachResult("found", n) if n > 0 else BreachResult("not_found")
    return BreachResult("not_found")
