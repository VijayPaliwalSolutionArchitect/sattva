"""Environment-driven configuration for Sattva Kokoro TTS Sidecar."""

from __future__ import annotations

from functools import lru_cache

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class TtsSettings(BaseSettings):
    model_config = SettingsConfigDict(
        env_prefix="SATTVA_TTS_",
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "Sattva Kokoro TTS Sidecar"
    app_version: str = "1.0.0"
    host: str = "127.0.0.1"
    port: int = 8002
    default_voice: str = "af_heart"
    default_lang: str = "a"
    default_speed: float = Field(default=0.95, ge=0.5, le=2.0)
    max_chars: int = Field(default=12000, ge=100, le=50000)
    sample_rate: int = 24000
    preload: bool = False


@lru_cache(maxsize=1)
def get_tts_settings() -> TtsSettings:
    return TtsSettings()
