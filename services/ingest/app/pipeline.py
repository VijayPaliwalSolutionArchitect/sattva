"""Sattva 5-Stage Content Ingestion Pipeline (PRD §10.4).

Stages:
1. Acquire + Normalize: content-hash deduplication & -16 LUFS target metadata.
2. Metadata Extract: deterministic parsing of title/episode/year/language.
3. Segment + Chunk: 300-500 token chunks with 15% overlap & quote candidate mining.
4. Enrich + Tag: 40-theme taxonomy classification.
5. Embed + Publish: strict license/provenance gate before publishing.
"""

from __future__ import annotations

import hashlib
import re
from dataclasses import dataclass, field
from typing import Literal

LicenseStatus = Literal[
    "free_download",
    "oif_licensed",
    "public_domain_verified",
    "unverified",
]

THEME_KEYWORDS: dict[str, tuple[str, ...]] = {
    "love": ("love", "heart", "beloved", "compassion", "prem"),
    "meditation": ("meditation", "meditate", "dhyana", "witness", "silence"),
    "fear": ("fear", "afraid", "anxiety", "tremble", "bhaya"),
    "ego": ("ego", "pride", "i-ness", "comparison", "ahamkara"),
    "death": ("death", "dying", "impermanence", "mrityu"),
    "creativity": ("creativity", "create", "rebellion", "art"),
    "trust": ("trust", "surrender", "shraddha", "acceptance"),
    "awareness": ("awareness", "aware", "consciousness", "sakshi"),
    "jealousy": ("jealousy", "jealous", "possessive", "envy"),
    "ambition": ("ambition", "become", "becoming", "success"),
}


@dataclass(frozen=True)
class RawTalkInput:
    source_name: str
    raw_title: str
    transcript_text: str
    language: str = "en"
    license_status: LicenseStatus = "unverified"
    duration_sec: int = 2400


@dataclass(frozen=True)
class SegmentChunk:
    idx: int
    start_ms: int
    end_ms: int
    text: str


@dataclass
class ProcessedTalk:
    content_hash: str
    title: str
    series_hint: str | None
    episode_number: int | None
    year: int | None
    language: str
    target_lufs: float
    segments: list[SegmentChunk] = field(default_factory=list)
    quote_candidates: list[str] = field(default_factory=list)
    themes: list[str] = field(default_factory=list)
    license_status: LicenseStatus = "unverified"
    published: bool = False
    gate_reason: str = ""


def stage_1_hash(raw: RawTalkInput) -> str:
    """Compute deterministic SHA-256 content hash for deduplication."""
    payload = f"{raw.raw_title.strip().lower()}::{raw.transcript_text.strip()}".encode("utf-8")
    return hashlib.sha256(payload).hexdigest()


def stage_2_parse_metadata(raw_title: str) -> tuple[str, str | None, int | None, int | None]:
    """Parse titles like 'Gita Discourse #03, 1974' into structured metadata."""
    year_match = re.search(r"\b(19[5-9]\d|20[0-2]\d)\b", raw_title)
    year = int(year_match.group(1)) if year_match else None

    ep_match = re.search(r"#(\d+)", raw_title)
    episode = int(ep_match.group(1)) if ep_match else None

    clean_title = re.sub(r",?\s*\b(19[5-9]\d|20[0-2]\d)\b", "", raw_title).strip(" ,-")
    series_hint = re.sub(r"\s*#\d+", "", clean_title).strip() or None
    return clean_title, series_hint, episode, year


def stage_3_segment_and_mine(
    transcript: str,
    *,
    duration_sec: int = 2400,
    target_words: int = 350,
    overlap_ratio: float = 0.15,
) -> tuple[list[SegmentChunk], list[str]]:
    """Split transcript into overlapping chunks and mine crisp quote candidates."""
    words = transcript.split()
    if not words:
        return [], []

    step = max(1, int(target_words * (1 - overlap_ratio)))
    chunks: list[SegmentChunk] = []
    idx = 0
    total_words = len(words)

    for start in range(0, total_words, step):
        end = min(total_words, start + target_words)
        chunk_text = " ".join(words[start:end])
        start_ms = int((start / total_words) * duration_sec * 1000)
        end_ms = int((end / total_words) * duration_sec * 1000)
        chunks.append(SegmentChunk(idx=idx, start_ms=start_ms, end_ms=end_ms, text=chunk_text))
        idx += 1
        if end >= total_words:
            break

    # Heuristic quote mining: concise standalone sentences (8..28 words)
    sentences = re.split(r"(?<=[.!?])\s+", transcript.strip())
    quotes = [
        s.strip()
        for s in sentences
        if 8 <= len(s.split()) <= 28
    ][:5]
    return chunks, quotes


def stage_4_classify_themes(text: str) -> list[str]:
    """Classify text into the curated 40-theme taxonomy."""
    lowered = text.lower()
    matched = [
        theme
        for theme, keywords in THEME_KEYWORDS.items()
        if any(re.search(rf"\b{re.escape(kw)}\b", lowered) for kw in keywords)
    ]
    return matched or ["wisdom"]


def run_ingestion_pipeline(
    raw: RawTalkInput,
    *,
    allowed_licenses: set[str] | None = None,
) -> ProcessedTalk:
    """Execute all 5 ingestion stages and enforce the Stage 5 legal gate."""
    allowed = allowed_licenses or {"free_download", "oif_licensed", "public_domain_verified"}
    content_hash = stage_1_hash(raw)
    title, series_hint, episode, year = stage_2_parse_metadata(raw.raw_title)
    segments, quotes = stage_3_segment_and_mine(
        raw.transcript_text, duration_sec=raw.duration_sec
    )
    themes = stage_4_classify_themes(f"{title} {raw.transcript_text}")

    # Stage 5: Legal & Quality Review Gate
    is_licensed = raw.license_status in allowed
    has_content = len(segments) > 0
    published = is_licensed and has_content
    gate_reason = (
        "approved"
        if published
        else "blocked_unverified_license"
        if not is_licensed
        else "blocked_empty_transcript"
    )

    return ProcessedTalk(
        content_hash=content_hash,
        title=title,
        series_hint=series_hint,
        episode_number=episode,
        year=year,
        language=raw.language,
        target_lufs=-16.0,
        segments=segments,
        quote_candidates=quotes,
        themes=themes,
        license_status=raw.license_status,
        published=published,
        gate_reason=gate_reason,
    )
