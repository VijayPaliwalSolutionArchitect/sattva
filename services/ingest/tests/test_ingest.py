"""Tests for Sattva 5-Stage Content Ingestion Pipeline."""

from __future__ import annotations

from app.pipeline import RawTalkInput, run_ingestion_pipeline


def test_pipeline_parses_metadata_tags_and_publishes_licensed_talk() -> None:
    raw = RawTalkInput(
        source_name="OSHOWorld",
        raw_title="Gita Discourse #03, 1974",
        transcript_text=(
            "Meditation is not concentration; it is relaxed awareness. "
            "When you drop ambition and fear, silence flowers naturally in the heart. "
            "Love knows no jealousy and no possession."
        ),
        language="en",
        license_status="free_download",
        duration_sec=1800,
    )
    result = run_ingestion_pipeline(raw)
    assert result.published is True
    assert result.gate_reason == "approved"
    assert result.episode_number == 3
    assert result.year == 1974
    assert "meditation" in result.themes
    assert "love" in result.themes
    assert len(result.segments) >= 1
    assert len(result.quote_candidates) >= 1


def test_stage_5_legal_gate_blocks_unverified_content() -> None:
    raw = RawTalkInput(
        source_name="UnknownMirror",
        raw_title="Unverified Talk, 1980",
        transcript_text="Some unverified transcript text that must not publish.",
        license_status="unverified",
    )
    result = run_ingestion_pipeline(raw)
    assert result.published is False
    assert result.gate_reason == "blocked_unverified_license"
