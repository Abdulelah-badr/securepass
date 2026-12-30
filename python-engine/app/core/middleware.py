"""Pure-ASGI middleware: request-size limits, rate limiting and security headers.

Written against the raw ASGI interface so it runs before FastAPI parses (and
could log or echo) a request body.
"""

import json
import time
from collections import defaultdict, deque


async def _send_json(send, status: int, body: dict, extra_headers: list[tuple[bytes, bytes]] = ()) -> None:
    payload = json.dumps(body).encode()
    headers = [(b"content-type", b"application/json"), (b"content-length", str(len(payload)).encode()), *extra_headers]
    await send({"type": "http.response.start", "status": status, "headers": headers})
    await send({"type": "http.response.body", "body": payload})


class BodySizeLimitMiddleware:
    """Reject bodies larger than ``max_bytes`` (TC-07), including chunked uploads."""

    def __init__(self, app, max_bytes: int):
        self.app, self.max_bytes = app, max_bytes

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            return await self.app(scope, receive, send)
        headers = dict(scope.get("headers") or [])
        declared = headers.get(b"content-length")
        if declared is not None and declared.isdigit() and int(declared) > self.max_bytes:
            return await _send_json(send, 413, {"error": "PAYLOAD_TOO_LARGE"})

        received = 0
        too_large = False

        async def limited_receive():
            nonlocal received, too_large
            message = await receive()
            if message["type"] == "http.request":
                received += len(message.get("body", b""))
                if received > self.max_bytes:
                    too_large = True
                    return {"type": "http.request", "body": b"", "more_body": False}
            return message

        started = False

        async def guarded_send(message):
            nonlocal started
            if too_large and not started:
                started = True
                return await _send_json(send, 413, {"error": "PAYLOAD_TOO_LARGE"})
            if too_large:
                return None
            started = started or message["type"] == "http.response.start"
            return await send(message)

        await self.app(scope, limited_receive, guarded_send)


class RateLimitMiddleware:
    """Sliding-window limit per client IP and path (NFR-01.9).

    In-memory, so it is per-process. Behind several instances use a shared store
    (e.g. Redis); see docs/security/threat-model.md.
    """

    def __init__(self, app, limits: dict[str, int], trust_proxy: bool = False, window_seconds: int = 60, clock=time.monotonic):
        self.app, self.limits, self.trust_proxy = app, limits, trust_proxy
        self.window, self.clock = window_seconds, clock
        self.hits: dict[tuple[str, str], deque] = defaultdict(deque)

    def client_ip(self, scope) -> str:
        if self.trust_proxy:
            for name, value in scope.get("headers") or []:
                if name == b"x-forwarded-for":
                    return value.decode("latin-1").split(",")[0].strip()
        client = scope.get("client")
        return client[0] if client else "unknown"

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http" or scope.get("method") == "OPTIONS" or scope.get("path") not in self.limits:
            return await self.app(scope, receive, send)
        path = scope["path"]
        key = (self.client_ip(scope), path)
        now = self.clock()
        window = self.hits[key]
        while window and now - window[0] >= self.window:
            window.popleft()
        if len(window) >= self.limits[path]:
            retry = max(1, int(self.window - (now - window[0])))
            return await _send_json(send, 429, {"error": "RATE_LIMITED"}, [(b"retry-after", str(retry).encode())])
        window.append(now)
        if len(self.hits) > 50_000:  # crude memory bound
            self.hits.clear()
        await self.app(scope, receive, send)


SECURITY_HEADERS = [
    (b"x-content-type-options", b"nosniff"),
    (b"x-frame-options", b"DENY"),
    (b"referrer-policy", b"no-referrer"),
    (b"cache-control", b"no-store"),
    (b"cross-origin-resource-policy", b"same-site"),
    (b"permissions-policy", b"camera=(), microphone=(), geolocation=()"),
]


class SecurityHeadersMiddleware:
    def __init__(self, app, hsts: bool = False):
        self.app = app
        self.headers = SECURITY_HEADERS + ([(b"strict-transport-security", b"max-age=31536000; includeSubDomains")] if hsts else [])

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            return await self.app(scope, receive, send)

        async def send_with_headers(message):
            if message["type"] == "http.response.start":
                existing = {k.lower() for k, _ in message.get("headers", [])}
                docs = scope.get("path", "").startswith(("/docs", "/openapi.json", "/redoc"))
                extra = [(k, v) for k, v in self.headers if k not in existing and not (docs and k == b"cache-control")]
                if not docs:
                    extra.append((b"content-security-policy", b"default-src 'none'; frame-ancestors 'none'"))
                message = {**message, "headers": list(message.get("headers", [])) + extra}
            await send(message)

        await self.app(scope, receive, send_with_headers)
