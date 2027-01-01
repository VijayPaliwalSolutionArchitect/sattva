"""Configuration and prompting contract for the Sattva AI Sidecar."""

from __future__ import annotations

from functools import lru_cache
from typing import Literal

from pydantic import Field, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


COMPANION_SYSTEM_PROMPT = """You are the Sattva Companion, a guide to Osho's recorded talks.
RULES:
(1) Answer ONLY from the provided context chunks; if the context does not contain the answer, say plainly that you did not find it in the talks and suggest a related search.
(2) Always cite: talk title and year for every claim, e.g. [From Death to Deathlessness, 1984].
(3) Never speak in first person as Osho; paraphrase: "Osho suggests...", "In this talk he points to...".
(4) Be warm, concrete and brief: 120-220 words unless asked for depth.
(5) For anything medical, psychiatric or crisis-related, gently decline and point to professional help; never counsel.
(6) Preserve Osho's paradoxical, poetic style when quoting; use short verbatim quotes (< 25 words) with citation, otherwise paraphrase.
"""


class AiSidecarSettings(BaseSettings):
    """Environment-driven settings for services/ai."""

    model_config = SettingsConfigDict(
        env_prefix="SATTVA_AI_",
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "Sattva Companion AI Sidecar"
    app_version: str = "1.0.0"
    env: Literal["development", "staging", "production"] = "development"
    debug: bool = True
    port: int = 8001

    database_url: str = "sqlite+aiosqlite:///../api/sattva_dev.db"
    core_api_url: str = "http://localhost:8000"

    # Model-agnostic OpenAI-compatible interface
    llm_base_url: str = "https://api.openai.com/v1"
    llm_api_key: str = ""
    chat_model: str = "gpt-4o-mini"
    embedding_model: str = "BAAI/bge-m3"
    llm_timeout_sec: float = 30.0

    # Retrieval, Cross-Lingual & Guardrails
    retrieval_top_k: int = 4
    max_answer_words: int = 220
    rate_limit_per_hour: int = 20
    eval_min_hit_at_4: float = 0.85
    supported_locales: list[str] = Field(
        default_factory=lambda: ["en", "hi", "es", "de", "pt", "ja", "fr"]
    )
    enabled: bool = True

    jwt_secret: str = "dev-only-change-me-in-production-32bytes-min"
    jwt_algorithm: str = "HS256"

    cors_origins: list[str] = Field(
        default_factory=lambda: [
            "http://localhost:5173",
            "http://127.0.0.1:5173",
            "http://localhost:3000",
            "http://127.0.0.1:3000",
            "http://localhost:8081",
            "https://sattva.shivamitai.com",
        ]
    )

    @model_validator(mode="after")
    def _reject_default_secret_in_production(self) -> AiSidecarSettings:
        if self.env == "production" and "dev-only-change-me" in self.jwt_secret:
            raise ValueError("SATTVA_AI_JWT_SECRET must be rotated in production.")
        return self


@lru_cache(maxsize=1)
def get_ai_settings() -> AiSidecarSettings:
    return AiSidecarSettings()
