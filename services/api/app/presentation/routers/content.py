"""Public content endpoints under /api/v1."""

from __future__ import annotations

from datetime import UTC, date, datetime

from fastapi import APIRouter, Depends, Query, Request
from fastapi.responses import FileResponse, JSONResponse, Response
from sqlalchemy.ext.asyncio import AsyncSession

from app.application.content_service import ContentService
from app.application.tts_service import get_or_generate_talk_tts
from app.core.config import SattvaSettings, get_settings
from app.infrastructure.storage.media_store import fetch_s3_object_bytes
from app.application.schemas import (
    ContentReportCreateDTO,
    CursorPageDTO,
    QuoteDetailDTO,
    QuoteDTO,
    SegmentDTO,
    TalkDetailDTO,
    TalkDTO,
    ThemeSummaryDTO,
    WorkDetailDTO,
)
from app.infrastructure.db.session import get_db
from app.presentation.dependencies import get_optional_user_id

router = APIRouter(tags=["Content"])


@router.get("/daily/quote", response_model=QuoteDTO)
async def get_daily_quote(
    target_date: date | None = Query(default=None, alias="date"),
    locale: str = Query(default="en"),
    user_id: str | None = Depends(get_optional_user_id),
    db: AsyncSession = Depends(get_db),
) -> QuoteDTO:
    day = target_date or datetime.now(UTC).date()
    return await ContentService(db).get_daily_quote(day, locale=locale, user_id=user_id)


@router.get("/daily/talk", response_model=TalkDTO)
async def get_daily_talk(
    target_date: date | None = Query(default=None, alias="date"),
    locale: str = Query(default="en"),
    user_id: str | None = Depends(get_optional_user_id),
    db: AsyncSession = Depends(get_db),
) -> TalkDTO:
    day = target_date or datetime.now(UTC).date()
    return await ContentService(db).get_daily_talk(day, locale=locale, user_id=user_id)


@router.get("/quotes", response_model=CursorPageDTO)
async def list_quotes(
    q: str | None = Query(default=None),
    theme: str | None = Query(default=None),
    language: str | None = Query(default=None),
    cursor: int = Query(default=0, ge=0),
    limit: int = Query(default=20, ge=1, le=100),
    user_id: str | None = Depends(get_optional_user_id),
    db: AsyncSession = Depends(get_db),
) -> CursorPageDTO:
    return await ContentService(db).list_quotes(
        q=q, theme=theme, language=language, cursor=cursor, limit=limit, user_id=user_id
    )


@router.get("/quotes/{quote_id}", response_model=QuoteDetailDTO)
async def get_quote_detail(
    quote_id: str,
    user_id: str | None = Depends(get_optional_user_id),
    db: AsyncSession = Depends(get_db),
) -> QuoteDetailDTO:
    return await ContentService(db).get_quote_detail(quote_id, user_id=user_id)


@router.get("/talks", response_model=CursorPageDTO)
async def list_talks(
    q: str | None = Query(default=None),
    theme: str | None = Query(default=None),
    language: str | None = Query(default=None),
    cursor: int = Query(default=0, ge=0),
    limit: int = Query(default=20, ge=1, le=100),
    user_id: str | None = Depends(get_optional_user_id),
    db: AsyncSession = Depends(get_db),
) -> CursorPageDTO:
    return await ContentService(db).list_talks(
        q=q, theme=theme, language=language, cursor=cursor, limit=limit, user_id=user_id
    )


@router.get("/talks/{talk_id}", response_model=TalkDetailDTO)
async def get_talk_detail(
    talk_id: str,
    user_id: str | None = Depends(get_optional_user_id),
    db: AsyncSession = Depends(get_db),
) -> TalkDetailDTO:
    return await ContentService(db).get_talk_detail(talk_id, user_id=user_id)


@router.get("/talks/{talk_id}/segments", response_model=list[SegmentDTO])
async def get_talk_segments(
    talk_id: str,
    db: AsyncSession = Depends(get_db),
) -> list[SegmentDTO]:
    return await ContentService(db).get_talk_segments(talk_id)


@router.get("/media/{object_key:path}")
async def stream_s3_media(
    object_key: str,
    request: Request,
    settings: SattvaSettings = Depends(get_settings),
):
    """Stream private HostAsia S3 objects with SigV4 signing & HTTP Range (206) seeking."""
    normalized_key = object_key.strip().lstrip("/")
    if not normalized_key or ".." in normalized_key or "\\" in normalized_key or "\x00" in normalized_key:
        return JSONResponse(status_code=400, content={"detail": "Invalid media object key."})
    if not (settings.hostasia_s3_access_key and settings.hostasia_s3_secret_key):
        return JSONResponse(status_code=503, content={"detail": "Object storage not configured."})
    range_header = request.headers.get("range")
    status_code, headers, body = await fetch_s3_object_bytes(
        normalized_key,
        settings,
        range_header=range_header,
    )
    if status_code not in {200, 206}:
        return JSONResponse(
            status_code=status_code if status_code in {404, 416} else 502,
            content={"detail": f"Upstream S3 returned HTTP {status_code}"},
        )
    if "accept-ranges" not in headers:
        headers["accept-ranges"] = "bytes"
    if "content-type" not in headers:
        lower_key = normalized_key.lower()
        if lower_key.endswith(".mp3"):
            headers["content-type"] = "audio/mpeg"
        elif lower_key.endswith(".wav"):
            headers["content-type"] = "audio/wav"
        elif lower_key.endswith(".mp4"):
            headers["content-type"] = "video/mp4"
    return Response(content=body, status_code=status_code, headers=headers)


@router.get("/talks/{talk_id}/tts")
async def get_talk_tts_audio(
    talk_id: str,
    segment_idx: int | None = Query(default=None, ge=0),
    db: AsyncSession = Depends(get_db),
):
    wav_path = await get_or_generate_talk_tts(db, talk_id, segment_idx=segment_idx)
    if not wav_path:
        return JSONResponse(
            status_code=503,
            content={
                "detail": "Kokoro local TTS engine not installed on API host; use browser TTS fallback."
            },
        )
    return FileResponse(path=str(wav_path), media_type="audio/wav", filename=wav_path.name)


@router.get("/works", response_model=CursorPageDTO)
async def list_works(
    kind: str | None = Query(default=None),
    cursor: int = Query(default=0, ge=0),
    limit: int = Query(default=20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
) -> CursorPageDTO:
    return await ContentService(db).list_works(kind=kind, cursor=cursor, limit=limit)


@router.get("/works/{slug}", response_model=WorkDetailDTO)
async def get_work_detail(
    slug: str,
    user_id: str | None = Depends(get_optional_user_id),
    db: AsyncSession = Depends(get_db),
) -> WorkDetailDTO:
    return await ContentService(db).get_work_detail(slug, user_id=user_id)


@router.get("/themes", response_model=list[ThemeSummaryDTO])
async def list_themes(db: AsyncSession = Depends(get_db)) -> list[ThemeSummaryDTO]:
    return await ContentService(db).get_themes_summary()


@router.get("/meditations")
async def list_meditations() -> list[dict]:
    return ContentService.list_meditations()


@router.post("/reports/content", status_code=201)
async def report_content(
    body: ContentReportCreateDTO,
    db: AsyncSession = Depends(get_db),
) -> dict[str, str]:
    return await ContentService(db).create_content_report(
        item_type=body.item_type,
        item_id=body.item_id,
        reason=body.reason,
        details=body.details,
    )
