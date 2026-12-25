"""AI Sidecar Orchestrator: Cross-Lingual RAG, Compare Perspectives, Tool Belt & SSE."""

from __future__ import annotations

import json
import uuid
from collections.abc import AsyncIterator
from typing import Literal

import httpx
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.application.guardrails import check_guardrails, scrub_pii
from app.application.tool_belt import detect_and_build_tool_actions
from app.core.config import COMPANION_SYSTEM_PROMPT, AiSidecarSettings
from app.infrastructure.retriever import RetrievedChunk, retrieve_grounded_chunks


def _format_sse(event: str, data: dict) -> str:
    return f"event: {event}\ndata: {json.dumps(data, ensure_ascii=False)}\n\n"


_LOCALE_NAMES = {
    "en": "English",
    "hi": "Hindi",
    "es": "Spanish",
    "de": "German",
    "pt": "Portuguese",
    "ja": "Japanese",
    "fr": "French",
}


def _build_grounded_fallback_answer(
    question: str,
    chunks: list[RetrievedChunk],
    *,
    locale: str = "en",
    mode: Literal["standard", "compare"] = "standard",
) -> str:
    """Deterministic, citation-rich synthesis when no external LLM API key is configured."""
    if not chunks:
        return (
            "I did not find a direct passage on that topic in the currently ingested talks. "
            "Try searching the Archive for related themes like awareness, love, fear, or meditation."
        )

    lead = chunks[0]
    year = lead.recorded_on[:4] if lead.recorded_on else "Recorded Talk"

    if mode == "compare":
        lines = [
            f"**Perspective 1 — Direct Insight [{lead.talk_title}, {year}]:**\n"
            f"Osho points to this directly: \"{lead.excerpt}\""
        ]
        if len(chunks) > 1:
            second = chunks[1]
            y2 = second.recorded_on[:4] if second.recorded_on else "Recorded Talk"
            lines.append(
                f"\n\n**Perspective 2 — Complementary Angle [{second.talk_title}, {y2}]:**\n"
                f"\"{second.excerpt}\""
            )
        lines.append(
            "\n\nAcross these discourses, the common thread is moving from mental struggle to "
            "relaxed witnessing. Tap any source chip below to listen."
        )
        return "".join(lines)

    lang_note = f" (Responding for { _LOCALE_NAMES.get(locale, 'English') })" if locale != "en" else ""
    lines = [
        f"In [{lead.talk_title}, {year}]{lang_note}, Osho points directly to this: \"{lead.excerpt}\"",
    ]
    if len(chunks) > 1:
        second = chunks[1]
        y2 = second.recorded_on[:4] if second.recorded_on else "Recorded Talk"
        lines.append(
            f"\n\nHe deepens this perspective in [{second.talk_title}, {y2}], reminding us "
            f"that understanding comes through witnessing rather than struggle."
        )
    lines.append(
        "\n\nYou can tap any source chip below to listen to the exact moment in the talk."
    )
    return "".join(lines)


async def _stream_openai_compatible(
    settings: AiSidecarSettings,
    question: str,
    chunks: list[RetrievedChunk],
    *,
    locale: str = "en",
    mode: Literal["standard", "compare"] = "standard",
) -> AsyncIterator[str]:
    """Stream tokens from any OpenAI-compatible chat completions endpoint."""
    context_block = "\n\n".join(
        f"[{c.talk_title}, {c.recorded_on[:4] if c.recorded_on else 'n.d.'}] (start_ms={c.start_ms}): {c.excerpt}"
        for c in chunks
    )
    target_lang = _LOCALE_NAMES.get(locale, "English")
    mode_instruction = (
        "Compare two distinct angles or traditions from the context chunks side-by-side."
        if mode == "compare"
        else "Synthesize a concise, warm answer."
    )
    payload = {
        "model": settings.chat_model,
        "stream": True,
        "temperature": 0.3,
        "messages": [
            {
                "role": "system",
                "content": f"{COMPANION_SYSTEM_PROMPT}\nRespond in {target_lang}. {mode_instruction}",
            },
            {
                "role": "user",
                "content": f"Context chunks:\n{context_block}\n\nQuestion: {question}",
            },
        ],
    }
    headers = {
        "Authorization": f"Bearer {settings.llm_api_key}",
        "Content-Type": "application/json",
    }
    async with httpx.AsyncClient(timeout=settings.llm_timeout_sec) as client:
        async with client.stream(
            "POST",
            f"{settings.llm_base_url.rstrip('/')}/chat/completions",
            headers=headers,
            json=payload,
        ) as resp:
            resp.raise_for_status()
            async for line in resp.aiter_lines():
                if not line.startswith("data: "):
                    continue
                raw = line[6:].strip()
                if raw == "[DONE]":
                    break
                try:
                    delta = json.loads(raw)["choices"][0]["delta"].get("content")
                    if delta:
                        yield delta
                except (KeyError, IndexError, json.JSONDecodeError):
                    continue


async def stream_companion_response(
    session: AsyncSession,
    settings: AiSidecarSettings,
    *,
    question: str,
    thread_id: str | None = None,
    user_id: str | None = None,
    from_quote_id: str | None = None,
    locale: str = "en",
    mode: Literal["standard", "compare"] = "standard",
) -> AsyncIterator[str]:
    """Execute the full companion turn and yield SSE frames."""
    if not settings.enabled:
        yield _format_sse(
            "error",
            {"code": "AI_UNAVAILABLE_503", "message": "Sattva Companion is temporarily paused."},
        )
        return

    clean_question = scrub_pii(question.strip())
    guard = check_guardrails(clean_question)
    if not guard.allowed:
        yield _format_sse("token", {"t": guard.refusal_message or ""})
        yield _format_sse("done", {"message_id": str(uuid.uuid4()), "guardrail": guard.reason})
        return

    chunks = await retrieve_grounded_chunks(
        session,
        question=clean_question,
        top_k=settings.retrieval_top_k,
        from_quote_id=from_quote_id,
    )

    refs = [
        {
            "talk_id": c.talk_id,
            "title": c.talk_title,
            "recorded_on": c.recorded_on,
            "start_ms": c.start_ms,
            "excerpt": c.excerpt,
            "score": c.score,
        }
        for c in chunks
    ]

    full_answer_parts: list[str] = []
    if settings.llm_api_key:
        try:
            async for token in _stream_openai_compatible(
                settings, clean_question, chunks, locale=locale, mode=mode
            ):
                full_answer_parts.append(token)
                yield _format_sse("token", {"t": token})
        except Exception:
            fallback = _build_grounded_fallback_answer(
                clean_question, chunks, locale=locale, mode=mode
            )
            full_answer_parts.append(fallback)
            yield _format_sse("token", {"t": fallback})
    else:
        fallback = _build_grounded_fallback_answer(
            clean_question, chunks, locale=locale, mode=mode
        )
        for word in fallback.split(" "):
            chunk_str = word + " "
            full_answer_parts.append(chunk_str)
            yield _format_sse("token", {"t": chunk_str})

    if refs:
        yield _format_sse("sources", {"refs": refs})

    for action in detect_and_build_tool_actions(clean_question, chunks):
        yield _format_sse("action", {"tool": action.tool, "result": action.result})

    active_thread_id = thread_id or str(uuid.uuid4())
    msg_id = str(uuid.uuid4())

    try:
        if not thread_id:
            await session.execute(
                text(
                    "INSERT INTO chat_threads (id, user_id, title, created_at) "
                    "VALUES (:id, :uid, :title, CURRENT_TIMESTAMP)"
                ),
                {"id": active_thread_id, "uid": user_id, "title": clean_question[:80]},
            )
        await session.execute(
            text(
                "INSERT INTO chat_messages (id, thread_id, role, content, created_at) "
                "VALUES (:id, :tid, 'user', :content, CURRENT_TIMESTAMP)"
            ),
            {"id": str(uuid.uuid4()), "tid": active_thread_id, "content": clean_question},
        )
        await session.execute(
            text(
                "INSERT INTO chat_messages (id, thread_id, role, content, sources, created_at) "
                "VALUES (:id, :tid, 'assistant', :content, :sources, CURRENT_TIMESTAMP)"
            ),
            {
                "id": msg_id,
                "tid": active_thread_id,
                "content": "".join(full_answer_parts).strip(),
                "sources": json.dumps(refs),
            },
        )
        await session.commit()
    except Exception:
        await session.rollback()

    yield _format_sse(
        "done",
        {
            "thread_id": active_thread_id,
            "message_id": msg_id,
            "source_count": len(refs),
        },
    )
