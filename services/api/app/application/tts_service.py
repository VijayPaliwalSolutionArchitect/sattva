"""Enterprise local neural TTS orchestration service (Kokoro-82M sidecar).

Features:
- Disk cache with RIFF/WAV header validation
- Single-flight per-talk asyncio locking (prevents duplicate synthesis bursts)
- Calls dedicated Python 3.12 Kokoro TTS sidecar (`SATTVA_TTS_SERVICE_URL`)
- Atomic cache writes (`.tmp` -> `.wav`)
- Optional automatic upload to HostAsia S3/MinIO + `Talk.audio_url` persistence
- In-process Kokoro fallback when running inside a Kokoro-enabled venv
"""

from __future__ import annotations

import asyncio
import io
import logging
import re
import wave
from pathlib import Path

import httpx
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import SattvaSettings, get_settings
from app.core.exceptions import NotFoundError
from app.infrastructure.db.models import Segment, Talk
from app.infrastructure.storage.media_store import store_media_object

logger = logging.getLogger("sattva.api.tts")

TTS_CACHE_DIR = Path(__file__).resolve().parents[2] / "uploads" / "tts"
TTS_CACHE_DIR.mkdir(parents=True, exist_ok=True)

_SYNTH_LOCKS: dict[str, asyncio.Lock] = {}
_LOCKS_GUARD = asyncio.Lock()


async def _get_talk_lock(talk_id: str) -> asyncio.Lock:
    async with _LOCKS_GUARD:
        lock = _SYNTH_LOCKS.get(talk_id)
        if lock is None:
            lock = asyncio.Lock()
            _SYNTH_LOCKS[talk_id] = lock
        return lock


def _is_valid_wav(path: Path) -> bool:
    if not path.exists() or path.stat().st_size < 1024:
        return False
    try:
        header = path.read_bytes()[:12]
        return header[:4] == b"RIFF" and header[8:12] == b"WAVE"
    except Exception:
        return False


def _clean_text_for_tts(raw_text: str) -> str:
    cleaned = re.sub(r"\[\d+\]\s*\(https?://[^)]+\)", "", raw_text)
    cleaned = re.sub(r"\(https?://[^)]+\)", "", cleaned)
    cleaned = re.sub(r"https?://\S+", "", cleaned)
    cleaned = re.sub(r"\[\d+\]", "", cleaned)
    cleaned = re.sub(r"\*\*(.*?)\*\*", r"\1", cleaned)
    cleaned = re.sub(r"\s{2,}", " ", cleaned)
    return cleaned.strip()


def _float32_to_wav_bytes(samples: list[float] | object, sample_rate: int = 24000) -> bytes:
    """Convert mono float32 audio samples (-1..1) into standard 16-bit PCM WAV bytes."""
    import array

    pcm = array.array("h")
    for s in samples:  # type: ignore[attr-defined]
        val = max(-1.0, min(1.0, float(s)))
        pcm.append(int(val * 32767))

    buf = io.BytesIO()
    with wave.open(buf, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sample_rate)
        wf.writeframes(pcm.tobytes())
    return buf.getvalue()


def _synthesize_in_process_kokoro(text: str, lang: str = "en") -> bytes | None:
    """Fallback: try synthesizing directly with local `kokoro` if installed in API env."""
    lang_code = "a" if lang.startswith("en") else ("h" if lang.startswith("hi") else "a")
    try:
        from kokoro import KPipeline  # type: ignore[import-not-found]

        pipeline = KPipeline(lang_code=lang_code)
        chunks = []
        for _, _, audio in pipeline(text, voice="af_heart", speed=0.95):
            chunks.extend(audio.tolist() if hasattr(audio, "tolist") else list(audio))
        if chunks:
            return _float32_to_wav_bytes(chunks, 24000)
    except Exception:
        pass
    return None


async def _synthesize_via_sidecar(
    text: str,
    lang: str,
    settings: SattvaSettings,
) -> tuple[bytes | None, float | None]:
    base_url = (settings.tts_service_url or "").strip().rstrip("/")
    if not base_url:
        return None, None

    url = f"{base_url}/api/v1/tts/synthesize"
    payload = {"text": text, "lang": lang or "en", "speed": 0.95}
    try:
        async with httpx.AsyncClient(timeout=settings.tts_timeout_sec) as client:
            resp = await client.post(url, json=payload)
        if resp.status_code != 200 or not resp.content.startswith(b"RIFF"):
            logger.warning(
                "TTS sidecar returned status=%s bytes=%d url=%s",
                resp.status_code,
                len(resp.content),
                url,
            )
            return None, None
        dur_header = resp.headers.get("X-TTS-Duration-Sec")
        duration_sec = float(dur_header) if dur_header else None
        return resp.content, duration_sec
    except Exception as exc:
        logger.warning("TTS sidecar unavailable at %s: %s", url, exc)
        return None, None


async def _maybe_upload_tts_to_s3(
    db: AsyncSession,
    talk: Talk,
    wav_bytes: bytes,
    duration_sec: float | None,
    settings: SattvaSettings,
) -> None:
    if not settings.tts_upload_to_s3:
        return
    has_s3 = bool(settings.hostasia_s3_access_key and settings.hostasia_s3_secret_key)
    has_minio = bool(settings.minio_endpoint.strip())
    if not (has_s3 or has_minio):
        return
    try:
        stored = await store_media_object(
            f"tts/{talk.id}.wav",
            wav_bytes,
            "audio/wav",
            settings,
            storage_target="auto",
        )
        talk.audio_url = stored["url"]
        if duration_sec and duration_sec > 1:
            talk.duration_sec = max(1, int(round(duration_sec)))
        await db.commit()
        logger.info("Uploaded TTS audio for talk=%s to %s (%s)", talk.id, stored["backend"], stored["url"])
    except Exception as exc:
        logger.warning("Failed uploading TTS audio for talk=%s to object storage: %s", talk.id, exc)


async def get_or_generate_talk_tts(
    db: AsyncSession,
    talk_id: str,
    segment_idx: int | None = None,
) -> Path | None:
    """Return cached Kokoro WAV path for a talk (or a specific segment for fast startup)."""
    talk = await db.get(Talk, talk_id)
    if not talk:
        raise NotFoundError("Talk", talk_id)

    # Always prefer full-talk cached WAV if already generated
    full_cached = TTS_CACHE_DIR / f"{talk_id}.wav"
    if _is_valid_wav(full_cached):
        return full_cached

    if segment_idx is not None:
        cached = TTS_CACHE_DIR / f"{talk_id}_seg{segment_idx}.wav"
        lock_key = f"{talk_id}_seg{segment_idx}"
    else:
        cached = full_cached
        lock_key = talk_id

    if _is_valid_wav(cached):
        return cached

    lock = await _get_talk_lock(lock_key)
    async with lock:
        if _is_valid_wav(cached):
            return cached

        segs = (
            await db.scalars(
                select(Segment).where(Segment.talk_id == talk_id).order_by(Segment.idx)
            )
        ).all()
        if segment_idx is not None:
            target_segs = [s for s in segs if s.idx == segment_idx]
            if not target_segs and 0 <= segment_idx < len(segs):
                target_segs = [segs[segment_idx]]
            if not target_segs:
                return None
            raw_text = target_segs[0].text.strip()
        else:
            raw_text = " ".join(s.text for s in segs).strip() or talk.summary or talk.title

        cleaned_text = _clean_text_for_tts(raw_text)[:8000]
        if not cleaned_text:
            return None

        settings = get_settings()
        wav_bytes, duration_sec = await _synthesize_via_sidecar(
            cleaned_text,
            talk.language or "en",
            settings,
        )
        if not wav_bytes:
            wav_bytes = await asyncio.to_thread(
                _synthesize_in_process_kokoro,
                cleaned_text[:4000],
                talk.language or "en",
            )

        if not wav_bytes:
            return None

        tmp_path = cached.with_suffix(".wav.tmp")
        tmp_path.write_bytes(wav_bytes)
        tmp_path.replace(cached)

        if segment_idx is None:
            await _maybe_upload_tts_to_s3(db, talk, wav_bytes, duration_sec, settings)
        return cached
