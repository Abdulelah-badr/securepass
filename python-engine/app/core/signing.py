"""HMAC-signed analysis summaries.

The browser forwards analysis summaries to the Node.js history API. Signing the
summary here lets Node.js verify it came from a real analysis instead of being
typed in by a user, so dashboard statistics can't be forged. The summary holds
only non-sensitive fields: score, level, issue codes and rounded entropy.
"""

import base64
import hashlib
import hmac
import json
import secrets
import time

MAX_AGE_SECONDS = 15 * 60


def _b64(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).decode("ascii").rstrip("=")


def _unb64(text: str) -> bytes:
    return base64.urlsafe_b64decode(text + "=" * (-len(text) % 4))


def _canonical(payload: dict) -> bytes:
    return json.dumps(payload, separators=(",", ":"), sort_keys=True).encode("utf-8")


def sign_summary(summary: dict, secret: str, now: float | None = None) -> str:
    payload = {**summary, "v": 1, "iat": int(now if now is not None else time.time()), "jti": secrets.token_hex(12)}
    body = _canonical(payload)
    sig = hmac.new(secret.encode("utf-8"), body, hashlib.sha256).digest()
    return f"{_b64(body)}.{_b64(sig)}"


def verify_summary(token: str, secret: str, now: float | None = None, max_age: int = MAX_AGE_SECONDS) -> dict:
    try:
        body_b64, sig_b64 = token.split(".")
        body, sig = _unb64(body_b64), _unb64(sig_b64)
    except ValueError as exc:
        raise ValueError("Malformed summary token") from exc
    expected = hmac.new(secret.encode("utf-8"), body, hashlib.sha256).digest()
    if not hmac.compare_digest(sig, expected):
        raise ValueError("Invalid summary signature")
    payload = json.loads(body)
    current = now if now is not None else time.time()
    if payload.get("iat", 0) > current + 60 or current - payload.get("iat", 0) > max_age:
        raise ValueError("Summary token expired")
    return payload
