"""HTTP endpoints. Submitted and generated passwords live only in request-scoped
local variables: nothing here stores, logs or echoes them (NFR-01.1, NFR-01.12).
"""

from fastapi import APIRouter, HTTPException, Request

from app.analyzers.analyzer import analyze
from app.analyzers.breach import BreachResult, check_pwned
from app.analyzers.policy import evaluate_policy
from app.core.signing import sign_summary
from app.generators.generator import (
    build_alphabets,
    generate_passphrase,
    generate_password,
    passphrase_entropy_bits,
    password_entropy_bits,
)

from .schemas import AnalyzeRequest, GenerateRequest

router = APIRouter()


@router.get("/health", tags=["meta"])
async def health():
    return {"status": "ok", "service": "securepass-engine"}


@router.post("/analyze", tags=["analysis"])
async def analyze_password(body: AnalyzeRequest, request: Request):
    settings = request.app.state.settings
    if body.checkBreach and settings.hibp_enabled:
        breach = await check_pwned(body.password, request.app.state.http, settings.hibp_timeout_seconds)
    else:
        breach = BreachResult("disabled" if body.checkBreach else "skipped")

    result = analyze(body.password, user_inputs=body.userInputs, breach=breach)
    result["policyCompliance"] = evaluate_policy(body.password, result, body.policy) if body.policy else None

    summary = {
        "score": result["score"],
        "strengthLevel": result["strengthLevel"],
        "entropyBits": round(result["entropyBits"]),
        "issues": [i["code"] for i in result["issues"]],
        "recommendations": [r["code"] for r in result["recommendations"]],
        "breached": breach.status == "found",
    }
    result["summaryToken"] = sign_summary(summary, settings.signing_secret) if settings.signing_secret else None
    return result


@router.post("/generate", tags=["generation"])
async def generate(body: GenerateRequest):
    try:
        if body.mode == "passphrase":
            value = generate_passphrase(body.words, body.separator, body.capitalize, body.includeNumber)
            bits = passphrase_entropy_bits(body.words, body.includeNumber)
        else:
            value = generate_password(body.length, body.lowercase, body.uppercase, body.digits, body.symbols, body.excludeAmbiguous)
            pool = len("".join(build_alphabets(body.lowercase, body.uppercase, body.digits, body.symbols, body.excludeAmbiguous)))
            bits = password_entropy_bits(body.length, pool)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from None
    return {"mode": body.mode, "password": value, "entropyBits": round(bits, 1)}
