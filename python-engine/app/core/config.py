"""Runtime configuration from environment variables (NFR-01.11)."""

import os
from dataclasses import dataclass, field


def _bool(name: str, default: bool) -> bool:
    raw = os.getenv(name)
    return default if raw is None else raw.strip().lower() in ("1", "true", "yes", "on")


def _int(name: str, default: int) -> int:
    raw = os.getenv(name)
    return default if raw is None or not raw.strip() else int(raw)


@dataclass(frozen=True)
class Settings:
    environment: str = field(default_factory=lambda: os.getenv("ENVIRONMENT", "development"))
    allowed_origins: tuple[str, ...] = field(
        default_factory=lambda: tuple(o.strip() for o in os.getenv("ALLOWED_ORIGINS", "http://localhost:5173").split(",") if o.strip())
    )
    max_password_length: int = field(default_factory=lambda: _int("MAX_PASSWORD_LENGTH", 256))
    max_body_bytes: int = field(default_factory=lambda: _int("MAX_BODY_BYTES", 8192))
    analyze_rate_per_minute: int = field(default_factory=lambda: _int("ANALYZE_RATE_PER_MINUTE", 60))
    generate_rate_per_minute: int = field(default_factory=lambda: _int("GENERATE_RATE_PER_MINUTE", 60))
    trust_proxy: bool = field(default_factory=lambda: _bool("TRUST_PROXY", False))
    hibp_enabled: bool = field(default_factory=lambda: _bool("HIBP_ENABLED", True))
    hibp_timeout_seconds: float = field(default_factory=lambda: float(os.getenv("HIBP_TIMEOUT_SECONDS", "3")))
    signing_secret: str = field(default_factory=lambda: os.getenv("ANALYSIS_SIGNING_SECRET", ""))
    enable_docs: bool = field(default_factory=lambda: _bool("ENABLE_DOCS", True))

    def validate(self) -> None:
        if self.environment == "production":
            if len(self.signing_secret) < 32:
                raise RuntimeError("ANALYSIS_SIGNING_SECRET must be at least 32 characters in production")
            if any(o == "*" for o in self.allowed_origins):
                raise RuntimeError("Wildcard CORS origins are not allowed in production")
