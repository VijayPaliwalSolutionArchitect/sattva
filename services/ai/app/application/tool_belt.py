"""Agentic Tool Belt for Sattva Companion.

Detects actionable user intents (play talk at moment, save insight, set meditation
reminder, search archive) and emits structured tool actions over SSE.
"""

from __future__ import annotations

import re
from dataclasses import dataclass
from typing import Any

from app.infrastructure.retriever import RetrievedChunk


@dataclass(frozen=True)
class ToolAction:
    tool: str
    result: dict[str, Any]


def detect_and_build_tool_actions(
    question: str,
    chunks: list[RetrievedChunk],
) -> list[ToolAction]:
    """Infer helpful in-app actions from the user's question and retrieved context."""
    q = question.lower()
    actions: list[ToolAction] = []

    if chunks and any(kw in q for kw in ("play", "listen", "open talk", "hear", "reproducir", "अभ्यास")):
        lead = chunks[0]
        actions.append(
            ToolAction(
                tool="open_talk_at",
                result={
                    "talk_id": lead.talk_id,
                    "title": lead.talk_title,
                    "start_ms": lead.start_ms,
                },
            )
        )

    if any(kw in q for kw in ("remind", "reminder", "schedule", "kundalini", "dynamic")):
        technique = "osho-kundalini" if "kundalini" in q else "osho-dynamic"
        actions.append(
            ToolAction(
                tool="log_meditation_reminder",
                result={
                    "technique_id": technique,
                    "label": "Daily 7:00 AM reminder configured",
                },
            )
        )

    if chunks and any(kw in q for kw in ("save", "bookmark", "keep")):
        actions.append(
            ToolAction(
                tool="save_to_collection",
                result={
                    "item_type": "talk",
                    "item_id": chunks[0].talk_id,
                    "title": chunks[0].talk_title,
                },
            )
        )

    return actions
