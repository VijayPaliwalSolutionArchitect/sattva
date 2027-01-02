"""FastAPI application for Sattva Kokoro TTS Sidecar."""

from __future__ import annotations

import asyncio
import logging
from contextlib import asynccontextmanager
from collections.abc import AsyncIterator

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.responses import Response, StreamingResponse
from pydantic import BaseModel, Field

from app.config import TtsSettings, get_tts_settings
from app.engine import KokoroEngine
from app.stt import WhisperSttEngine

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)s [%(name)s] %(message)s",
)
logger = logging.getLogger("sattva.tts.api")

_engine: KokoroEngine | None = None
_stt_engine: WhisperSttEngine | None = None


def get_engine(settings: TtsSettings | None = None) -> KokoroEngine:
    global _engine
    if _engine is None:
        cfg = settings or get_tts_settings()
        _engine = KokoroEngine(sample_rate=cfg.sample_rate)
    return _engine


def get_stt_engine() -> WhisperSttEngine:
    global _stt_engine
    if _stt_engine is None:
        _stt_engine = WhisperSttEngine(default_model="base")
    return _stt_engine


def _pkg_version(name: str) -> str | None:
    try:
        from importlib.metadata import version

        return version(name)
    except Exception:
        return None


class SynthesizeRequest(BaseModel):
    text: str = Field(min_length=1, max_length=50000)
    lang: str = Field(default="en", max_length=16)
    voice: str | None = Field(default=None, max_length=64)
    speed: float = Field(default=0.95, ge=0.5, le=2.0)


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncIterator[None]:
    cfg = get_tts_settings()
    engine = get_engine(cfg)
    if cfg.preload:
        try:
            await asyncio.to_thread(engine.preload, cfg.default_lang)
        except Exception:
            logger.warning("Preload failed; engine will retry on first request.")
    yield


def create_app(settings: TtsSettings | None = None) -> FastAPI:
    cfg = settings or get_tts_settings()
    app = FastAPI(
        title=cfg.app_name,
        version=cfg.app_version,
        description="Local neural Kokoro-82M TTS synthesis microservice for Sattva.",
        lifespan=lifespan,
    )

    @app.get("/health", tags=["System"])
    async def health() -> dict[str, object]:
        engine = get_engine(cfg)
        stt = get_stt_engine()
        return {
            "status": "ok",
            "service": "sattva-tts",
            "version": cfg.app_version,
            "engine": "kokoro-82m",
            "kokoro_version": _pkg_version("kokoro"),
            "torch_version": _pkg_version("torch"),
            "whisper_version": _pkg_version("faster-whisper"),
            "device": "cpu",
            "loaded_languages": engine.loaded_languages,
            "loaded_stt_models": stt.loaded_models,
        }

    @app.get("/ready", tags=["System"])
    async def ready() -> dict[str, object]:
        import importlib.util

        kokoro_ok = importlib.util.find_spec("kokoro") is not None
        whisper_ok = importlib.util.find_spec("faster_whisper") is not None
        if not kokoro_ok:
            raise HTTPException(status_code=503, detail="Kokoro package not installed")
        engine = get_engine(cfg)
        stt = get_stt_engine()
        return {
            "status": "ready",
            "kokoro_installed": kokoro_ok,
            "whisper_installed": whisper_ok,
            "loaded_languages": engine.loaded_languages,
            "loaded_stt_models": stt.loaded_models,
            "last_error": engine.last_error,
        }

    @app.post("/api/v1/tts/synthesize", tags=["TTS"])
    async def synthesize(body: SynthesizeRequest) -> Response:
        text = body.text.strip()
        if len(text) > cfg.max_chars:
            text = text[: cfg.max_chars]

        engine = get_engine(cfg)
        try:
            wav_bytes, duration_sec, lang_code, voice = await asyncio.to_thread(
                engine.synthesize_wav,
                text,
                body.lang,
                body.voice,
                body.speed,
            )
        except ValueError as exc:
            raise HTTPException(status_code=422, detail=str(exc)) from exc
        except Exception as exc:
            logger.exception("TTS synthesis failed")
            raise HTTPException(status_code=503, detail=f"Synthesis failed: {exc}") from exc

        return Response(
            content=wav_bytes,
            media_type="audio/wav",
            headers={
                "X-TTS-Engine": "kokoro-82m",
                "X-TTS-Lang": lang_code,
                "X-TTS-Voice": voice,
                "X-TTS-Duration-Sec": str(duration_sec),
                "Cache-Control": "public, max-age=86400",
            },
        )

    @app.post("/api/v1/stt/transcribe", tags=["STT"])
    async def transcribe(
        file: UploadFile = File(...),
        language: str = Form("auto"),
        model_size: str = Form("base"),
    ) -> dict[str, object]:
        raw = await file.read()
        if not raw:
            raise HTTPException(status_code=422, detail="Audio file is empty.")
        from pathlib import Path

        suffix = Path(file.filename or "audio.mp3").suffix.lower() or ".mp3"
        stt = get_stt_engine()
        try:
            return await asyncio.to_thread(
                stt.transcribe_bytes,
                raw,
                suffix,
                language,
                model_size,
            )
        except Exception as exc:
            logger.exception("STT transcription failed")
            raise HTTPException(status_code=503, detail=f"Transcription failed: {exc}") from exc

    @app.post("/api/v1/stt/transcribe/stream", tags=["STT"])
    async def transcribe_stream(
        file: UploadFile = File(...),
        language: str = Form("auto"),
        model_size: str = Form("base"),
    ) -> StreamingResponse:
        raw = await file.read()
        if not raw:
            raise HTTPException(status_code=422, detail="Audio file is empty.")
        import json
        from pathlib import Path

        suffix = Path(file.filename or "audio.mp3").suffix.lower() or ".mp3"
        stt = get_stt_engine()

        def _ndjson():
            try:
                for ev in stt.iter_transcribe_bytes(raw, suffix, language, model_size):
                    yield json.dumps(ev) + "\n"
            except Exception as exc:
                yield json.dumps({"type": "error", "detail": str(exc)}) + "\n"

        return StreamingResponse(_ndjson(), media_type="application/x-ndjson")

    return app


app = create_app()
