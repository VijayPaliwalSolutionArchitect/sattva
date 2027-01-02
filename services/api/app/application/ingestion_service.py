"""Universal multi-format content ingestion service for Sattva Core API.

Supports ingesting:
- Plain text & Markdown (.txt, .md)
- Structured JSON & JSONL (.json, .jsonl)
- Tabular CSV & TSV (.csv, .tsv)
- Subtitles & Timed Transcripts (.srt, .vtt)
- HTML & Web Articles (.html, .htm)
- Office & E-book documents (.docx, .epub, .pdf)
- Audio & Video media files (.mp3, .wav, .m4a, .ogg, .mp4, .webm)
- Remote URLs, YouTube links, and direct media stream URLs
"""

from __future__ import annotations

import csv
import html
import io
import json
import mimetypes
import re
import uuid
import zipfile
from collections.abc import Awaitable, Callable
from dataclasses import dataclass, field
from datetime import UTC, datetime
from pathlib import Path
from typing import Any
from xml.etree import ElementTree as ET

StepEmitter = Callable[[dict[str, Any]], Awaitable[None]] | None

import httpx
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import SattvaSettings, get_settings
from app.infrastructure.db.models import Quote, Segment, Talk, Work
from app.infrastructure.storage.media_store import store_media_object

UPLOAD_MEDIA_DIR = Path(__file__).resolve().parents[2] / "uploads" / "media"
UPLOAD_MEDIA_DIR.mkdir(parents=True, exist_ok=True)

SUPPORTED_FORMATS: list[dict[str, str]] = [
    {"id": "txt", "label": "Plain Text", "extensions": ".txt", "category": "document"},
    {"id": "md", "label": "Markdown", "extensions": ".md, .markdown", "category": "document"},
    {"id": "json", "label": "JSON / JSONL", "extensions": ".json, .jsonl", "category": "structured"},
    {"id": "csv", "label": "CSV / TSV", "extensions": ".csv, .tsv", "category": "structured"},
    {"id": "srt", "label": "SRT / WebVTT Subtitles", "extensions": ".srt, .vtt", "category": "transcript"},
    {"id": "html", "label": "HTML / Web Page", "extensions": ".html, .htm", "category": "document"},
    {"id": "docx", "label": "Word Document", "extensions": ".docx", "category": "document"},
    {"id": "epub", "label": "EPUB E-Book", "extensions": ".epub", "category": "document"},
    {"id": "pdf", "label": "PDF Document", "extensions": ".pdf", "category": "document"},
    {"id": "audio", "label": "Audio File", "extensions": ".mp3, .wav, .m4a, .ogg, .aac, .flac", "category": "media"},
    {"id": "video", "label": "Video File", "extensions": ".mp4, .webm, .mov", "category": "media"},
    {"id": "url", "label": "URL / YouTube / Stream", "extensions": "https://...", "category": "remote"},
]

AUDIO_EXTENSIONS = {".mp3", ".wav", ".m4a", ".ogg", ".aac", ".flac"}
VIDEO_EXTENSIONS = {".mp4", ".webm", ".mov"}

JOBS_LOG_FILE = Path(__file__).resolve().parents[2] / "uploads" / "ingestion_jobs.json"
JOBS_LOG_FILE.parent.mkdir(parents=True, exist_ok=True)


def _load_persisted_jobs() -> list[dict[str, Any]]:
    try:
        if JOBS_LOG_FILE.exists():
            data = json.loads(JOBS_LOG_FILE.read_text(encoding="utf-8"))
            if isinstance(data, list):
                return data[:50]
    except Exception:
        pass
    return []


def _save_persisted_jobs(jobs: list[dict[str, Any]]) -> None:
    try:
        tmp = JOBS_LOG_FILE.with_suffix(".json.tmp")
        tmp.write_text(json.dumps(jobs[:50], indent=2), encoding="utf-8")
        tmp.replace(JOBS_LOG_FILE)
    except Exception:
        pass


_INGESTION_JOBS: list[dict[str, Any]] = _load_persisted_jobs()


@dataclass
class IngestOptions:
    work_title: str = "Sattva Ingested Collection"
    work_slug: str = ""
    talk_title: str = ""
    language: str = "en"
    kind: str = "series"
    themes: list[str] = field(default_factory=list)
    extract_quotes: bool = True
    audio_url: str | None = None
    video_url: str | None = None
    summary: str | None = None
    transcript: str | None = None


def _slugify(value: str) -> str:
    cleaned = re.sub(r"[^a-zA-Z0-9]+", "-", value.strip().lower()).strip("-")
    return cleaned[:140] or f"item-{uuid.uuid4().hex[:8]}"


def _parse_timestamp_ms(raw: str) -> int:
    """Parse HH:MM:SS,mmm or MM:SS.mmm into milliseconds."""
    norm = raw.strip().replace(",", ".")
    parts = norm.split(":")
    try:
        if len(parts) == 3:
            h, m, s = float(parts[0]), float(parts[1]), float(parts[2])
            return int((h * 3600 + m * 60 + s) * 1000)
        if len(parts) == 2:
            m, s = float(parts[0]), float(parts[1])
            return int((m * 60 + s) * 1000)
        return int(float(norm) * 1000)
    except ValueError:
        return 0


def _parse_srt_or_vtt(text: str) -> list[dict[str, Any]]:
    """Parse SRT or WebVTT subtitles into timed segments."""
    lines = text.replace("\r\n", "\n").split("\n")
    segments: list[dict[str, Any]] = []
    time_re = re.compile(
        r"(\d{1,2}:?\d{2}:\d{2}[,.]\d{3}|\d{1,2}:\d{2}[,.]\d{3})\s*-->\s*(\d{1,2}:?\d{2}:\d{2}[,.]\d{3}|\d{1,2}:\d{2}[,.]\d{3})"
    )
    i = 0
    while i < len(lines):
        match = time_re.search(lines[i])
        if match:
            start_ms = _parse_timestamp_ms(match.group(1))
            end_ms = _parse_timestamp_ms(match.group(2))
            i += 1
            cue_lines: list[str] = []
            while i < len(lines) and lines[i].strip():
                cue_lines.append(re.sub(r"<[^>]+>", "", lines[i].strip()))
                i += 1
            cue_text = " ".join(cue_lines).strip()
            if cue_text:
                segments.append({"start_ms": start_ms, "end_ms": end_ms, "text": cue_text})
        else:
            i += 1
    return segments


def _strip_html(raw_html: str) -> str:
    cleaned = re.sub(r"(?is)<(script|style|noscript).*?>.*?</\1>", " ", raw_html)
    cleaned = re.sub(r"(?i)</(p|div|h1|h2|h3|h4|li|br|section|article)>", "\n\n", cleaned)
    cleaned = re.sub(r"<[^>]+>", " ", cleaned)
    cleaned = html.unescape(cleaned)
    cleaned = re.sub(r"[ \t]+", " ", cleaned)
    cleaned = re.sub(r"\n{3,}", "\n\n", cleaned)
    return cleaned.strip()


def _extract_docx_text(raw_bytes: bytes) -> str:
    with zipfile.ZipFile(io.BytesIO(raw_bytes)) as zf:
        if "word/document.xml" not in zf.namelist():
            return ""
        xml_bytes = zf.read("word/document.xml")
    root = ET.fromstring(xml_bytes)
    paragraphs: list[str] = []
    for p in root.iter():
        if p.tag.endswith("}p"):
            texts = [t.text for t in p.iter() if t.tag.endswith("}t") and t.text]
            if texts:
                paragraphs.append("".join(texts))
    return "\n\n".join(paragraphs)


def _extract_epub_text(raw_bytes: bytes) -> str:
    chunks: list[str] = []
    with zipfile.ZipFile(io.BytesIO(raw_bytes)) as zf:
        html_files = sorted(
            name for name in zf.namelist() if name.lower().endswith((".xhtml", ".html", ".htm"))
        )
        for name in html_files:
            raw = zf.read(name).decode("utf-8", errors="ignore")
            stripped = _strip_html(raw)
            if stripped:
                chunks.append(stripped)
    return "\n\n".join(chunks)


def _extract_pdf_text(raw_bytes: bytes) -> str:
    try:
        import pypdf  # type: ignore[import-not-found]

        reader = pypdf.PdfReader(io.BytesIO(raw_bytes))
        pages = [page.extract_text() or "" for page in reader.pages]
        return "\n\n".join(p.strip() for p in pages if p.strip())
    except Exception:
        # Lightweight fallback for uncompressed PDF text operators
        decoded = raw_bytes.decode("latin-1", errors="ignore")
        matches = re.findall(r"\(([^()]{4,240})\)\s*Tj", decoded)
        if matches:
            return " ".join(matches)
        return ""


def _strip_citations_and_urls(text: str) -> str:
    """Remove inline markdown URLs and bracketed numeric citations for cleaner quotes & TTS."""
    cleaned = re.sub(r"\[\d+\]\s*\(https?://[^)]+\)", "", text)
    cleaned = re.sub(r"\(https?://[^)]+\)", "", cleaned)
    cleaned = re.sub(r"https?://\S+", "", cleaned)
    cleaned = re.sub(r"\[\d+\]", "", cleaned)
    cleaned = re.sub(r"\*\*(.*?)\*\*", r"\1", cleaned)
    cleaned = re.sub(r"\s{2,}", " ", cleaned)
    return cleaned.strip()


def _chunk_text_to_segments(text: str, words_per_chunk: int = 180) -> list[dict[str, Any]]:
    """Split prose into ~180-word segments with estimated playback timestamps.

    Handles blank-line paragraphs, single-newline files, CRLF endings, and
    single giant blocks without newlines by falling back to sentence splitting.
    """
    normalized = text.replace("\r\n", "\n").replace("\r", "\n").strip()
    if not normalized:
        return []

    raw_paragraphs = [p.strip() for p in re.split(r"\n{2,}", normalized) if p.strip()]
    units: list[str] = []
    for para in raw_paragraphs:
        if len(para.split()) <= words_per_chunk:
            units.append(para)
        else:
            # Break large paragraph on single newlines first, then sentences
            sub_lines = [ln.strip() for ln in para.split("\n") if ln.strip()]
            for ln in sub_lines:
                if len(ln.split()) <= words_per_chunk:
                    units.append(ln)
                else:
                    sentences = re.split(r"(?<=[.!?।])\s+", ln)
                    units.extend(s.strip() for s in sentences if s.strip())

    if not units:
        return []

    segments: list[dict[str, Any]] = []
    current_words: list[str] = []
    current_ms = 0

    for unit in units:
        words = unit.split()
        if current_words and len(current_words) + len(words) > words_per_chunk:
            chunk_text = " ".join(current_words)
            duration_ms = max(12_000, int(len(current_words) * 420))
            segments.append(
                {
                    "start_ms": current_ms,
                    "end_ms": current_ms + duration_ms,
                    "text": chunk_text,
                }
            )
            current_ms += duration_ms
            current_words = []
        current_words.extend(words)

    if current_words:
        chunk_text = " ".join(current_words)
        duration_ms = max(12_000, int(len(current_words) * 420))
        segments.append(
            {
                "start_ms": current_ms,
                "end_ms": current_ms + duration_ms,
                "text": chunk_text,
            }
        )
    return segments


def _extract_candidate_quotes(segments: list[dict[str, Any]], max_quotes: int = 6) -> list[str]:
    """Extract crisp, memorable sentences from segments as Quote candidates."""
    quotes: list[str] = []
    seen: set[str] = set()
    for seg in segments:
        cleaned_seg = _strip_citations_and_urls(seg["text"])
        sentences = re.split(r"(?<=[.!?।])\s+", cleaned_seg)
        for sentence in sentences:
            s = sentence.strip().strip('"“”\'')
            if "http://" in s or "https://" in s:
                continue
            if 40 <= len(s) <= 240 and s not in seen:
                seen.add(s)
                quotes.append(s)
                if len(quotes) >= max_quotes:
                    return quotes
    return quotes


async def _get_or_create_work(db: AsyncSession, opts: IngestOptions) -> Work:
    slug = _slugify(opts.work_slug or opts.work_title or "sattva-ingested")
    existing = await db.scalar(select(Work).where(Work.slug == slug))
    if existing:
        return existing

    kind = opts.kind if opts.kind in {"series", "book", "qa_book"} else "series"
    work = Work(
        slug=slug,
        title=opts.work_title.strip() or "Sattva Ingested Collection",
        subtitle="Ingested via Sattva Content Studio",
        kind=kind,
        language=opts.language or "en",
        year=datetime.now(UTC).year,
        description=opts.summary or "Ingested into the Sattva wisdom archive.",
        license_note="Curated for free study & reflection",
    )
    db.add(work)
    await db.flush()
    return work


async def _persist_structured_json(
    db: AsyncSession,
    payload: Any,
    opts: IngestOptions,
    source_label: str,
) -> dict[str, Any]:
    work = await _get_or_create_work(db, opts)
    items = payload if isinstance(payload, list) else [payload]
    talks_created = 0
    segments_created = 0
    quotes_created = 0
    last_talk_id: str | None = None

    for item in items:
        if not isinstance(item, dict):
            continue
        if "quote" in item or ("text" in item and "segments" not in item and "title" not in item):
            q_text = str(item.get("quote") or item.get("text") or "").strip()
            if q_text:
                q = Quote(
                    text=q_text,
                    language=str(item.get("language") or item.get("lang") or opts.language or "en"),
                    work_id=work.id,
                    themes=item.get("themes") or opts.themes or ["awareness"],
                    verified=True,
                )
                db.add(q)
                quotes_created += 1
            continue

        t_title = str(item.get("title") or opts.talk_title or f"Ingested Discourse ({source_label})").strip()
        raw_segs = item.get("segments")
        if isinstance(raw_segs, list) and raw_segs:
            segs = [
                {
                    "start_ms": int(s.get("start_ms", idx * 30_000)),
                    "end_ms": s.get("end_ms"),
                    "text": str(s.get("text", "")).strip(),
                }
                for idx, s in enumerate(raw_segs)
                if isinstance(s, dict) and str(s.get("text", "")).strip()
            ]
        else:
            body = str(item.get("transcript") or item.get("body") or item.get("text") or "").strip()
            segs = _chunk_text_to_segments(body)

        talk_slug = _slugify(f"{work.slug}-{t_title}-{uuid.uuid4().hex[:6]}")
        duration_sec = max(60, int((segs[-1]["end_ms"] or 180_000) / 1000)) if segs else 1200
        talk = Talk(
            work_id=work.id,
            slug=talk_slug,
            title=t_title,
            recorded_on=datetime.now(UTC).date(),
            language=str(item.get("language") or opts.language or "en"),
            duration_sec=duration_sec,
            summary=str(item.get("summary") or opts.summary or f"Ingested from {source_label}."),
            audio_url=item.get("audio_url") or opts.audio_url,
            video_url=item.get("video_url") or opts.video_url,
            transcript_status="verified" if segs else "pending",
            themes=item.get("themes") or opts.themes or ["meditation", "awareness"],
        )
        db.add(talk)
        await db.flush()
        talks_created += 1
        last_talk_id = talk.id

        for idx, s in enumerate(segs):
            db.add(
                Segment(
                    talk_id=talk.id,
                    idx=idx,
                    start_ms=int(s.get("start_ms", 0)),
                    end_ms=s.get("end_ms"),
                    text=s["text"],
                    lang=talk.language,
                )
            )
            segments_created += 1

        if opts.extract_quotes and segs:
            max_num = await db.scalar(select(func.max(Quote.quote_number))) or 350
            for q_text in _extract_candidate_quotes(segs):
                max_num = int(max_num) + 1
                db.add(
                    Quote(
                        quote_number=max_num,
                        text=q_text,
                        language=talk.language,
                        work_id=work.id,
                        themes=talk.themes,
                        verified=True,
                    )
                )
                quotes_created += 1

    await db.commit()
    return {
        "work_id": work.id,
        "work_slug": work.slug,
        "talk_id": last_talk_id,
        "talks_created": talks_created,
        "segments_created": segments_created,
        "quotes_created": quotes_created,
    }


async def _persist_prose_or_segments(
    db: AsyncSession,
    segs: list[dict[str, Any]],
    opts: IngestOptions,
    source_label: str,
) -> dict[str, Any]:
    work = await _get_or_create_work(db, opts)
    t_title = opts.talk_title.strip() or f"Ingested Talk ({source_label})"
    talk_slug = _slugify(f"{work.slug}-{t_title}-{uuid.uuid4().hex[:6]}")
    duration_sec = max(60, int((segs[-1]["end_ms"] or 180_000) / 1000)) if segs else 1200

    talk = Talk(
        work_id=work.id,
        slug=talk_slug,
        title=t_title,
        recorded_on=datetime.now(UTC).date(),
        language=opts.language or "en",
        duration_sec=duration_sec,
        summary=opts.summary or f"Ingested from {source_label}.",
        audio_url=opts.audio_url,
        video_url=opts.video_url,
        transcript_status="verified" if segs else "pending",
        themes=opts.themes or ["meditation", "awareness"],
    )
    db.add(talk)
    await db.flush()

    for idx, s in enumerate(segs):
        db.add(
            Segment(
                talk_id=talk.id,
                idx=idx,
                start_ms=int(s.get("start_ms", 0)),
                end_ms=s.get("end_ms"),
                text=s["text"],
                lang=talk.language,
            )
        )

    quotes_created = 0
    if opts.extract_quotes and segs:
        max_num = await db.scalar(select(func.max(Quote.quote_number))) or 350
        for q_text in _extract_candidate_quotes(segs):
            max_num = int(max_num) + 1
            db.add(
                Quote(
                    quote_number=max_num,
                    text=q_text,
                    language=talk.language,
                    work_id=work.id,
                    themes=talk.themes,
                    verified=True,
                )
            )
            quotes_created += 1

    await db.commit()
    return {
        "work_id": work.id,
        "work_slug": work.slug,
        "talk_id": talk.id,
        "talks_created": 1,
        "segments_created": len(segs),
        "quotes_created": quotes_created,
    }


def _estimate_media_duration_ms(filename: str, raw_bytes: bytes) -> int:
    """Estimate media duration in ms (exact for PCM WAV, ~128 kbps fallback for MP3/M4A)."""
    ext = Path(filename).suffix.lower()
    if ext == ".wav":
        try:
            import wave

            with wave.open(io.BytesIO(raw_bytes), "rb") as wf:
                frames = wf.getnframes()
                rate = wf.getframerate() or 1
                return max(1000, int((frames / rate) * 1000))
        except Exception:
            pass
    # Rough 128 kbps (~16 KB/sec) estimate for compressed audio/video
    est_sec = max(10, int(len(raw_bytes) / 16_000))
    return est_sec * 1000


def _step(stage: str, status: str, message: str) -> dict[str, Any]:
    return {
        "stage": stage,
        "status": status,
        "message": message,
        "at": datetime.now(UTC).isoformat(),
    }


async def _emit(emitter: StepEmitter, steps: list[dict[str, Any]], stage: str, status: str, message: str) -> None:
    """Append or update a stage in `steps` and notify the live SSE emitter."""
    entry = _step(stage, status, message)
    for idx, existing in enumerate(steps):
        if existing.get("stage") == stage and existing.get("status") == "running":
            steps[idx] = entry
            break
    else:
        steps.append(entry)
    if emitter is not None:
        try:
            await emitter(entry)
        except Exception:
            pass


def _record_job(
    source_type: str,
    format_id: str,
    label: str,
    result: dict[str, Any],
    status: str = "completed",
    note: str = "",
    pipeline_steps: list[dict[str, Any]] | None = None,
) -> dict[str, Any]:
    steps = pipeline_steps or [
        _step("ingest", status, note or f"Processed {label} as {format_id.upper()}."),
        _step(
            "db_persist",
            "ok",
            f"Saved {result.get('talks_created', 0)} talk(s), "
            f"{result.get('segments_created', 0)} segment(s), "
            f"{result.get('quotes_created', 0)} quote(s).",
        ),
    ]
    job = {
        "id": f"ing_{uuid.uuid4().hex[:10]}",
        "source_type": source_type,
        "format": format_id,
        "label": label,
        "status": status,
        "note": note,
        "pipeline_steps": steps,
        "created_at": datetime.now(UTC).isoformat(),
        **result,
    }
    _INGESTION_JOBS.insert(0, job)
    del _INGESTION_JOBS[50:]
    _save_persisted_jobs(_INGESTION_JOBS)
    return job


def list_ingestion_jobs() -> list[dict[str, Any]]:
    return list(_INGESTION_JOBS)


async def ingest_text_content(
    db: AsyncSession,
    content: str,
    fmt: str,
    opts: IngestOptions,
    source_label: str = "Direct Input",
    on_step: StepEmitter = None,
) -> dict[str, Any]:
    fmt_norm = fmt.strip().lower()
    steps: list[dict[str, Any]] = []
    await _emit(
        on_step,
        steps,
        "validate",
        "ok",
        f"Validated {fmt_norm.upper()} input ({len(content):,} chars, ~{len(content.split()):,} words).",
    )
    await _emit(on_step, steps, "segmentation", "running", "Parsing & segmenting content...")

    if fmt_norm in {"json", "jsonl"}:
        if fmt_norm == "jsonl":
            parsed = [json.loads(line) for line in content.splitlines() if line.strip()]
        else:
            parsed = json.loads(content)
        result = await _persist_structured_json(db, parsed, opts, source_label)
    elif fmt_norm in {"csv", "tsv"}:
        delimiter = "\t" if fmt_norm == "tsv" else ","
        reader = csv.DictReader(io.StringIO(content), delimiter=delimiter)
        rows = [dict(row) for row in reader]
        result = await _persist_structured_json(db, rows, opts, source_label)
    elif fmt_norm in {"srt", "vtt"}:
        segs = _parse_srt_or_vtt(content)
        result = await _persist_prose_or_segments(db, segs, opts, source_label)
    elif fmt_norm in {"html", "htm"}:
        plain = _strip_html(content)
        segs = _chunk_text_to_segments(plain)
        result = await _persist_prose_or_segments(db, segs, opts, source_label)
    else:
        segs = _chunk_text_to_segments(content)
        result = await _persist_prose_or_segments(db, segs, opts, source_label)

    await _emit(
        on_step,
        steps,
        "segmentation",
        "ok",
        f"Created {result.get('talks_created', 0)} talk(s) with {result.get('segments_created', 0)} segment(s).",
    )
    await _emit(
        on_step,
        steps,
        "quote_extraction",
        "ok",
        f"Extracted {result.get('quotes_created', 0)} clean quote(s).",
    )
    await _emit(
        on_step,
        steps,
        "tts_readiness",
        "pending",
        "Ready for Kokoro-82M HD voice synthesis.",
    )
    return _record_job(
        "text",
        fmt_norm or "txt",
        opts.talk_title or source_label,
        result,
        pipeline_steps=steps,
    )


def _fmt_mmss(sec: float) -> str:
    total = max(0, int(sec))
    m, s = divmod(total, 60)
    return f"{m}:{s:02d}"


async def _transcribe_via_sidecar(
    filename: str,
    raw_bytes: bytes,
    language: str,
    settings: SattvaSettings,
    on_progress: StepEmitter = None,
    steps: list[dict[str, Any]] | None = None,
) -> dict[str, Any] | None:
    """Call faster-whisper STT streaming endpoint on services/tts (:8002) with live progress."""
    base_url = (settings.tts_service_url or "").strip().rstrip("/")
    if not base_url:
        return None

    timeout = max(300.0, settings.tts_timeout_sec * 3)
    stream_url = f"{base_url}/api/v1/stt/transcribe/stream"
    if on_progress is not None and steps is not None:
        try:
            async with httpx.AsyncClient(timeout=timeout) as client:
                async with client.stream(
                    "POST",
                    stream_url,
                    files={"file": (filename, raw_bytes)},
                    data={"language": language or "auto", "model_size": "base"},
                ) as resp:
                    if resp.status_code == 200:
                        final_data: dict[str, Any] | None = None
                        async for line in resp.aiter_lines():
                            if not line.strip():
                                continue
                            ev = json.loads(line)
                            ev_type = ev.get("type")
                            if ev_type == "start":
                                dur = float(ev.get("duration_sec") or 0)
                                lang = ev.get("language") or language or "auto"
                                await _emit(
                                    on_progress,
                                    steps,
                                    "transcription",
                                    "running",
                                    f"Whisper ({ev.get('model', 'base')}) detected [{lang}] · {_fmt_mmss(dur)} audio — transcribing speech...",
                                )
                            elif ev_type == "progress":
                                pct = ev.get("progress_pct", 0)
                                at_s = float(ev.get("at_sec") or 0)
                                dur_s = float(ev.get("duration_sec") or 0)
                                cnt = ev.get("count", 0)
                                latest = str(ev.get("latest_text") or "").strip()
                                snippet = f' — "{latest[:64]}"' if latest else ""
                                await _emit(
                                    on_progress,
                                    steps,
                                    "transcription",
                                    "running",
                                    f"Transcribing {pct}% ({_fmt_mmss(at_s)} / {_fmt_mmss(dur_s)}) · {cnt} lines captured{snippet}",
                                )
                            elif ev_type == "done":
                                final_data = ev
                            elif ev_type == "error":
                                return None
                        if final_data and final_data.get("segments"):
                            return final_data
        except Exception:
            # Fall through to non-streaming endpoint
            pass

    url = f"{base_url}/api/v1/stt/transcribe"
    try:
        async with httpx.AsyncClient(timeout=timeout) as client:
            resp = await client.post(
                url,
                files={"file": (filename, raw_bytes)},
                data={"language": language or "auto", "model_size": "base"},
            )
        if resp.status_code == 200:
            data = resp.json()
            if isinstance(data, dict) and data.get("segments"):
                return data
    except Exception:
        return None
    return None


async def transcribe_talk_from_storage(
    db: AsyncSession,
    talk_id: str,
    settings: SattvaSettings,
) -> dict[str, Any]:
    """Fetch an existing talk's audio from S3/local storage, run Whisper STT, and persist segments/quotes."""
    from app.infrastructure.storage.media_store import fetch_s3_object_bytes, resolve_s3_object_key

    talk = await db.get(Talk, talk_id)
    if not talk:
        raise ValueError(f"Talk {talk_id} not found.")
    if not talk.audio_url:
        raise ValueError(f"Talk {talk_id} has no audio_url.")

    s3_key = resolve_s3_object_key(talk.audio_url, settings)
    if s3_key:
        status_code, _, raw_bytes = await fetch_s3_object_bytes(s3_key, settings)
        if status_code != 200 or not raw_bytes:
            raise RuntimeError(f"Failed fetching audio from S3 (HTTP {status_code}).")
        filename = Path(s3_key).name
    else:
        local_path = Path(__file__).resolve().parents[2] / talk.audio_url.lstrip("/")
        if not local_path.exists():
            raise RuntimeError(f"Audio file not found locally: {talk.audio_url}")
        raw_bytes = local_path.read_bytes()
        filename = local_path.name

    stt_res = await _transcribe_via_sidecar(filename, raw_bytes, talk.language or "auto", settings)
    if not stt_res:
        raise RuntimeError("Whisper STT sidecar (:8002) unavailable or returned no speech segments.")

    segs = stt_res["segments"]
    # Replace existing segments cleanly
    from sqlalchemy import delete

    await db.execute(delete(Segment).where(Segment.talk_id == talk.id))
    for idx, s in enumerate(segs):
        db.add(
            Segment(
                talk_id=talk.id,
                idx=idx,
                start_ms=int(s.get("start_ms", 0)),
                end_ms=s.get("end_ms"),
                text=str(s.get("text", "")).strip(),
                lang=str(stt_res.get("language") or talk.language or "en"),
            )
        )

    talk.transcript_status = "verified"
    if stt_res.get("language"):
        talk.language = str(stt_res["language"])
    if stt_res.get("duration_sec") and float(stt_res["duration_sec"]) > 1:
        talk.duration_sec = int(round(float(stt_res["duration_sec"])))

    quotes_added = 0
    candidate_quotes = _extract_candidate_quotes(segs, max_quotes=8)
    if candidate_quotes:
        max_num = await db.scalar(select(func.max(Quote.quote_number))) or 350
        for q_text in candidate_quotes:
            max_num = int(max_num) + 1
            db.add(
                Quote(
                    quote_number=max_num,
                    text=q_text,
                    language=talk.language,
                    work_id=talk.work_id,
                    themes=talk.themes or ["awareness"],
                    verified=True,
                )
            )
            quotes_added += 1

    await db.commit()
    return {
        "talk_id": talk.id,
        "language": talk.language,
        "duration_sec": talk.duration_sec,
        "segments_created": len(segs),
        "quotes_created": quotes_added,
        "model": stt_res.get("model", "base"),
    }


def _safe_storage_filename(filename: str) -> str:
    """Return an S3-safe filename without spaces or unsafe path characters."""
    p = Path(filename)
    stem = re.sub(r"[^a-zA-Z0-9._-]+", "_", p.stem).strip("._-") or "file"
    ext = re.sub(r"[^a-zA-Z0-9.]+", "", p.suffix.lower())
    return f"{uuid.uuid4().hex[:8]}_{stem[:80]}{ext}"


async def _archive_document_to_storage(
    filename: str,
    raw_bytes: bytes,
    settings: SattvaSettings | None,
    storage_target: str,
) -> dict[str, Any] | None:
    """Archive uploaded document files to configured S3/MinIO storage (or explicit target)."""
    cfg = settings or get_settings()
    target = (storage_target or cfg.storage_default_target or "auto").lower()
    has_s3 = bool(cfg.hostasia_s3_access_key and cfg.hostasia_s3_secret_key)
    has_minio = bool(cfg.minio_endpoint.strip())

    # Archive documents whenever S3/MinIO is configured or explicitly requested
    if target == "local" or (target == "auto" and not has_s3 and not has_minio):
        return None

    safe_name = f"documents/{_safe_storage_filename(filename)}"
    guessed_type, _ = mimetypes.guess_type(filename)
    content_type = guessed_type or "application/octet-stream"
    try:
        return await store_media_object(
            safe_name,
            raw_bytes,
            content_type,
            cfg,
            storage_target=target,
        )
    except Exception:
        if target in {"hostasia", "minio"}:
            raise
        return None


async def ingest_uploaded_file(
    db: AsyncSession,
    filename: str,
    raw_bytes: bytes,
    opts: IngestOptions,
    settings: SattvaSettings | None = None,
    storage_target: str = "auto",
    on_step: StepEmitter = None,
) -> dict[str, Any]:
    ext = Path(filename).suffix.lower()
    stem = Path(filename).stem.replace("_", " ").replace("-", " ").strip()
    if not opts.talk_title:
        opts.talk_title = stem or "Uploaded Discourse"

    if ext in AUDIO_EXTENSIONS or ext in VIDEO_EXTENSIONS:
        steps: list[dict[str, Any]] = []
        await _emit(
            on_step,
            steps,
            "validate",
            "ok",
            f"Validated {filename} ({max(1, len(raw_bytes) // 1024):,} KB, {ext}).",
        )
        safe_name = _safe_storage_filename(filename)
        cfg = settings or get_settings()
        content_type = mimetypes.guess_type(filename)[0] or (
            "audio/mpeg" if ext in AUDIO_EXTENSIONS else "video/mp4"
        )
        await _emit(
            on_step,
            steps,
            "storage_upload",
            "running",
            f"Uploading {max(1, len(raw_bytes) // 1024):,} KB media to storage ({storage_target})...",
        )
        stored = await store_media_object(
            safe_name,
            raw_bytes,
            content_type,
            cfg,
            storage_target=storage_target,
        )
        media_url = stored["url"]
        await _emit(
            on_step,
            steps,
            "storage_upload",
            "ok",
            f"Uploaded media to {stored['backend']}: {media_url}",
        )
        if ext in AUDIO_EXTENSIONS:
            opts.audio_url = media_url
            fmt_id = "audio"
        else:
            opts.video_url = media_url
            fmt_id = "video"

        est_duration_ms = _estimate_media_duration_ms(filename, raw_bytes)
        transcript_text = (opts.transcript or "").strip()
        if transcript_text:
            await _emit(on_step, steps, "segmentation", "running", "Segmenting attached transcript...")
            segs = _chunk_text_to_segments(transcript_text)
            await _emit(
                on_step,
                steps,
                "segmentation",
                "ok",
                f"Segmented attached transcript into {len(segs)} timed segment(s).",
            )
            result = await _persist_prose_or_segments(db, segs, opts, filename)
            await _emit(
                on_step,
                steps,
                "quote_extraction",
                "ok",
                f"Extracted {result['quotes_created']} quote(s) from attached transcript.",
            )
            note = f"Stored ({stored['backend']}): {media_url} · transcript indexed"
        else:
            await _emit(
                on_step,
                steps,
                "transcription",
                "running",
                "Loading Faster-Whisper STT (base, cpu/int8) to extract speech & timestamps...",
            )
            stt_res = await _transcribe_via_sidecar(
                filename,
                raw_bytes,
                opts.language or "auto",
                cfg,
                on_progress=on_step,
                steps=steps,
            )
            if stt_res and stt_res.get("segments"):
                stt_segs = stt_res["segments"]
                if stt_res.get("language"):
                    opts.language = str(stt_res["language"])
                await _emit(
                    on_step,
                    steps,
                    "transcription",
                    "ok",
                    f"Whisper ({stt_res.get('model', 'base')}) transcribed {len(stt_segs)} segment(s) "
                    f"[lang={opts.language}, {stt_res.get('duration_sec', 0)}s].",
                )
                await _emit(on_step, steps, "db_persist", "running", "Saving talk, segments & quotes to DB...")
                result = await _persist_prose_or_segments(db, stt_segs, opts, filename)
                talk_obj = await db.get(Talk, result["talk_id"])
                if talk_obj and stt_res.get("duration_sec"):
                    talk_obj.duration_sec = max(1, int(round(float(stt_res["duration_sec"]))))
                    talk_obj.transcript_status = "verified"
                    await db.commit()
                await _emit(
                    on_step,
                    steps,
                    "quote_extraction",
                    "ok",
                    f"Extracted {result['quotes_created']} quote(s) from Whisper transcript.",
                )
                note = (
                    f"Stored ({stored['backend']}): {media_url} · "
                    f"Whisper STT verified ({len(stt_segs)} segments)"
                )
            else:
                saved_extract_flag = opts.extract_quotes
                opts.extract_quotes = False
                result = await _persist_prose_or_segments(db, [], opts, filename)
                opts.extract_quotes = saved_extract_flag
                talk_obj = await db.get(Talk, result["talk_id"])
                if talk_obj:
                    talk_obj.duration_sec = max(10, int(est_duration_ms / 1000))
                    talk_obj.transcript_status = "pending"
                    await db.commit()
                await _emit(
                    on_step,
                    steps,
                    "transcription",
                    "pending",
                    "Whisper STT sidecar unavailable; skipped fake placeholders. "
                    "Media is immediately playable via SigV4 proxy (/api/v1/media).",
                )
                note = f"Stored ({stored['backend']}): {media_url} · playable (transcript pending)"

        await _emit(
            on_step,
            steps,
            "db_persist",
            "ok",
            f"Persisted talk={result['talk_id']} ({result['segments_created']} segments, {result['quotes_created']} quotes).",
        )
        return _record_job("file", fmt_id, filename, result, note=note, pipeline_steps=steps)

    doc_steps: list[dict[str, Any]] = []
    await _emit(
        on_step,
        doc_steps,
        "validate",
        "ok",
        f"Validated document {filename} ({max(1, len(raw_bytes) // 1024):,} KB, {ext or '.txt'}).",
    )
    await _emit(
        on_step,
        doc_steps,
        "storage_upload",
        "running",
        f"Archiving source document to storage ({storage_target})...",
    )
    archived = await _archive_document_to_storage(filename, raw_bytes, settings, storage_target)
    archive_note = ""
    if archived:
        archive_note = f"Archived ({archived['backend']}): {archived['url']}"
        await _emit(on_step, doc_steps, "storage_upload", "ok", archive_note)
    else:
        await _emit(
            on_step,
            doc_steps,
            "storage_upload",
            "skipped",
            "Stored text in DB only (local mode or S3 not configured).",
        )

    await _emit(on_step, doc_steps, "segmentation", "running", "Extracting text & splitting into ~180-word segments...")
    if ext == ".docx":
        text = _extract_docx_text(raw_bytes)
        job = await ingest_text_content(db, text, "txt", opts, source_label=filename)
    elif ext == ".epub":
        text = _extract_epub_text(raw_bytes)
        job = await ingest_text_content(db, text, "txt", opts, source_label=filename)
    elif ext == ".pdf":
        text = _extract_pdf_text(raw_bytes)
        if not text:
            text = (
                f"PDF document '{filename}' ({len(raw_bytes) // 1024} KB) registered in archive. "
                "Install pypdf on the API host for full automatic page text extraction."
            )
        job = await ingest_text_content(db, text, "txt", opts, source_label=filename)
    else:
        decoded = raw_bytes.decode("utf-8", errors="replace")
        fmt_map = {
            ".json": "json",
            ".jsonl": "jsonl",
            ".csv": "csv",
            ".tsv": "tsv",
            ".srt": "srt",
            ".vtt": "vtt",
            ".html": "html",
            ".htm": "html",
            ".md": "md",
            ".markdown": "md",
        }
        fmt_id = fmt_map.get(ext, "txt")
        job = await ingest_text_content(db, decoded, fmt_id, opts, source_label=filename)

    await _emit(
        on_step,
        doc_steps,
        "segmentation",
        "ok",
        f"Split content into {job.get('segments_created', 0)} timed segment(s) (~180 words each).",
    )
    await _emit(
        on_step,
        doc_steps,
        "quote_extraction",
        "ok",
        f"Extracted {job.get('quotes_created', 0)} clean quote(s) (citations/URLs stripped).",
    )
    await _emit(
        on_step,
        doc_steps,
        "tts_readiness",
        "pending",
        "Ready for Kokoro-82M HD audio synthesis on first play or via 'Generate & Play Kokoro HD'.",
    )
    job["pipeline_steps"] = doc_steps
    if archive_note:
        job["note"] = archive_note
    _save_persisted_jobs(_INGESTION_JOBS)
    return job


async def ingest_remote_url(
    db: AsyncSession,
    url: str,
    media_type: str,
    opts: IngestOptions,
    transcript_override: str = "",
    on_step: StepEmitter = None,
) -> dict[str, Any]:
    clean_url = url.strip()
    mtype = media_type.strip().lower()
    steps: list[dict[str, Any]] = []
    await _emit(on_step, steps, "validate", "ok", f"Validated remote {mtype.upper()} URL: {clean_url}")

    if mtype in {"youtube", "video"} or "youtube.com" in clean_url or "youtu.be" in clean_url:
        opts.video_url = clean_url
        if "youtu" in clean_url and (not opts.talk_title.strip() or not opts.summary):
            await _emit(on_step, steps, "metadata", "running", "Fetching YouTube oEmbed title & author...")
            try:
                async with httpx.AsyncClient(timeout=6.0) as client:
                    oembed = await client.get(
                        "https://www.youtube.com/oembed",
                        params={"url": clean_url, "format": "json"},
                    )
                    if oembed.status_code == 200:
                        meta = oembed.json()
                        if not opts.talk_title.strip() and meta.get("title"):
                            opts.talk_title = str(meta["title"])
                        if not opts.summary and meta.get("author_name"):
                            opts.summary = f"YouTube discourse by {meta['author_name']} ({clean_url})."
                await _emit(on_step, steps, "metadata", "ok", f"Resolved title: {opts.talk_title or clean_url}")
            except Exception:
                await _emit(on_step, steps, "metadata", "skipped", "YouTube oEmbed unavailable; using provided title.")
        if transcript_override.strip():
            segs = _chunk_text_to_segments(transcript_override)
        else:
            segs = [
                {
                    "start_ms": 0,
                    "end_ms": 120_000,
                    "text": opts.summary
                    or f"Embedded YouTube/Video discourse: {opts.talk_title or clean_url}.",
                }
            ]
        result = await _persist_prose_or_segments(db, segs, opts, clean_url)
        await _emit(on_step, steps, "db_persist", "ok", f"Saved talk={result['talk_id']} ({len(segs)} segment(s)).")
        return _record_job("url", "youtube" if "youtu" in clean_url else "video", opts.talk_title or clean_url, result, pipeline_steps=steps)

    if mtype == "audio" or clean_url.lower().endswith(tuple(AUDIO_EXTENSIONS)):
        opts.audio_url = clean_url
        segs = (
            _chunk_text_to_segments(transcript_override)
            if transcript_override.strip()
            else [
                {
                    "start_ms": 0,
                    "end_ms": 120_000,
                    "text": opts.summary or f"Audio stream linked from {clean_url}.",
                }
            ]
        )
        result = await _persist_prose_or_segments(db, segs, opts, clean_url)
        await _emit(on_step, steps, "db_persist", "ok", f"Saved audio stream talk={result['talk_id']}.")
        return _record_job("url", "audio", opts.talk_title or clean_url, result, pipeline_steps=steps)

    await _emit(on_step, steps, "fetch", "running", f"Fetching remote content from {clean_url}...")
    async with httpx.AsyncClient(timeout=15.0, follow_redirects=True) as client:
        resp = await client.get(clean_url)
        resp.raise_for_status()
        content_type = resp.headers.get("content-type", "").lower()
        body = resp.text
    await _emit(on_step, steps, "fetch", "ok", f"Downloaded {len(body):,} chars ({content_type or 'text'}).")

    if "json" in content_type or clean_url.lower().endswith(".json"):
        return await ingest_text_content(db, body, "json", opts, source_label=clean_url, on_step=on_step)
    if clean_url.lower().endswith((".srt", ".vtt")):
        return await ingest_text_content(db, body, "srt", opts, source_label=clean_url, on_step=on_step)
    if "html" in content_type or "<html" in body[:500].lower():
        return await ingest_text_content(db, body, "html", opts, source_label=clean_url, on_step=on_step)
    return await ingest_text_content(db, body, "txt", opts, source_label=clean_url, on_step=on_step)
