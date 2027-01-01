"""Unit tests for Sattva Kokoro TTS Sidecar."""

from __future__ import annotations

from fastapi.testclient import TestClient

from app.engine import resolve_lang_code, sanitize_text_for_tts
from app.main import create_app


def test_resolve_lang_code() -> None:
    assert resolve_lang_code("en") == "a"
    assert resolve_lang_code("en-US") == "a"
    assert resolve_lang_code("en-GB") == "b"
    assert resolve_lang_code("hi") == "h"
    assert resolve_lang_code("unknown") == "a"


def test_sanitize_text_for_tts() -> None:
    raw = 'Hello **world** [1] (https://example.com/q) https://foo.bar/baz — silence.'
    assert sanitize_text_for_tts(raw) == "Hello world — silence."


def test_health_endpoint() -> None:
    client = TestClient(create_app())
    resp = client.get("/health")
    assert resp.status_code == 200
    data = resp.json()
    assert data["service"] == "sattva-tts"
    assert data["engine"] == "kokoro-82m"


def test_synthesize_rejects_empty_after_sanitize() -> None:
    client = TestClient(create_app())
    resp = client.post("/api/v1/tts/synthesize", json={"text": "[1] (https://example.com)"})
    assert resp.status_code == 422
