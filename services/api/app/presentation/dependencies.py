"""FastAPI dependencies for authentication and settings injection."""

from __future__ import annotations

from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.core.config import SattvaSettings, get_settings
from app.core.exceptions import UnauthorizedError
from app.core.security import decode_access_token

_bearer = HTTPBearer(auto_error=False)


def get_optional_user_id(
    credentials: HTTPAuthorizationCredentials | None = Depends(_bearer),
    settings: SattvaSettings = Depends(get_settings),
) -> str | None:
    """Return user_id if a valid Bearer JWT is supplied, else None."""
    if credentials is None:
        return None
    return decode_access_token(credentials.credentials, settings)


def get_current_user_id(
    credentials: HTTPAuthorizationCredentials | None = Depends(_bearer),
    settings: SattvaSettings = Depends(get_settings),
) -> str:
    """Require a valid Bearer JWT and return the authenticated user_id."""
    if credentials is None:
        raise UnauthorizedError("Missing Bearer authentication token.")
    return decode_access_token(credentials.credentials, settings)
