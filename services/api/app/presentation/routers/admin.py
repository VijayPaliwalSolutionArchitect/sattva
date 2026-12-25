"""Admin portal endpoints: login, system/DB/Redis status, corpus metrics, and reports."""

from __future__ import annotations

import hmac

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import SattvaSettings, get_settings
from app.core.exceptions import NotFoundError, UnauthorizedError
from app.core.security import create_token_pair
from app.infrastructure.db.models import (
    ContentReport,
    MeditationSession,
    Quote,
    Segment,
    Talk,
    User,
    Work,
)
from app.infrastructure.db.session import get_db
from app.presentation.dependencies import get_current_user_id

router = APIRouter(prefix="/admin", tags=["Admin"])


class AdminLoginDTO(BaseModel):
    email: str = Field(min_length=3, max_length=320)
    password: str = Field(min_length=4, max_length=128)


@router.post("/login")
async def admin_login(
    body: AdminLoginDTO,
    settings: SattvaSettings = Depends(get_settings),
) -> dict:
    email_ok = hmac.compare_digest(body.email.strip().lower(), settings.admin_email.lower())
    pass_ok = hmac.compare_digest(body.password, settings.admin_password)
    if not (email_ok and pass_ok):
        raise UnauthorizedError("Invalid admin credentials.")
    tokens = create_token_pair(f"admin:{settings.admin_email}", settings)
    return {**tokens, "admin_email": settings.admin_email}


@router.get("/overview")
async def admin_overview(
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
    settings: SattvaSettings = Depends(get_settings),
) -> dict:
    if not user_id.startswith("admin:"):
        raise UnauthorizedError("Admin access required.")

    works_count = await db.scalar(select(func.count(Work.id))) or 0
    talks_count = await db.scalar(select(func.count(Talk.id))) or 0
    segments_count = await db.scalar(select(func.count(Segment.id))) or 0
    quotes_count = await db.scalar(select(func.count(Quote.id))) or 0
    users_count = await db.scalar(select(func.count(User.id))) or 0
    sessions_count = await db.scalar(select(func.count(MeditationSession.id))) or 0

    reports = (
        await db.scalars(
            select(ContentReport).order_by(ContentReport.created_at.desc()).limit(25)
        )
    ).all()

    db_backend = "PostgreSQL 16 + pgvector" if "postgresql" in settings.database_url else "SQLite (Dev Local)"
    redis_status = "Configured" if settings.redis_url else "In-Memory Fallback"
    try:
        import redis.asyncio as aioredis

        r = aioredis.from_url(settings.redis_url, socket_connect_timeout=0.5)
        await r.ping()
        await r.aclose()
        redis_status = "Connected (Redis 7)"
    except Exception:
        redis_status = "In-Memory Dev Fallback (Redis offline)"

    return {
        "infrastructure": {
            "environment": settings.env,
            "database": db_backend,
            "redis": redis_status,
            "oauth_enabled": settings.enable_oauth,
        },
        "counts": {
            "works": works_count,
            "talks": talks_count,
            "segments": segments_count,
            "quotes": quotes_count,
            "users": users_count,
            "meditation_sessions": sessions_count,
        },
        "reports": [
            {
                "id": rep.id,
                "item_type": rep.item_type,
                "item_id": rep.item_id,
                "reason": rep.reason,
                "details": rep.details,
                "status": rep.status,
                "created_at": rep.created_at.isoformat(),
            }
            for rep in reports
        ],
    }


@router.patch("/reports/{report_id}")
async def resolve_report(
    report_id: str,
    status: str = "resolved",
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
) -> dict[str, str]:
    if not user_id.startswith("admin:"):
        raise UnauthorizedError("Admin access required.")
    rep = await db.get(ContentReport, report_id)
    if not rep:
        raise NotFoundError("ContentReport", report_id)
    rep.status = status
    await db.commit()
    return {"id": rep.id, "status": rep.status}
