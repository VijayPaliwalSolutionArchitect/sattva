"""Centralized, environment-driven configuration for Sattva Core API.

All tunable limits, security secrets, feature flags, and database/redis URLs
are loaded from environment variables (prefixed with SATTVA_) with safe
development defaults.
"""

from __future__ import annotations

from functools import lru_cache
from typing import Literal

from pydantic import Field, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class SattvaSettings(BaseSettings):
    """Typed application settings for services/api."""

    model_config = SettingsConfigDict(
        env_prefix="SATTVA_",
        env_file=(".env", "../../.env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "Sattva Core API"
    app_version: str = "1.0.0"
    env: Literal["development", "staging", "production"] = "development"
    debug: bool = True
    host: str = "0.0.0.0"
    port: int = 8000

    # Persistence
    database_url: str = "sqlite+aiosqlite:///./sattva_dev.db"
    db_pool_size: int = 10
    db_echo: bool = False
    redis_url: str = "redis://localhost:6379/0"

    # Security & JWT
    jwt_secret: str = Field(
        default="dev-only-change-me-in-production-32bytes-min",
        min_length=16,
    )
    jwt_algorithm: str = "HS256"
    jwt_access_ttl_min: int = 15
    jwt_refresh_ttl_days: int = 30
    otp_ttl_sec: int = 600
    otp_max_requests_per_hour: int = 5

    # CORS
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

    # Rate limits & domain constraints
    rate_limit_public_per_min: int = 120
    max_collections_per_user: int = 20
    default_page_limit: int = 20
    max_page_limit: int = 100

    # Feature flags & OAuth
    enable_oauth: bool = True
    google_client_id: str = ""
    enable_video_playback: bool = True
    auto_seed_dev_data: bool = True

    # Object Storage (HostAsia S3, MinIO / S3-compatible, with local /uploads fallback)
    storage_default_target: Literal["auto", "hostasia", "minio", "local"] = "auto"
    hostasia_s3_endpoint: str = "https://s3.hostasia.in"
    hostasia_s3_access_key: str = ""
    hostasia_s3_secret_key: str = ""
    hostasia_s3_bucket: str = "sattva"
    hostasia_s3_region: str = "in-east-1"

    minio_endpoint: str = ""
    minio_access_key: str = "minioadmin"
    minio_secret_key: str = "minioadmin"
    minio_bucket: str = "sattva-media"
    minio_secure: bool = False

    # Local Neural TTS Sidecar (Kokoro-82M)
    tts_service_url: str = "http://127.0.0.1:8002"
    tts_timeout_sec: float = 120.0
    tts_upload_to_s3: bool = False

    # Admin Portal Credentials (override in production .env!)
    admin_email: str = "admin@sattva.app"
    admin_password: str = "SattvaAdmin@2026"

    @model_validator(mode="after")
    def _reject_default_secrets_in_production(self) -> SattvaSettings:
        if self.env == "production":
            if "dev-only-change-me" in self.jwt_secret:
                raise ValueError("SATTVA_JWT_SECRET must be set in production.")
            if self.admin_password == "SattvaAdmin@2026":
                raise ValueError("SATTVA_ADMIN_PASSWORD must be rotated in production.")
        return self


@lru_cache(maxsize=1)
def get_settings() -> SattvaSettings:
    """Return cached singleton settings instance."""
    return SattvaSettings()
