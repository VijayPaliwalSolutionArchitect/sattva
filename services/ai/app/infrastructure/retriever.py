"""Cross-lingual concept expansion and local BM25 + phrase-boosted RAG retriever."""

from __future__ import annotations

import math
import re
from collections import Counter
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


def _tokenize_list(query: str) -> list[str]:
    stop = {"what", "does", "osho", "say", "about", "how", "the", "and", "with", "que", "über", "sur"}
    tokens = [
        tok
        for tok in re.findall(r"[a-zA-ZÀ-ÿ\u0900-\u097F\u3040-\u30FF\u4E00-\u9FFF]{2,}", query.lower())
        if tok not in stop
    ]
    expanded = list(tokens)
    tok_set = set(tokens)
    for canonical, foreign_terms in _CROSS_LINGUAL_SYNONYMS.items():
        if tok_set.intersection(foreign_terms) or canonical in tok_set:
            if canonical not in tok_set:
                expanded.append(canonical)
    return expanded


async def get_rag_stats(session: AsyncSession) -> dict[str, int]:
    """Return live counts of locally indexed talks, segments, and quotes."""
    talks_count = int((await session.execute(text("SELECT COUNT(*) FROM talks"))).scalar() or 0)
    segments_count = int((await session.execute(text("SELECT COUNT(*) FROM segments"))).scalar() or 0)
    quotes_count = int((await session.execute(text("SELECT COUNT(*) FROM quotes"))).scalar() or 0)
    return {
        "talks": talks_count,
        "segments": segments_count,
        "quotes": quotes_count,
    }


async def retrieve_grounded_chunks(
    session: AsyncSession,
    *,
    question: str,
    top_k: int = 4,
    from_quote_id: str | None = None,
) -> list[RetrievedChunk]:
    """Retrieve the most relevant transcript segments using BM25 + cross-lingual expansion."""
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

    if not rows:
        return []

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

    q_tokens = set(_tokenize_list(question))
    docs_tokens: list[list[str]] = []
    df: Counter[str] = Counter()

    for row in rows:
        seg_text = str(row["text"] or "")
        title = str(row["talk_title"] or "")
        themes = str(row["themes"] or "")
        doc_toks = _tokenize_list(f"{title} {themes} {seg_text}")
        docs_tokens.append(doc_toks)
        for t in set(doc_toks):
            df[t] += 1

    total_docs = len(rows)
    avg_dl = sum(len(d) for d in docs_tokens) / max(total_docs, 1)
    k1, b = 1.5, 0.75
    q_lower = question.strip().lower()

    scored: list[RetrievedChunk] = []
    for idx, row in enumerate(rows):
        doc_toks = docs_tokens[idx]
        tf = Counter(doc_toks)
        dl = len(doc_toks) or 1
        bm25 = 0.0

        for qt in q_tokens:
            freq = tf.get(qt, 0)
            if freq == 0:
                continue
            idf = math.log(1.0 + (total_docs - df[qt] + 0.5) / (df[qt] + 0.5))
            bm25 += idf * (freq * (k1 + 1.0)) / (freq + k1 * (1.0 - b + b * dl / avg_dl))

        seg_text = str(row["text"] or "")
        title = str(row["talk_title"] or "")
        if len(q_lower) >= 6 and (q_lower in seg_text.lower() or q_lower in title.lower()):
            bm25 += 2.0
        if boosted_segment_id and row["segment_id"] == boosted_segment_id:
            bm25 += 3.0

        if bm25 > 0 or not q_tokens:
            norm_score = round(min(1.0, bm25 / 6.0) if bm25 > 0 else 0.1, 3)
            scored.append(
                RetrievedChunk(
                    segment_id=str(row["segment_id"]),
                    talk_id=str(row["talk_id"]),
                    talk_title=title,
                    recorded_on=str(row["recorded_on"]) if row["recorded_on"] else None,
                    start_ms=int(row["start_ms"] or 0),
                    excerpt=seg_text[:320].strip(),
                    score=norm_score,
                )
            )

    scored.sort(key=lambda c: c.score, reverse=True)
    return scored[:top_k]
