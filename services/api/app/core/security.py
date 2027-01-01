"""Cryptographic utilities for JWT tokens and single-use Email OTPs."""

from __future__ import annotations

import hashlib
import hmac
import secrets
from datetime import UTC, datetime, timedelta
from typing import Any

import jwt

from app.core.config import SattvaSettings
from app.core.exceptions import UnauthorizedError


def generate_otp_code(length: int = 6) -> str:
    """Generate a cryptographically random numeric OTP code."""
    return "".join(str(secrets.randbelow(10)) for _ in range(length))


def hash_otp_code(email: str, code: str, secret: str) -> str:
    """Compute an HMAC-SHA256 digest of (email, code) so raw OTPs are never stored."""
    payload = f"{email.strip().lower()}:{code}".encode("utf-8")
    return hmac.new(secret.encode("utf-8"), payload, hashlib.sha256).hexdigest()


def create_token_pair(user_id: str, settings: SattvaSettings) -> dict[str, Any]:
    """Issue short-lived access JWT and rotating refresh JWT."""
    now = datetime.now(UTC)
    access_exp = now + timedelta(minutes=settings.jwt_access_ttl_min)
    refresh_exp = now + timedelta(days=settings.jwt_refresh_ttl_days)

    access_token = jwt.encode(
        {
            "sub": user_id,
            "type": "access",
            "iat": int(now.timestamp()),
            "exp": int(access_exp.timestamp()),
        },
        settings.jwt_secret,
        algorithm=settings.jwt_algorithm,
    )
    refresh_token = jwt.encode(
        {
            "sub": user_id,
            "type": "refresh",
            "jti": secrets.token_hex(16),
            "iat": int(now.timestamp()),
            "exp": int(refresh_exp.timestamp()),
        },
        settings.jwt_secret,
        algorithm=settings.jwt_algorithm,
    )
    return {
        "access_token": access_token,
        "refresh_token": refresh_token,
        "token_type": "bearer",
        "expires_in": settings.jwt_access_ttl_min * 60,
    }


def decode_access_token(token: str, settings: SattvaSettings) -> str:
    """Validate an access JWT strictly and return the user_id subject."""
    try:
        payload = jwt.decode(
            token,
            settings.jwt_secret,
            algorithms=[settings.jwt_algorithm],
            options={"require": ["sub", "exp", "type"]},
        )
    except jwt.PyJWTError as exc:
        raise UnauthorizedError("Invalid or expired authentication token.") from exc

    if payload.get("type") != "access":
        raise UnauthorizedError("Invalid token type.")
    return str(payload["sub"])


def decode_refresh_token(token: str, settings: SattvaSettings) -> str:
    """Validate a refresh JWT strictly and return the user_id subject."""
    try:
        payload = jwt.decode(
            token,
            settings.jwt_secret,
            algorithms=[settings.jwt_algorithm],
            options={"require": ["sub", "exp", "type"]},
        )
    except jwt.PyJWTError as exc:
        raise UnauthorizedError("Invalid or expired refresh token.") from exc

    if payload.get("type") != "refresh":
        raise UnauthorizedError("Invalid refresh token type.")
    return str(payload["sub"])
