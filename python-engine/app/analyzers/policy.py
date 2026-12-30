"""Password policy evaluation (FR-05).

Policies follow NIST SP 800-63B: they control length, blocklists, breach checks
and strength, and deliberately do NOT offer composition rules ("must contain an
uppercase letter and a symbol"). Unknown fields are rejected so a composition
rule can't be smuggled in through configuration.
"""

import re

from pydantic import BaseModel, ConfigDict, Field, model_validator

from .analyzer import STRENGTH_LEVELS


class Policy(BaseModel):
    model_config = ConfigDict(extra="forbid")

    minimumLength: int = Field(default=12, ge=8, le=64)
    maximumLength: int = Field(default=128, ge=64, le=256)
    blockCommonPasswords: bool = True
    blockBreachedPasswords: bool = True
    blockPersonalInfo: bool = True
    maxRepeatedCharacters: int | None = Field(default=None, ge=2, le=10)
    minimumStrengthLevel: str | None = None

    @model_validator(mode="after")
    def _check_level(self):
        if self.minimumStrengthLevel is not None and self.minimumStrengthLevel not in STRENGTH_LEVELS:
            raise ValueError(f"minimumStrengthLevel must be one of {STRENGTH_LEVELS}")
        return self


def _longest_run(password: str) -> int:
    longest = 0
    for m in re.finditer(r"(.)\1*", password, re.DOTALL):
        longest = max(longest, len(m.group(0)))
    return longest


def evaluate_policy(password: str, analysis: dict, policy: Policy) -> dict:
    issue_codes = {i["code"] for i in analysis["issues"]}
    rules: list[dict] = []

    def add(rule: str, passed: bool, **extra):
        rules.append({"rule": rule, "passed": bool(passed), **extra})

    add("minimumLength", analysis["length"] >= policy.minimumLength, required=policy.minimumLength)
    add("maximumLength", analysis["length"] <= policy.maximumLength, required=policy.maximumLength)
    if policy.blockCommonPasswords:
        add("blockCommonPasswords", "COMMON_PASSWORD" not in issue_codes)
    if policy.blockBreachedPasswords:
        status = analysis["breach"]["status"]
        extra = {} if status in ("found", "not_found") else {"note": "BREACH_CHECK_UNAVAILABLE"}
        add("blockBreachedPasswords", status != "found", **extra)
    if policy.blockPersonalInfo:
        add("blockPersonalInfo", "PERSONAL_INFO" not in issue_codes)
    if policy.maxRepeatedCharacters is not None:
        add("maxRepeatedCharacters", _longest_run(password) <= policy.maxRepeatedCharacters, required=policy.maxRepeatedCharacters)
    if policy.minimumStrengthLevel is not None:
        add(
            "minimumStrengthLevel",
            STRENGTH_LEVELS.index(analysis["strengthLevel"]) >= STRENGTH_LEVELS.index(policy.minimumStrengthLevel),
            required=policy.minimumStrengthLevel,
        )
    return {"compliant": all(r["passed"] for r in rules), "rules": rules}
