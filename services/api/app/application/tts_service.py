"""Local neural TTS synthesis service (Kokoro TTS) with disk caching."""

from __future__ import annotations

import io
import wave
from pathlib import Path

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import NotFoundError
from app.infrastructure.db.models import Segment, Talk

TTS_CACHE_DIR = Path(__file__).resolve().parents[2] / "uploads" / "tts"
TTS_CACHE_DIR.mkdir(parents=True, exist_ok=True)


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


def _synthesize_with_kokoro(text: str, lang: str = "en") -> bytes | None:
    """Try synthesizing speech locally with Kokoro (`kokoro` or `kokoro_onnx`)."""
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


async def get_or_generate_talk_tts(db: AsyncSession, talk_id: str) -> Path | None:
    """Return cached Kokoro WAV path for a talk, generating it on demand if Kokoro is installed."""
    talk = await db.get(Talk, talk_id)
    if not talk:
        raise NotFoundError("Talk", talk_id)

    cached = TTS_CACHE_DIR / f"{talk_id}.wav"
    if cached.exists() and cached.stat().st_size > 1000:
        return cached

    segs = (
        await db.scalars(
            select(Segment).where(Segment.talk_id == talk_id).order_by(Segment.idx)
        )
    ).all()
    full_text = " ".join(s.text for s in segs).strip() or talk.summary or talk.title
    wav_bytes = _synthesize_with_kokoro(full_text[:4000], talk.language or "en")
    if not wav_bytes:
        return None

    cached.write_bytes(wav_bytes)
    return cached
