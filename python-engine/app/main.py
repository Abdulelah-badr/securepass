"""SecurePass analysis engine (FastAPI).

Run locally:  uvicorn app.main:app --reload --port 8000
"""

import logging
from contextlib import asynccontextmanager

import httpx
from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

from app.api.routes import router
from app.core.config import Settings
from app.core.middleware import BodySizeLimitMiddleware, RateLimitMiddleware, SecurityHeadersMiddleware

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s %(message)s")
logger = logging.getLogger("securepass.engine")
# httpx logs every request URL at INFO, which would put HIBP range prefixes in the logs.
logging.getLogger("httpx").setLevel(logging.WARNING)
logging.getLogger("httpcore").setLevel(logging.WARNING)


def create_app(settings: Settings | None = None, http_client: httpx.AsyncClient | None = None) -> FastAPI:
    settings = settings or Settings()
    settings.validate()
    if not settings.signing_secret:
        logger.warning("ANALYSIS_SIGNING_SECRET is not set: summary tokens are disabled, so history saving will fail")

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        owns_client = http_client is None
        app.state.http = http_client or httpx.AsyncClient()
        try:
            yield
        finally:
            if owns_client:
                await app.state.http.aclose()

    app = FastAPI(
        title="SecurePass Analysis Engine",
        version="1.0.0",
        description="Password strength analysis, breach checking (k-anonymity) and secure generation. "
        "Submitted passwords are analysed in memory and never stored or logged.",
        lifespan=lifespan,
        docs_url="/docs" if settings.enable_docs else None,
        redoc_url=None,
        openapi_url="/openapi.json" if settings.enable_docs else None,
    )
    app.state.settings = settings
    if http_client is not None:
        app.state.http = http_client

    @app.exception_handler(RequestValidationError)
    async def validation_handler(request: Request, exc: RequestValidationError):
        # FastAPI's default 422 body echoes the submitted value ("input"), which
        # would send a rejected password straight back. Return field + message only.
        details = [{"field": ".".join(str(p) for p in e.get("loc", ()) if p != "body"), "message": e.get("msg", "")} for e in exc.errors()]
        return JSONResponse(status_code=422, content={"error": "VALIDATION_ERROR", "details": details})

    @app.exception_handler(StarletteHTTPException)
    async def http_handler(request: Request, exc: StarletteHTTPException):
        return JSONResponse(status_code=exc.status_code, content={"error": "REQUEST_ERROR", "message": str(exc.detail)})

    @app.exception_handler(Exception)
    async def unhandled_handler(request: Request, exc: Exception):
        logger.error("Unhandled error on %s: %s", request.url.path, type(exc).__name__)
        return JSONResponse(status_code=500, content={"error": "INTERNAL_ERROR"})

    app.include_router(router)

    # Middleware runs outermost-last: security headers wrap everything, then size limit, then rate limit.
    app.add_middleware(
        CORSMiddleware,
        allow_origins=list(settings.allowed_origins),
        allow_methods=["GET", "POST"],
        allow_headers=["Content-Type"],
        allow_credentials=False,
        max_age=600,
    )
    app.add_middleware(
        RateLimitMiddleware,
        limits={"/analyze": settings.analyze_rate_per_minute, "/generate": settings.generate_rate_per_minute},
        trust_proxy=settings.trust_proxy,
    )
    app.add_middleware(BodySizeLimitMiddleware, max_bytes=settings.max_body_bytes)
    app.add_middleware(SecurityHeadersMiddleware, hsts=settings.environment == "production")
    return app


app = create_app()
