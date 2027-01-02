"""Admin portal endpoints: login, system/DB/Redis status, corpus metrics, and reports."""

from __future__ import annotations

import asyncio
import hmac
import json
from collections.abc import Awaitable, Callable
from typing import Any, Literal

from fastapi import APIRouter, Depends, File, Form, UploadFile
from fastapi.responses import StreamingResponse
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

    # Probe live Kokoro-82M TTS Sidecar
    from app.application.tts_service import TTS_CACHE_DIR
    import httpx

    tts_online = False
    tts_engine = "browser-fallback"
    tts_loaded_languages: list[str] = []
    tts_kokoro_version: str | None = None
    tts_torch_version: str | None = None
    tts_whisper_version: str | None = None
    tts_device: str | None = None
    tts_cached_files = sum(1 for p in TTS_CACHE_DIR.glob("*.wav") if p.stat().st_size > 1024)
    if settings.tts_service_url.strip():
        try:
            async with httpx.AsyncClient(timeout=1.5) as client:
                t_resp = await client.get(f"{settings.tts_service_url.rstrip('/')}/health")
                if t_resp.status_code == 200:
                    t_data = t_resp.json()
                    tts_online = True
                    tts_engine = str(t_data.get("engine", "kokoro-82m"))
                    tts_loaded_languages = list(t_data.get("loaded_languages", []))
                    tts_kokoro_version = t_data.get("kokoro_version")
                    tts_torch_version = t_data.get("torch_version")
                    tts_whisper_version = t_data.get("whisper_version")
                    tts_device = t_data.get("device")
        except Exception:
            tts_online = False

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
            "minio_configured": bool(settings.minio_endpoint.strip()),
            "minio_endpoint": settings.minio_endpoint or "Local /uploads/media (MinIO optional)",
            "minio_bucket": settings.minio_bucket,
            "hostasia_configured": bool(
                settings.hostasia_s3_access_key and settings.hostasia_s3_secret_key
            ),
            "hostasia_endpoint": settings.hostasia_s3_endpoint,
            "hostasia_bucket": settings.hostasia_s3_bucket,
            "hostasia_region": settings.hostasia_s3_region,
            "tts_online": tts_online,
            "tts_engine": tts_engine,
            "tts_endpoint": settings.tts_service_url,
            "tts_loaded_languages": tts_loaded_languages,
            "tts_cached_files": tts_cached_files,
            "tts_upload_to_s3": settings.tts_upload_to_s3,
            "tts_kokoro_version": tts_kokoro_version,
            "tts_torch_version": tts_torch_version,
            "tts_whisper_version": tts_whisper_version,
            "tts_device": tts_device,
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


def _sse_frame(event: str, payload: dict[str, Any]) -> str:
    return f"event: {event}\ndata: {json.dumps(payload)}\n\n"


def _stream_ingest_response(
    runner: Callable[[Callable[[dict[str, Any]], Awaitable[None]]], Awaitable[dict[str, Any]]],
) -> StreamingResponse:
    async def _gen():
        queue: asyncio.Queue[tuple[str, dict[str, Any]] | None] = asyncio.Queue()

        async def emit(step: dict[str, Any]) -> None:
            await queue.put(("step", step))

        async def _task() -> None:
            try:
                job = await runner(emit)
                await queue.put(("complete", job))
            except Exception as exc:
                await queue.put(("error", {"detail": str(exc)}))
            finally:
                await queue.put(None)

        bg = asyncio.create_task(_task())
        try:
            while True:
                item = await queue.get()
                if item is None:
                    break
                ev, data = item
                yield _sse_frame(ev, data)
        finally:
            if not bg.done():
                bg.cancel()

    return StreamingResponse(
        _gen(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )


@router.post("/ingest/text")
async def admin_ingest_text(
    body: IngestTextDTO,
    stream: bool = False,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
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
    if stream:
        return _stream_ingest_response(
            lambda emit: ingest_text_content(db, body.content, body.format, opts, on_step=emit)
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
    stream: bool = False,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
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
    if stream:
        return _stream_ingest_response(
            lambda emit: ingest_remote_url(
                db,
                body.url,
                body.media_type,
                opts,
                transcript_override=body.transcript_override,
                on_step=emit,
            )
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


MAX_UPLOAD_BYTES = 50 * 1024 * 1024  # 50 MB upload cap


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
    transcript: str = Form(""),
    storage_target: str = Form("auto"),
    stream: bool = False,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
    settings: SattvaSettings = Depends(get_settings),
):
    _require_admin(user_id)
    raw = await file.read()
    if not raw:
        raise SattvaAppError(
            status_code=422,
            code="INGESTION_422",
            title="Empty file",
            detail="Uploaded file is empty.",
        )
    if len(raw) > MAX_UPLOAD_BYTES:
        raise SattvaAppError(
            status_code=413,
            code="PAYLOAD_TOO_LARGE_413",
            title="File too large",
            detail="Uploaded file exceeds the 50 MB limit.",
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
        transcript=transcript or None,
    )
    fname = file.filename or "upload.txt"
    if stream:
        return _stream_ingest_response(
            lambda emit: ingest_uploaded_file(
                db,
                fname,
                raw,
                opts,
                settings=settings,
                storage_target=storage_target,
                on_step=emit,
            )
        )
    try:
        return await ingest_uploaded_file(
            db,
            fname,
            raw,
            opts,
            settings=settings,
            storage_target=storage_target,
        )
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
    works = (await db.scalars(select(Work).order_by(Work.title).limit(50))).all()
    talks = (await db.scalars(select(Talk).order_by(Talk.id.desc()).limit(50))).all()
    quotes = (await db.scalars(select(Quote).order_by(Quote.quote_number.desc()).limit(50))).all()
    return {
        "works": [
            {
                "id": w.id,
                "slug": w.slug,
                "title": w.title,
                "subtitle": w.subtitle,
                "kind": w.kind,
                "language": w.language,
                "year": w.year,
                "description": w.description,
            }
            for w in works
        ],
        "talks": [
            {
                "id": t.id,
                "work_id": t.work_id,
                "slug": t.slug,
                "title": t.title,
                "language": t.language,
                "duration_sec": t.duration_sec,
                "summary": t.summary,
                "audio_url": t.audio_url,
                "video_url": t.video_url,
                "transcript_status": t.transcript_status,
                "themes": t.themes,
            }
            for t in talks
        ],
        "quotes": [
            {
                "id": q.id,
                "quote_number": q.quote_number,
                "text": q.text,
                "language": q.language,
                "themes": q.themes,
                "work_id": q.work_id,
                "verified": q.verified,
            }
            for q in quotes
        ],
    }


class WorkMutationDTO(BaseModel):
    title: str = Field(min_length=1, max_length=300)
    subtitle: str | None = None
    kind: Literal["series", "book", "qa_book"] = "series"
    language: str = "en"
    year: int | None = None
    description: str | None = None


class TalkMutationDTO(BaseModel):
    title: str = Field(min_length=1, max_length=300)
    work_id: str | None = None
    language: str = "en"
    duration_sec: int = 1800
    summary: str | None = None
    audio_url: str | None = None
    video_url: str | None = None
    themes: list[str] = Field(default_factory=list)
    transcript_status: str = "verified"


class QuoteMutationDTO(BaseModel):
    text: str = Field(min_length=3)
    language: str = "en"
    work_id: str | None = None
    themes: list[str] = Field(default_factory=list)
    context: str | None = None


@router.post("/works")
async def create_work_admin(
    body: WorkMutationDTO,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
) -> dict:
    _require_admin(user_id)
    import re
    import uuid

    slug = re.sub(r"[^a-z0-9]+", "-", body.title.lower()).strip("-")[:120] + f"-{uuid.uuid4().hex[:5]}"
    work = Work(
        slug=slug,
        title=body.title.strip(),
        subtitle=body.subtitle,
        kind=body.kind,
        language=body.language,
        year=body.year,
        description=body.description,
    )
    db.add(work)
    await db.commit()
    return {"id": work.id, "slug": work.slug, "title": work.title}


@router.patch("/works/{work_id}")
async def update_work_admin(
    work_id: str,
    body: WorkMutationDTO,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
) -> dict:
    _require_admin(user_id)
    work = await db.get(Work, work_id)
    if not work:
        raise NotFoundError("Work", work_id)
    work.title = body.title.strip()
    work.subtitle = body.subtitle
    work.kind = body.kind
    work.language = body.language
    work.year = body.year
    work.description = body.description
    await db.commit()
    return {"id": work.id, "title": work.title}


@router.delete("/works/{work_id}")
async def delete_work_admin(
    work_id: str,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
) -> dict[str, str]:
    _require_admin(user_id)
    work = await db.get(Work, work_id)
    if not work:
        raise NotFoundError("Work", work_id)
    await db.delete(work)
    await db.commit()
    return {"deleted": work_id}


@router.post("/talks")
async def create_talk_admin(
    body: TalkMutationDTO,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
) -> dict:
    _require_admin(user_id)
    import re
    import uuid
    from datetime import UTC, datetime

    slug = re.sub(r"[^a-z0-9]+", "-", body.title.lower()).strip("-")[:120] + f"-{uuid.uuid4().hex[:5]}"
    talk = Talk(
        slug=slug,
        work_id=body.work_id or None,
        title=body.title.strip(),
        recorded_on=datetime.now(UTC).date(),
        language=body.language,
        duration_sec=max(30, body.duration_sec),
        summary=body.summary,
        audio_url=body.audio_url or None,
        video_url=body.video_url or None,
        themes=body.themes or ["awareness"],
        transcript_status=body.transcript_status,
    )
    db.add(talk)
    await db.commit()
    return {"id": talk.id, "slug": talk.slug, "title": talk.title}


@router.patch("/talks/{talk_id}")
async def update_talk_admin(
    talk_id: str,
    body: TalkMutationDTO,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
) -> dict:
    _require_admin(user_id)
    talk = await db.get(Talk, talk_id)
    if not talk:
        raise NotFoundError("Talk", talk_id)
    talk.title = body.title.strip()
    if body.work_id is not None:
        talk.work_id = body.work_id or None
    talk.language = body.language
    talk.duration_sec = max(30, body.duration_sec)
    talk.summary = body.summary
    talk.audio_url = body.audio_url or None
    talk.video_url = body.video_url or None
    talk.themes = body.themes
    talk.transcript_status = body.transcript_status
    await db.commit()
    return {"id": talk.id, "title": talk.title}


@router.delete("/talks/{talk_id}")
async def delete_talk_admin(
    talk_id: str,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
) -> dict[str, str]:
    _require_admin(user_id)
    talk = await db.get(Talk, talk_id)
    if not talk:
        raise NotFoundError("Talk", talk_id)
    await db.delete(talk)
    await db.commit()
    return {"deleted": talk_id}


@router.post("/quotes")
async def create_quote_admin(
    body: QuoteMutationDTO,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
) -> dict:
    _require_admin(user_id)
    max_num = await db.scalar(select(func.max(Quote.quote_number))) or 350
    quote = Quote(
        quote_number=int(max_num) + 1,
        text=body.text.strip(),
        language=body.language,
        work_id=body.work_id or None,
        themes=body.themes or ["awareness"],
        context=body.context,
        verified=True,
    )
    db.add(quote)
    await db.commit()
    return {"id": quote.id, "quote_number": quote.quote_number}


@router.patch("/quotes/{quote_id}")
async def update_quote_admin(
    quote_id: str,
    body: QuoteMutationDTO,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
) -> dict:
    _require_admin(user_id)
    quote = await db.get(Quote, quote_id)
    if not quote:
        raise NotFoundError("Quote", quote_id)
    quote.text = body.text.strip()
    quote.language = body.language
    if body.work_id is not None:
        quote.work_id = body.work_id or None
    quote.themes = body.themes
    quote.context = body.context
    await db.commit()
    return {"id": quote.id}


@router.delete("/quotes/{quote_id}")
async def delete_quote_admin(
    quote_id: str,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
) -> dict[str, str]:
    _require_admin(user_id)
    quote = await db.get(Quote, quote_id)
    if not quote:
        raise NotFoundError("Quote", quote_id)
    await db.delete(quote)
    await db.commit()
    return {"deleted": quote_id}


@router.post("/seed/expand")
async def expand_seed_admin(
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
) -> dict[str, int]:
    _require_admin(user_id)
    from app.infrastructure.db.seed import ensure_expanded_media_seed

    return await ensure_expanded_media_seed(db)


class PromoteQuoteDTO(BaseModel):
    text: str = Field(min_length=5, max_length=1000)
    segment_id: str | None = None
    themes: list[str] = Field(default_factory=list)
    context: str | None = None


class SplitTalkDTO(BaseModel):
    title: str = Field(min_length=2, max_length=300)
    start_idx: int = Field(ge=0)
    end_idx: int = Field(ge=0)
    summary: str | None = None


@router.get("/talks/{talk_id}/curate")
async def get_talk_for_curation(
    talk_id: str,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
) -> dict:
    """Admin-only workspace payload to inspect all segments, promote quotes, or split a long talk."""
    _require_admin(user_id)
    talk = await db.get(Talk, talk_id)
    if not talk:
        raise NotFoundError("Talk", talk_id)
    segs = (
        await db.scalars(
            select(Segment).where(Segment.talk_id == talk.id).order_by(Segment.idx)
        )
    ).all()
    seg_ids = [s.id for s in segs]
    quotes: list[Quote] = []
    if seg_ids:
        quotes = list(
            (
                await db.scalars(
                    select(Quote)
                    .where(Quote.segment_id.in_(seg_ids))
                    .order_by(Quote.quote_number.desc())
                )
            ).all()
        )
    return {
        "talk": {
            "id": talk.id,
            "slug": talk.slug,
            "title": talk.title,
            "language": talk.language,
            "duration_sec": talk.duration_sec,
            "work_id": talk.work_id,
            "audio_url": talk.audio_url,
            "video_url": talk.video_url,
            "transcript_status": talk.transcript_status,
            "themes": talk.themes or [],
        },
        "segments": [
            {
                "id": s.id,
                "idx": s.idx,
                "start_ms": s.start_ms,
                "end_ms": s.end_ms,
                "text": s.text,
            }
            for s in segs
        ],
        "quotes": [
            {
                "id": q.id,
                "quote_number": q.quote_number,
                "text": q.text,
                "segment_id": q.segment_id,
                "themes": q.themes or [],
            }
            for q in quotes
        ],
    }


@router.post("/talks/{talk_id}/curate/promote-quote")
async def promote_segment_quote(
    talk_id: str,
    body: PromoteQuoteDTO,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
) -> dict:
    _require_admin(user_id)
    talk = await db.get(Talk, talk_id)
    if not talk:
        raise NotFoundError("Talk", talk_id)
    max_num = await db.scalar(select(func.max(Quote.quote_number))) or 350
    quote = Quote(
        quote_number=int(max_num) + 1,
        text=body.text.strip(),
        language=talk.language,
        work_id=talk.work_id,
        segment_id=body.segment_id or None,
        themes=body.themes or talk.themes or ["awareness"],
        context=body.context or f"Curated from {talk.title}",
        verified=True,
    )
    db.add(quote)
    await db.commit()
    return {
        "id": quote.id,
        "quote_number": quote.quote_number,
        "text": quote.text,
        "segment_id": quote.segment_id,
        "themes": quote.themes,
    }


@router.post("/talks/{talk_id}/curate/split")
async def split_talk_part(
    talk_id: str,
    body: SplitTalkDTO,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
) -> dict:
    """Create a standalone part Talk from a segment range of a long discourse."""
    _require_admin(user_id)
    import re
    import uuid
    from datetime import UTC, datetime

    talk = await db.get(Talk, talk_id)
    if not talk:
        raise NotFoundError("Talk", talk_id)
    lo, hi = min(body.start_idx, body.end_idx), max(body.start_idx, body.end_idx)
    segs = (
        await db.scalars(
            select(Segment)
            .where(Segment.talk_id == talk.id, Segment.idx >= lo, Segment.idx <= hi)
            .order_by(Segment.idx)
        )
    ).all()
    if not segs:
        raise SattvaAppError(
            status_code=422,
            code="SPLIT_EMPTY_422",
            title="Empty segment range",
            detail="No segments found in the selected range.",
        )

    base_ms = segs[0].start_ms
    end_ms = segs[-1].end_ms or (base_ms + 60_000)
    duration_sec = max(15, int((end_ms - base_ms) / 1000))
    slug = re.sub(r"[^a-z0-9]+", "-", body.title.lower()).strip("-")[:120] + f"-{uuid.uuid4().hex[:5]}"

    part_talk = Talk(
        slug=slug,
        work_id=talk.work_id,
        title=body.title.strip(),
        recorded_on=talk.recorded_on or datetime.now(UTC).date(),
        language=talk.language,
        duration_sec=duration_sec,
        summary=body.summary or f"Part split from '{talk.title}' (segments {lo + 1}–{hi + 1}).",
        audio_url=talk.audio_url,
        video_url=talk.video_url,
        transcript_status=talk.transcript_status,
        themes=talk.themes or ["awareness"],
    )
    db.add(part_talk)
    await db.flush()

    for new_idx, seg in enumerate(segs):
        db.add(
            Segment(
                talk_id=part_talk.id,
                idx=new_idx,
                start_ms=max(0, seg.start_ms - base_ms),
                end_ms=max(0, seg.end_ms - base_ms) if seg.end_ms is not None else None,
                text=seg.text,
                lang=seg.lang,
            )
        )
    await db.commit()
    return {
        "id": part_talk.id,
        "slug": part_talk.slug,
        "title": part_talk.title,
        "segments_created": len(segs),
        "duration_sec": duration_sec,
    }


@router.post("/talks/{talk_id}/transcribe")
async def transcribe_talk_admin(
    talk_id: str,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
    settings: SattvaSettings = Depends(get_settings),
) -> dict:
    _require_admin(user_id)
    from app.application.ingestion_service import transcribe_talk_from_storage

    try:
        return await transcribe_talk_from_storage(db, talk_id, settings)
    except Exception as exc:
        raise SattvaAppError(
            status_code=503,
            code="STT_FAILED_503",
            title="Transcription failed",
            detail=str(exc),
        ) from exc


@router.post("/talks/{talk_id}/tts/generate")
async def generate_talk_tts_admin(
    talk_id: str,
    segment_idx: int | None = None,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
) -> dict:
    _require_admin(user_id)
    from app.application.tts_service import get_or_generate_talk_tts

    wav_path = await get_or_generate_talk_tts(db, talk_id, segment_idx=segment_idx)
    if not wav_path:
        raise SattvaAppError(
            status_code=503,
            code="TTS_UNAVAILABLE_503",
            title="Kokoro TTS unavailable",
            detail="Kokoro-82M sidecar (:8002) is offline or returned no audio.",
        )
    suffix = f"?segment_idx={segment_idx}" if segment_idx is not None else ""
    return {
        "talk_id": talk_id,
        "status": "ready",
        "size_bytes": wav_path.stat().st_size,
        "url": f"/api/v1/talks/{talk_id}/tts{suffix}",
    }


@router.post("/storage/test")
async def test_storage_admin(
    provider: Literal["hostasia", "minio"] = "hostasia",
    user_id: str = Depends(get_current_user_id),
    settings: SattvaSettings = Depends(get_settings),
) -> dict:
    _require_admin(user_id)
    from app.infrastructure.storage.media_store import test_s3_connection

    return await test_s3_connection(settings, provider=provider)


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
