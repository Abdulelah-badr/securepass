"""Request models (FR-02.1, FR-07, NFR-01.10)."""

from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.analyzers.policy import Policy

MAX_PASSWORD_LENGTH = 256


class AnalyzeRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    password: str = Field(min_length=1, max_length=MAX_PASSWORD_LENGTH)
    userInputs: list[str] = Field(default_factory=list, max_length=5)
    checkBreach: bool = True
    policy: Policy | None = None

    @field_validator("userInputs")
    @classmethod
    def _limit_inputs(cls, values: list[str]) -> list[str]:
        if any(len(v) > 120 for v in values):
            raise ValueError("Each user input must be at most 120 characters")
        return values


class GenerateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    mode: Literal["password", "passphrase"] = "password"
    length: int = Field(default=20, ge=8, le=128)
    lowercase: bool = True
    uppercase: bool = True
    digits: bool = True
    symbols: bool = True
    excludeAmbiguous: bool = False
    words: int = Field(default=6, ge=4, le=12)
    separator: Literal["-", "_", ".", " ", ""] = "-"
    capitalize: bool = False
    includeNumber: bool = False
