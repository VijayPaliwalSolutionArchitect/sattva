"""Thread-safe Kokoro-82M neural TTS engine wrapper.

Features:
- Lazy per-language `KPipeline` loading cached behind a threading lock
- Text sanitization (strips markdown links/URLs/citations before synthesis)
- Clean 16-bit PCM WAV output via `soundfile`
- Graceful readiness & error reporting
"""

from __future__ import annotations

import io
import logging
import re
import threading
import time
from typing import Any

import numpy as np
import soundfile as sf

logger = logging.getLogger("sattva.tts.engine")

LANG_MAP: dict[str, str] = {
    "en": "a",
    "en-us": "a",
    "en-gb": "b",
    "hi": "h",
    "es": "e",
    "fr": "f",
    "ja": "j",
    "pt": "p",
}

DEFAULT_VOICE_BY_LANG: dict[str, str] = {
    "a": "af_heart",
    "b": "bf_emma",
    "h": "hf_alpha",
    "e": "ef_dora",
    "f": "ff_siwis",
    "j": "jf_alpha",
    "p": "pf_dora",
}


def resolve_lang_code(lang: str) -> str:
    norm = (lang or "en").strip().lower()
    if len(norm) == 1 and norm in {"a", "b", "h", "e", "f", "i", "j", "p", "z"}:
        return norm
    if norm in LANG_MAP:
        return LANG_MAP[norm]
    prefix = norm.split("-")[0]
    return LANG_MAP.get(prefix, "a")


def sanitize_text_for_tts(raw_text: str) -> str:
    """Remove markdown URLs, bracketed numeric citations, and formatting artifacts."""
    cleaned = re.sub(r"\[\d+\]\s*\(https?://[^)]+\)", "", raw_text)
    cleaned = re.sub(r"\(https?://[^)]+\)", "", cleaned)
    cleaned = re.sub(r"https?://\S+", "", cleaned)
    cleaned = re.sub(r"\[\d+\]", "", cleaned)
    cleaned = re.sub(r"\*\*(.*?)\*\*", r"\1", cleaned)
    cleaned = re.sub(r"[`*_#]+", " ", cleaned)
    cleaned = re.sub(r"\s{2,}", " ", cleaned)
    return cleaned.strip()


class KokoroEngine:
    """Singleton thread-safe Kokoro-82M synthesis engine."""

    def __init__(self, sample_rate: int = 24000) -> None:
        self._sample_rate = sample_rate
        self._lock = threading.Lock()
        self._pipelines: dict[str, Any] = {}
        self._last_error: str | None = None

    @property
    def loaded_languages(self) -> list[str]:
        return sorted(self._pipelines.keys())

    @property
    def last_error(self) -> str | None:
        return self._last_error

    def _get_pipeline(self, lang_code: str) -> Any:
        pipeline = self._pipelines.get(lang_code)
        if pipeline is not None:
            return pipeline
        from kokoro import KPipeline  # type: ignore[import-not-found]

        logger.info("Loading Kokoro KPipeline for lang_code=%s", lang_code)
        t0 = time.perf_counter()
        pipeline = KPipeline(lang_code=lang_code, repo_id="hexgrad/Kokoro-82M")
        self._pipelines[lang_code] = pipeline
        logger.info("Loaded Kokoro KPipeline(%s) in %.2fs", lang_code, time.perf_counter() - t0)
        return pipeline

    def preload(self, lang_code: str = "a") -> None:
        with self._lock:
            try:
                self._get_pipeline(lang_code)
                self._last_error = None
            except Exception as exc:
                self._last_error = str(exc)
                logger.exception("Kokoro preload failed for lang_code=%s", lang_code)
                raise

    def synthesize_wav(
        self,
        text: str,
        lang: str = "en",
        voice: str | None = None,
        speed: float = 0.95,
    ) -> tuple[bytes, float, str, str]:
        """Synthesize text into 16-bit PCM WAV bytes.

        Returns: (wav_bytes, duration_sec, resolved_lang_code, resolved_voice)
        """
        cleaned = sanitize_text_for_tts(text)
        if not cleaned:
            raise ValueError("Text is empty after sanitization.")

        lang_code = resolve_lang_code(lang)
        resolved_voice = (voice or "").strip() or DEFAULT_VOICE_BY_LANG.get(lang_code, "af_heart")
        clamped_speed = max(0.5, min(2.0, float(speed)))

        t0 = time.perf_counter()
        with self._lock:
            try:
                pipeline = self._get_pipeline(lang_code)
                audio_parts: list[np.ndarray] = []
                for _, _, audio in pipeline(cleaned, voice=resolved_voice, speed=clamped_speed):
                    if audio is None:
                        continue
                    arr = np.asarray(audio, dtype=np.float32).reshape(-1)
                    if arr.size > 0:
                        audio_parts.append(arr)
                self._last_error = None
            except Exception as exc:
                self._last_error = str(exc)
                raise

        if not audio_parts:
            raise RuntimeError("Kokoro produced no audio samples.")

        combined = np.concatenate(audio_parts, axis=0)
        combined = np.clip(combined, -1.0, 1.0)
        buf = io.BytesIO()
        sf.write(buf, combined, self._sample_rate, format="WAV", subtype="PCM_16")
        duration_sec = round(float(combined.size) / float(self._sample_rate), 2)
        logger.info(
            "Synthesized %.2fs WAV (%d bytes) in %.2fs [lang=%s voice=%s]",
            duration_sec,
            buf.tell(),
            time.perf_counter() - t0,
            lang_code,
            resolved_voice,
        )
        return buf.getvalue(), duration_sec, lang_code, resolved_voice
