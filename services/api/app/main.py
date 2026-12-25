"""FastAPI application factory for Sattva Core API."""

from __future__ import annotations

import uuid
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.core.config import SattvaSettings, get_settings
from app.core.exceptions import register_exception_handlers
from app.core.logging import configure_logging
from app.infrastructure.db.models import Base
from app.infrastructure.db.seed import seed_corpus
from app.infrastructure.db.session import get_engine, get_session_factory
from app.presentation.routers.admin import router as admin_router
from app.presentation.routers.content import router as content_router
from app.presentation.routers.user import router as user_router


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncIterator[None]:
    """Initialize schema & seed corpus in development when configured."""
    settings = get_settings()
    if settings.auto_seed_dev_data:
        engine = get_engine()
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
        async with get_session_factory()() as session:
            await seed_corpus(session)
    yield
    await get_engine().dispose()


def create_app(settings: SattvaSettings | None = None) -> FastAPI:
    """Construct and configure the FastAPI application."""
    cfg = settings or get_settings()
    configure_logging(cfg.debug)

    app = FastAPI(
        title=cfg.app_name,
        version=cfg.app_version,
        description="Sattva — Osho's wisdom, free for all. Core Content & User API.",
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=cfg.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.middleware("http")
    async def attach_request_id(request: Request, call_next):
        request_id = request.headers.get("X-Request-ID") or f"req_{uuid.uuid4().hex[:12]}"
        request.state.request_id = request_id
        response = await call_next(request)
        response.headers["X-Request-ID"] = request_id
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        return response

    register_exception_handlers(app)

    @app.get("/health", tags=["System"])
    async def health() -> dict[str, str]:
        return {"status": "ok", "service": "sattva-api", "version": cfg.app_version}

    app.include_router(content_router, prefix="/api/v1")
    app.include_router(user_router, prefix="/api/v1")
    app.include_router(admin_router, prefix="/api/v1")

    uploads_dir = Path(__file__).resolve().parents[1] / "uploads"
    uploads_dir.mkdir(parents=True, exist_ok=True)
    app.mount("/uploads", StaticFiles(directory=str(uploads_dir)), name="uploads")
    return app


app = create_app()
