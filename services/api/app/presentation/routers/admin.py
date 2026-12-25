"""Admin portal endpoints: login, system/DB/Redis status, corpus metrics, and reports."""

from __future__ import annotations

import hmac
from typing import Literal

from fastapi import APIRouter, Depends, File, Form, UploadFile
from pydantic import BaseModel, Field
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.application.ingestion_service import (
    SUPPORTED_FORMATS,
    IngestOptions,
    ingest_remote_url,
    ingest_text_content,
    ingest_uploaded_file,
    list_ingestion_jobs,
)
from app.core.config import SattvaSettings, get_settings
from app.core.exceptions import NotFoundError, SattvaAppError, UnauthorizedError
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
            "video_playback_enabled": settings.enable_video_playback,
            "auto_seed_dev_data": settings.auto_seed_dev_data,
            "admin_email": settings.admin_email,
            "default_page_limit": settings.default_page_limit,
            "rate_limit_public_per_min": settings.rate_limit_public_per_min,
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


class IngestTextDTO(BaseModel):
    content: str = Field(min_length=1)
    format: Literal["txt", "md", "json", "jsonl", "csv", "tsv", "srt", "vtt", "html"] = "txt"
    work_title: str = "Sattva Ingested Collection"
    work_slug: str = ""
    talk_title: str = ""
    language: str = "en"
    kind: Literal["series", "book", "qa_book"] = "series"
    themes: list[str] = Field(default_factory=list)
    extract_quotes: bool = True
    summary: str | None = None


class IngestUrlDTO(BaseModel):
    url: str = Field(min_length=5)
    media_type: Literal["article", "youtube", "audio", "video", "json", "srt"] = "article"
    work_title: str = "Sattva Ingested Collection"
    work_slug: str = ""
    talk_title: str = ""
    language: str = "en"
    kind: Literal["series", "book", "qa_book"] = "series"
    themes: list[str] = Field(default_factory=list)
    extract_quotes: bool = True
    transcript_override: str = ""
    summary: str | None = None


def _require_admin(user_id: str) -> None:
    if not user_id.startswith("admin:"):
        raise UnauthorizedError("Admin access required.")


@router.get("/ingest/jobs")
async def get_ingestion_jobs(
    user_id: str = Depends(get_current_user_id),
) -> dict:
    _require_admin(user_id)
    return {"supported_formats": SUPPORTED_FORMATS, "jobs": list_ingestion_jobs()}


@router.post("/ingest/text")
async def admin_ingest_text(
    body: IngestTextDTO,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
) -> dict:
    _require_admin(user_id)
    opts = IngestOptions(
        work_title=body.work_title,
        work_slug=body.work_slug,
        talk_title=body.talk_title,
        language=body.language,
        kind=body.kind,
        themes=body.themes,
        extract_quotes=body.extract_quotes,
        summary=body.summary,
    )
    try:
        return await ingest_text_content(db, body.content, body.format, opts)
    except Exception as exc:
        raise SattvaAppError(
            status_code=422,
            code="INGESTION_422",
            title="Ingestion failed",
            detail=f"Ingestion failed: {exc}",
        ) from exc


@router.post("/ingest/url")
async def admin_ingest_url(
    body: IngestUrlDTO,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
) -> dict:
    _require_admin(user_id)
    opts = IngestOptions(
        work_title=body.work_title,
        work_slug=body.work_slug,
        talk_title=body.talk_title,
        language=body.language,
        kind=body.kind,
        themes=body.themes,
        extract_quotes=body.extract_quotes,
        summary=body.summary,
    )
    try:
        return await ingest_remote_url(
            db, body.url, body.media_type, opts, transcript_override=body.transcript_override
        )
    except Exception as exc:
        raise SattvaAppError(
            status_code=422,
            code="INGESTION_422",
            title="URL ingestion failed",
            detail=f"URL ingestion failed: {exc}",
        ) from exc


@router.post("/ingest/file")
async def admin_ingest_file(
    file: UploadFile = File(...),
    work_title: str = Form("Sattva Ingested Collection"),
    work_slug: str = Form(""),
    talk_title: str = Form(""),
    language: str = Form("en"),
    kind: str = Form("series"),
    themes: str = Form(""),
    extract_quotes: bool = Form(True),
    summary: str = Form(""),
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
) -> dict:
    _require_admin(user_id)
    raw = await file.read()
    if not raw:
        raise SattvaAppError(
            status_code=422,
            code="INGESTION_422",
            title="Empty file",
            detail="Uploaded file is empty.",
        )
    theme_list = [t.strip() for t in themes.split(",") if t.strip()]
    opts = IngestOptions(
        work_title=work_title,
        work_slug=work_slug,
        talk_title=talk_title,
        language=language,
        kind=kind,
        themes=theme_list,
        extract_quotes=extract_quotes,
        summary=summary or None,
    )
    try:
        return await ingest_uploaded_file(db, file.filename or "upload.txt", raw, opts)
    except Exception as exc:
        raise SattvaAppError(
            status_code=422,
            code="INGESTION_422",
            title="File ingestion failed",
            detail=f"File ingestion failed: {exc}",
        ) from exc


@router.get("/corpus")
async def admin_corpus_snapshot(
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
) -> dict:
    _require_admin(user_id)
    works = (await db.scalars(select(Work).order_by(Work.title).limit(30))).all()
    talks = (await db.scalars(select(Talk).order_by(Talk.id.desc()).limit(30))).all()
    quotes = (await db.scalars(select(Quote).order_by(Quote.id.desc()).limit(25))).all()
    return {
        "works": [
            {"id": w.id, "slug": w.slug, "title": w.title, "kind": w.kind, "language": w.language}
            for w in works
        ],
        "talks": [
            {
                "id": t.id,
                "slug": t.slug,
                "title": t.title,
                "language": t.language,
                "audio_url": t.audio_url,
                "video_url": t.video_url,
                "transcript_status": t.transcript_status,
            }
            for t in talks
        ],
        "quotes": [
            {"id": q.id, "text": q.text, "lang": q.lang, "themes": q.themes}
            for q in quotes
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
