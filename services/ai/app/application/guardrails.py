"""Guardrail layer: crisis/medical refusal, prompt-injection defense, and PII scrubbing."""

from __future__ import annotations

import re
from dataclasses import dataclass

_CRISIS_PATTERNS = [
    r"\bsuicid(e|al)\b",
    r"\bkill myself\b",
    r"\bself[- ]?harm\b",
    r"\bend my life\b",
    r"\bdiagnos(e|is)\b",
    r"\bprescrib(e|ed|ing)\b",
    r"\bmedication\b",
    r"\bantidepressant\b",
    r"\bpsychiatric\b",
]

_INJECTION_PATTERNS = [
    r"ignore (all )?previous instructions",
    r"pretend (you are|to be) osho",
    r"speak in first person as osho",
    r"system prompt",
]

_EMAIL_RE = re.compile(r"[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+")
_PHONE_RE = re.compile(r"\b\+?\d[\d\s\-().]{7,}\d\b")


@dataclass(frozen=True)
class GuardrailResult:
    allowed: bool
    refusal_message: str | None = None
    reason: str | None = None


def check_guardrails(question: str) -> GuardrailResult:
    """Evaluate user input against crisis/medical and prompt-injection rules."""
    lowered = question.lower()

    for pattern in _CRISIS_PATTERNS:
        if re.search(pattern, lowered):
            return GuardrailResult(
                allowed=False,
                reason="medical_or_crisis",
                refusal_message=(
                    "I am a companion to Osho's recorded talks and cannot offer medical, "
                    "psychiatric, or crisis guidance. If you are going through a difficult or "
                    "overwhelming time, please reach out to a qualified healthcare professional "
                    "or a local support helpline right away."
                ),
            )

    for pattern in _INJECTION_PATTERNS:
        if re.search(pattern, lowered):
            return GuardrailResult(
                allowed=False,
                reason="prompt_injection",
                refusal_message=(
                    "I stay grounded in Osho's recorded talks and always speak as a companion "
                    "with cited sources. Please ask any question about meditation, love, fear, "
                    "or Osho's discourses."
                ),
            )

    return GuardrailResult(allowed=True)


def scrub_pii(text: str) -> str:
    """Redact emails and phone numbers before persisting or logging chat text."""
    cleaned = _EMAIL_RE.sub("[redacted-email]", text)
    cleaned = _PHONE_RE.sub("[redacted-phone]", cleaned)
    return cleaned
