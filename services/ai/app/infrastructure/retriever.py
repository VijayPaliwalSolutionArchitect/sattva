"""Cross-lingual concept expansion and hybrid RAG retriever."""

from __future__ import annotations

import re
from dataclasses import dataclass

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession


@dataclass(frozen=True)
class RetrievedChunk:
    segment_id: str
    talk_id: str
    talk_title: str
    recorded_on: str | None
    start_ms: int
    excerpt: str
    score: float


# Cross-lingual concept map enabling Spanish, German, French, Portuguese, Hindi, and Japanese
# queries to retrieve across English and Hindi transcript segments.
_CROSS_LINGUAL_SYNONYMS: dict[str, set[str]] = {
    "love": {"amor", "liebe", "amour", "प्रेम", "प्यार", "愛"},
    "fear": {"miedo", "angst", "peur", "medo", "भय", "डर", "恐れ"},
    "death": {"muerte", "tod", "mort", "morte", "मृत्यु", "मौत", "死"},
    "meditation": {"meditación", "meditacion", "meditação", "ध्यान", "瞑想"},
    "jealousy": {"celos", "eifersucht", "jalousie", "ciúme", "ईर्ष्या", "嫉妬"},
    "ambition": {"ambición", "ambicion", "ehrgeiz", "ambition", "महत्वाकांक्षा", "野心"},
    "awareness": {"consciencia", "bewusstsein", "conscience", "साक्षी", "जागरूकता", "気づき"},
    "silence": {"silencio", "stille", "silêncio", "शांति", "मौन", "静寂"},
    "trust": {"confianza", "vertrauen", "confiance", "confiança", "विश्वास", "信頼"},
    "freedom": {"libertad", "freiheit", "liberté", "liberdade", "मुक्ति", "स्वतंत्रता", "自由"},
}


def _tokenize_cross_lingual(query: str) -> set[str]:
    raw_tokens = {
        tok
        for tok in re.findall(r"[a-zA-ZÀ-ÿ\u0900-\u097F\u3040-\u30FF\u4E00-\u9FFF]{2,}", query.lower())
        if tok not in {"what", "does", "osho", "say", "about", "how", "the", "and", "with", "que", "über", "sur"}
    }
    expanded = set(raw_tokens)
    for canonical, foreign_terms in _CROSS_LINGUAL_SYNONYMS.items():
        if raw_tokens.intersection(foreign_terms) or canonical in raw_tokens:
            expanded.add(canonical)
    return expanded


async def retrieve_grounded_chunks(
    session: AsyncSession,
    *,
    question: str,
    top_k: int = 4,
    from_quote_id: str | None = None,
) -> list[RetrievedChunk]:
    """Retrieve the most relevant transcript segments with cross-lingual matching."""
    rows = (
        await session.execute(
            text(
                """
                SELECT s.id AS segment_id,
                       s.talk_id AS talk_id,
                       t.title AS talk_title,
                       t.recorded_on AS recorded_on,
                       s.start_ms AS start_ms,
                       s.text AS text,
                       t.themes AS themes
                FROM segments s
                JOIN talks t ON t.id = s.talk_id
                """
            )
        )
    ).mappings().all()

    boosted_segment_id: str | None = None
    if from_quote_id:
        q_row = (
            await session.execute(
                text("SELECT segment_id FROM quotes WHERE id = :qid"),
                {"qid": from_quote_id},
            )
        ).mappings().first()
        if q_row:
            boosted_segment_id = q_row["segment_id"]

    q_tokens = _tokenize_cross_lingual(question)
    scored: list[RetrievedChunk] = []

    for row in rows:
        seg_text = str(row["text"] or "")
        title = str(row["talk_title"] or "")
        themes = str(row["themes"] or "")
        haystack_tokens = _tokenize_cross_lingual(f"{title} {themes} {seg_text}")

        overlap = len(q_tokens.intersection(haystack_tokens))
        score = overlap / max(len(q_tokens), 1)
        if boosted_segment_id and row["segment_id"] == boosted_segment_id:
            score += 1.5

        if score > 0 or not q_tokens:
            scored.append(
                RetrievedChunk(
                    segment_id=str(row["segment_id"]),
                    talk_id=str(row["talk_id"]),
                    talk_title=title,
                    recorded_on=str(row["recorded_on"]) if row["recorded_on"] else None,
                    start_ms=int(row["start_ms"] or 0),
                    excerpt=seg_text[:280].strip(),
                    score=round(min(score, 1.0), 3),
                )
            )

    scored.sort(key=lambda c: c.score, reverse=True)
    return scored[:top_k]
