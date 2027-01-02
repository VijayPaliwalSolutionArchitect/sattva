"""AI Sidecar FastAPI application, SSE /api/v1/ask, threads, and rating routes."""

from __future__ import annotations

from collections import defaultdict, deque
from collections.abc import AsyncGenerator
from time import monotonic
from typing import Literal

import jwt
from fastapi import Depends, FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field
from sqlalchemy import text
from sqlalchemy.ext.asyncio import (
    AsyncEngine,
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)

from app.application.orchestrator import stream_companion_response
from app.core.config import AiSidecarSettings, get_ai_settings
from app.infrastructure.retriever import get_rag_stats

_engine: AsyncEngine | None = None
_factory: async_sessionmaker[AsyncSession] | None = None


def _get_session_factory() -> async_sessionmaker[AsyncSession]:
    global _engine, _factory
    if _factory is None:
        settings = get_ai_settings()
        kwargs: dict = {"future": True}
        if settings.database_url.startswith("sqlite"):
            kwargs["connect_args"] = {"check_same_thread": False}
        _engine = create_async_engine(settings.database_url, **kwargs)
        _factory = async_sessionmaker(bind=_engine, class_=AsyncSession, expire_on_commit=False)
    return _factory


async def get_ai_db() -> AsyncGenerator[AsyncSession, None]:
    async with _get_session_factory()() as session:
        yield session


class AskContextDTO(BaseModel):
    from_quote_id: str | None = None


class AskRequestDTO(BaseModel):
    thread_id: str | None = None
    question: str = Field(min_length=2, max_length=1000)
    locale: str = "en"
    mode: Literal["standard", "compare"] = "standard"
    context: AskContextDTO | None = None


class RateMessageDTO(BaseModel):
    rating: int = Field(ge=-1, le=1)


_ASK_RATE_BUCKETS: dict[str, deque[float]] = defaultdict(deque)


def _enforce_ask_rate_limit(client_ip: str, limit_per_hour: int) -> None:
    now = monotonic()
    # Periodically prune stale IP buckets to prevent unbounded memory growth
    if len(_ASK_RATE_BUCKETS) > 1024:
        stale_ips = [ip for ip, dq in _ASK_RATE_BUCKETS.items() if not dq or now - dq[-1] > 3600.0]
        for ip in stale_ips:
            _ASK_RATE_BUCKETS.pop(ip, None)
    window = _ASK_RATE_BUCKETS[client_ip]
    while window and now - window[0] > 3600.0:
        window.popleft()
    if len(window) >= limit_per_hour:
        raise HTTPException(
            status_code=429,
            detail="Companion rate limit reached. Please pause and try again shortly.",
        )
    window.append(now)


def create_ai_app(settings: AiSidecarSettings | None = None) -> FastAPI:
    cfg = settings or get_ai_settings()
    app = FastAPI(
        title=cfg.app_name,
        version=cfg.app_version,
        description="Sattva Companion — Grounded RAG + Agentic AI Sidecar.",
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=cfg.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.get("/health", tags=["System"])
    async def health() -> dict[str, str | bool]:
        return {
            "status": "ok",
            "service": "sattva-ai",
            "version": cfg.app_version,
            "llm_configured": bool(cfg.llm_api_key),
        }

    @app.get("/api/v1/rag/status", tags=["System"])
    async def rag_status(db: AsyncSession = Depends(get_ai_db)) -> dict:
        stats = await get_rag_stats(db)
        return {
            "status": "indexed",
            "engine": "local-bm25-crosslingual",
            **stats,
        }

    @app.post("/api/v1/ask", tags=["Companion"])
    async def ask(
        body: AskRequestDTO,
        request: Request,
        db: AsyncSession = Depends(get_ai_db),
    ) -> StreamingResponse:
        client_ip = request.client.host if request.client else "unknown"
        _enforce_ask_rate_limit(client_ip, cfg.rate_limit_per_hour)
        return StreamingResponse(
            stream_companion_response(
                db,
                cfg,
                question=body.question,
                thread_id=body.thread_id,
                locale=body.locale,
                mode=body.mode,
                from_quote_id=body.context.from_quote_id if body.context else None,
            ),
            media_type="text/event-stream",
            headers={
                "Cache-Control": "no-cache",
                "X-Accel-Buffering": "no",
            },
        )

    def _require_bearer_user_id(request: Request) -> str:
        auth_header = request.headers.get("authorization", "")
        if not auth_header.startswith("Bearer "):
            raise HTTPException(status_code=401, detail="Authentication required to rate messages.")
        token = auth_header[7:].strip()
        try:
            payload = jwt.decode(
                token,
                cfg.jwt_secret,
                algorithms=[cfg.jwt_algorithm],
                options={"require": ["sub", "exp", "type"]},
            )
        except jwt.PyJWTError as exc:
            raise HTTPException(status_code=401, detail="Invalid or expired token.") from exc
        if payload.get("type") != "access":
            raise HTTPException(status_code=401, detail="Invalid token type.")
        return str(payload["sub"])

    @app.post("/api/v1/ask/messages/{message_id}/rate", tags=["Companion"])
    async def rate_message(
        message_id: str,
        body: RateMessageDTO,
        request: Request,
        db: AsyncSession = Depends(get_ai_db),
    ) -> dict[str, str | int]:
        user_id = _require_bearer_user_id(request)
        row = (
            await db.execute(
                text(
                    "SELECT m.id, t.user_id FROM chat_messages m "
                    "JOIN chat_threads t ON t.id = m.thread_id "
                    "WHERE m.id = :id"
                ),
                {"id": message_id},
            )
        ).first()
        if not row:
            raise HTTPException(status_code=404, detail="Message not found.")
        owner_id = row[1]
        if owner_id and owner_id != user_id and not user_id.startswith("admin:"):
            raise HTTPException(status_code=403, detail="Cannot rate another user's message.")
        await db.execute(
            text("UPDATE chat_messages SET rating = :r WHERE id = :id"),
            {"r": body.rating, "id": message_id},
        )
        await db.commit()
        return {"message_id": message_id, "rating": body.rating}

    return app


app = create_ai_app()
