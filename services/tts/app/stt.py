"""Thread-safe local Speech-to-Text engine powered by faster-whisper."""

from __future__ import annotations

from collections.abc import Iterator
import logging
import os
import tempfile
import threading
import time
from typing import Any

logger = logging.getLogger("sattva.tts.stt")


class WhisperSttEngine:
    """Lazy-loaded singleton faster-whisper transcription engine."""

    def __init__(self, default_model: str = "base") -> None:
        self._default_model = default_model
        self._lock = threading.Lock()
        self._models: dict[str, Any] = {}
        self._last_error: str | None = None

    @property
    def loaded_models(self) -> list[str]:
        return sorted(self._models.keys())

    @property
    def last_error(self) -> str | None:
        return self._last_error

    def _get_model(self, model_size: str) -> Any:
        model = self._models.get(model_size)
        if model is not None:
            return model
        from faster_whisper import WhisperModel  # type: ignore[import-not-found]

        logger.info("Loading faster-whisper model=%s (cpu, int8)", model_size)
        t0 = time.perf_counter()
        model = WhisperModel(model_size, device="cpu", compute_type="int8")
        self._models[model_size] = model
        logger.info("Loaded faster-whisper(%s) in %.2fs", model_size, time.perf_counter() - t0)
        return model

    def transcribe_bytes(
        self,
        raw_bytes: bytes,
        suffix: str = ".mp3",
        language: str | None = None,
        model_size: str | None = None,
    ) -> dict[str, Any]:
        """Transcribe audio bytes into timestamped segments."""
        chosen_model = (model_size or self._default_model or "base").strip().lower()
        lang_arg = (language or "").strip().lower() or None
        if lang_arg == "auto":
            lang_arg = None

        fd, tmp_path = tempfile.mkstemp(suffix=suffix or ".mp3")
        try:
            with os.fdopen(fd, "wb") as fh:
                fh.write(raw_bytes)

            t0 = time.perf_counter()
            with self._lock:
                try:
                    model = self._get_model(chosen_model)
                    raw_segs, info = model.transcribe(
                        tmp_path,
                        language=lang_arg,
                        beam_size=1,
                        vad_filter=True,
                    )
                    segments: list[dict[str, Any]] = []
                    for s in raw_segs:
                        txt = (s.text or "").strip()
                        if not txt:
                            continue
                        segments.append(
                            {
                                "start_ms": int(max(0.0, s.start) * 1000),
                                "end_ms": int(max(s.start, s.end) * 1000),
                                "text": txt,
                            }
                        )
                    self._last_error = None
                except Exception as exc:
                    self._last_error = str(exc)
                    raise

            duration_sec = round(float(getattr(info, "duration", 0.0) or 0.0), 2)
            detected_lang = str(getattr(info, "language", lang_arg or "en"))
            full_text = " ".join(seg["text"] for seg in segments).strip()
            logger.info(
                "Transcribed %.1fs audio -> %d segments [lang=%s model=%s] in %.2fs",
                duration_sec,
                len(segments),
                detected_lang,
                chosen_model,
                time.perf_counter() - t0,
            )
            return {
                "language": detected_lang,
                "duration_sec": duration_sec,
                "model": chosen_model,
                "segments": segments,
                "text": full_text,
            }
        finally:
            try:
                os.unlink(tmp_path)
            except OSError:
                pass

    def iter_transcribe_bytes(
        self,
        raw_bytes: bytes,
        suffix: str = ".mp3",
        language: str | None = None,
        model_size: str | None = None,
    ) -> Iterator[dict[str, Any]]:
        """Yield live progress events (`start`, `progress`, `done`) during transcription."""
        chosen_model = (model_size or self._default_model or "base").strip().lower()
        lang_arg = (language or "").strip().lower() or None
        if lang_arg == "auto":
            lang_arg = None

        fd, tmp_path = tempfile.mkstemp(suffix=suffix or ".mp3")
        try:
            with os.fdopen(fd, "wb") as fh:
                fh.write(raw_bytes)

            t0 = time.perf_counter()
            with self._lock:
                try:
                    model = self._get_model(chosen_model)
                    raw_segs, info = model.transcribe(
                        tmp_path,
                        language=lang_arg,
                        beam_size=1,
                        vad_filter=True,
                    )
                    duration_sec = round(float(getattr(info, "duration", 0.0) or 0.0), 2)
                    detected_lang = str(getattr(info, "language", lang_arg or "en"))
                    yield {
                        "type": "start",
                        "language": detected_lang,
                        "duration_sec": duration_sec,
                        "model": chosen_model,
                    }

                    segments: list[dict[str, Any]] = []
                    last_emit = time.perf_counter()
                    for s in raw_segs:
                        txt = (s.text or "").strip()
                        if not txt:
                            continue
                        seg = {
                            "start_ms": int(max(0.0, s.start) * 1000),
                            "end_ms": int(max(s.start, s.end) * 1000),
                            "text": txt,
                        }
                        segments.append(seg)
                        now = time.perf_counter()
                        if len(segments) == 1 or len(segments) % 5 == 0 or (now - last_emit) >= 2.0:
                            last_emit = now
                            at_sec = round(float(s.end), 1)
                            pct = (
                                min(99, int((at_sec / duration_sec) * 100))
                                if duration_sec > 0
                                else 0
                            )
                            yield {
                                "type": "progress",
                                "count": len(segments),
                                "at_sec": at_sec,
                                "duration_sec": duration_sec,
                                "progress_pct": pct,
                                "language": detected_lang,
                                "latest_text": txt[:100],
                            }
                    self._last_error = None
                except Exception as exc:
                    self._last_error = str(exc)
                    raise

            full_text = " ".join(seg["text"] for seg in segments).strip()
            logger.info(
                "Stream-transcribed %.1fs audio -> %d segments [lang=%s model=%s] in %.2fs",
                duration_sec,
                len(segments),
                detected_lang,
                chosen_model,
                time.perf_counter() - t0,
            )
            yield {
                "type": "done",
                "language": detected_lang,
                "duration_sec": duration_sec,
                "model": chosen_model,
                "segments": segments,
                "text": full_text,
            }
        finally:
            try:
                os.unlink(tmp_path)
            except OSError:
                pass
