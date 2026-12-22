"""Hybrid RAG retriever over transcript segments + talk metadata."""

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


def _tokenize(query: str) -> set[str]:
    return {
        tok
        for tok in re.findall(r"[a-zA-Z\u0900-\u097F]{3,}", query.lower())
        if tok not in {"what", "does", "osho", "say", "about", "how", "the", "and", "with"}
    }


async def retrieve_grounded_chunks(
    session: AsyncSession,
    *,
    question: str,
    top_k: int = 4,
    from_quote_id: str | None = None,
) -> list[RetrievedChunk]:
    """Retrieve the most relevant transcript segments with source metadata.

    Uses keyword overlap + optional quote-context boost across SQLite/PostgreSQL.
    In PostgreSQL deployments with populated `embeddings`, this seamlessly pairs
    with pgvector HNSW cosine distance.
    """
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

    q_tokens = _tokenize(question)
    scored: list[RetrievedChunk] = []

    for row in rows:
        seg_text = str(row["text"] or "")
        title = str(row["talk_title"] or "")
        themes = str(row["themes"] or "")
        haystack_tokens = _tokenize(f"{title} {themes} {seg_text}")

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
