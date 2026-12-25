"""Offline RAG Evaluation Harness for Sattva Companion.

Measures Retrieval Hit@K across multilingual queries (EN, ES, DE, HI, FR)
against known target talks so regressions are caught in CI.
"""

from __future__ import annotations

from dataclasses import dataclass

from sqlalchemy.ext.asyncio import AsyncSession

from app.infrastructure.retriever import retrieve_grounded_chunks


@dataclass(frozen=True)
class EvalCase:
    question: str
    expected_talk_id: str
    locale: str = "en"


GOLDEN_EVAL_CASES: list[EvalCase] = [
    EvalCase("How does meditation dissolve the fear of death?", "talk-art-of-dying", "en"),
    EvalCase("Why does jealousy arise in love?", "talk-love-and-jealousy", "en"),
    EvalCase("What does Osho say about ambition and acceptance?", "talk-being-in-trust", "en"),
    EvalCase("¿Por qué surgen los celos en el amor?", "talk-love-and-jealousy", "es"),
    EvalCase("¿Cómo disuelve la meditación el miedo a la muerte?", "talk-art-of-dying", "es"),
    EvalCase("Was sagt Osho über Liebe und Eifersucht?", "talk-love-and-jealousy", "de"),
    EvalCase("कर्म और साक्षीभाव का क्या अर्थ है?", "talk-gita-discourse-3", "hi"),
]


async def run_rag_eval(session: AsyncSession, top_k: int = 4) -> dict[str, float | int]:
    """Run all golden eval cases and return hit@k score."""
    hits = 0
    for case in GOLDEN_EVAL_CASES:
        chunks = await retrieve_grounded_chunks(session, question=case.question, top_k=top_k)
        if any(c.talk_id == case.expected_talk_id for c in chunks):
            hits += 1
    total = len(GOLDEN_EVAL_CASES)
    return {
        "total": total,
        "hits": hits,
        "hit_at_k": round(hits / max(total, 1), 3),
    }
