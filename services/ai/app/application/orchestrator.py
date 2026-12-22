"""AI Sidecar Orchestrator: RAG grounding, LLM streaming, and deterministic fallback."""

from __future__ import annotations

import json
import uuid
from collections.abc import AsyncIterator

import httpx
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.application.guardrails import check_guardrails, scrub_pii
from app.core.config import COMPANION_SYSTEM_PROMPT, AiSidecarSettings
from app.infrastructure.retriever import RetrievedChunk, retrieve_grounded_chunks


def _format_sse(event: str, data: dict) -> str:
    return f"event: {event}\ndata: {json.dumps(data, ensure_ascii=False)}\n\n"


def _build_grounded_fallback_answer(question: str, chunks: list[RetrievedChunk]) -> str:
    """Deterministic, citation-rich synthesis when no external LLM API key is configured."""
    if not chunks:
        return (
            "I did not find a direct passage on that topic in the currently ingested talks. "
            "Try searching the Archive for related themes like awareness, love, fear, or meditation."
        )

    lead = chunks[0]
    year = lead.recorded_on[:4] if lead.recorded_on else "Recorded Talk"
    lines = [
        f"In [{lead.talk_title}, {year}], Osho points directly to this: \"{lead.excerpt}\"",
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
) -> AsyncIterator[str]:
    """Stream tokens from any OpenAI-compatible chat completions endpoint."""
    context_block = "\n\n".join(
        f"[{c.talk_title}, {c.recorded_on[:4] if c.recorded_on else 'n.d.'}] (start_ms={c.start_ms}): {c.excerpt}"
        for c in chunks
    )
    payload = {
        "model": settings.chat_model,
        "stream": True,
        "temperature": 0.3,
        "messages": [
            {"role": "system", "content": COMPANION_SYSTEM_PROMPT},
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
            async for token in _stream_openai_compatible(settings, clean_question, chunks):
                full_answer_parts.append(token)
                yield _format_sse("token", {"t": token})
        except Exception:
            fallback = _build_grounded_fallback_answer(clean_question, chunks)
            full_answer_parts.append(fallback)
            yield _format_sse("token", {"t": fallback})
    else:
        fallback = _build_grounded_fallback_answer(clean_question, chunks)
        for word in fallback.split(" "):
            chunk_str = word + " "
            full_answer_parts.append(chunk_str)
            yield _format_sse("token", {"t": chunk_str})

    if refs:
        yield _format_sse("sources", {"refs": refs})

    active_thread_id = thread_id or str(uuid.uuid4())
    msg_id = str(uuid.uuid4())

    # Persist conversation turn best-effort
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
