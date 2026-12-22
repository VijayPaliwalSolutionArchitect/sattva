"""RFC 7807 ProblemDetails exceptions and FastAPI handlers."""

from __future__ import annotations

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse


class SattvaAppError(Exception):
    """Base domain/application exception mapped to RFC 7807 ProblemDetails."""

    def __init__(
        self,
        *,
        status_code: int,
        code: str,
        title: str,
        detail: str,
    ) -> None:
        super().__init__(detail)
        self.status_code = status_code
        self.code = code
        self.title = title
        self.detail = detail


class NotFoundError(SattvaAppError):
    def __init__(self, resource: str, identifier: str) -> None:
        super().__init__(
            status_code=404,
            code="NOT_FOUND_404",
            title="Resource not found",
            detail=f"{resource} '{identifier}' was not found.",
        )


class UnauthorizedError(SattvaAppError):
    def __init__(self, detail: str = "Authentication required.") -> None:
        super().__init__(
            status_code=401,
            code="AUTH_401",
            title="Unauthorized",
            detail=detail,
        )


class ConflictError(SattvaAppError):
    def __init__(self, detail: str) -> None:
        super().__init__(
            status_code=409,
            code="CONFLICT_409",
            title="Conflict",
            detail=detail,
        )


class RateLimitError(SattvaAppError):
    def __init__(self, detail: str = "Too many requests. Please slow down.") -> None:
        super().__init__(
            status_code=429,
            code="RATE_429",
            title="Rate limit exceeded",
            detail=detail,
        )


def register_exception_handlers(app: FastAPI) -> None:
    """Attach uniform RFC 7807 problem+json handlers to FastAPI."""

    @app.exception_handler(SattvaAppError)
    async def handle_app_error(request: Request, exc: SattvaAppError) -> JSONResponse:
        request_id = getattr(request.state, "request_id", None)
        return JSONResponse(
            status_code=exc.status_code,
            media_type="application/problem+json",
            content={
                "type": f"https://sattva.app/errors/{exc.code}",
                "title": exc.title,
                "status": exc.status_code,
                "detail": exc.detail,
                "code": exc.code,
                "request_id": request_id,
            },
        )

    @app.exception_handler(RequestValidationError)
    async def handle_validation_error(
        request: Request, exc: RequestValidationError
    ) -> JSONResponse:
        request_id = getattr(request.state, "request_id", None)
        return JSONResponse(
            status_code=422,
            media_type="application/problem+json",
            content={
                "type": "https://sattva.app/errors/VALIDATION_422",
                "title": "Validation failed",
                "status": 422,
                "detail": "One or more request parameters failed validation.",
                "code": "VALIDATION_422",
                "errors": exc.errors(),
                "request_id": request_id,
            },
        )
