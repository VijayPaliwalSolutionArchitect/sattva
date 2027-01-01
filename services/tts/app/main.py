"""FastAPI application for Sattva Kokoro TTS Sidecar."""

from __future__ import annotations

import asyncio
import logging
from contextlib import asynccontextmanager
from collections.abc import AsyncIterator

from fastapi import FastAPI, HTTPException
from fastapi.responses import Response
from pydantic import BaseModel, Field

from app.config import TtsSettings, get_tts_settings
from app.engine import KokoroEngine

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)s [%(name)s] %(message)s",
)
logger = logging.getLogger("sattva.tts.api")

_engine: KokoroEngine | None = None


def get_engine(settings: TtsSettings | None = None) -> KokoroEngine:
    global _engine
    if _engine is None:
        cfg = settings or get_tts_settings()
        _engine = KokoroEngine(sample_rate=cfg.sample_rate)
    return _engine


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
        return {
            "status": "ok",
            "service": "sattva-tts",
            "version": cfg.app_version,
            "engine": "kokoro-82m",
            "loaded_languages": engine.loaded_languages,
        }

    @app.get("/ready", tags=["System"])
    async def ready() -> dict[str, object]:
        def _check_kokoro() -> None:
            import kokoro  # noqa: F401

        try:
            await asyncio.to_thread(_check_kokoro)
        except Exception as exc:
            raise HTTPException(status_code=503, detail=f"Kokoro unavailable: {exc}") from exc
        engine = get_engine(cfg)
        return {
            "status": "ready",
            "loaded_languages": engine.loaded_languages,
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

    return app


app = create_app()
