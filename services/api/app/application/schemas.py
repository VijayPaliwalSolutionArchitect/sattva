"""Pydantic v2 Request & Response DTOs for Sattva Core API."""

from __future__ import annotations

from datetime import date, datetime
from typing import Any, Literal

from pydantic import BaseModel, Field


class QuoteDTO(BaseModel):
    id: str
    quote_number: int
    text: str
    context: str | None = None
    themes: list[str]
    work_id: str | None = None
    work_title: str | None = None
    work_year: int | None = None
    talk_id: str | None = None
    talk_title: str | None = None
    segment_id: str | None = None
    start_ms: int | None = None
    language: str = "en"
    date_used: date | None = None
    verified: bool = True
    attribution: str
    is_saved: bool = False


class TalkChapterDTO(BaseModel):
    order: int
    title: str
    start_ms: int
    duration_sec: int


class TalkDTO(BaseModel):
    id: str
    slug: str
    work_id: str | None = None
    work_title: str | None = None
    title: str
    recorded_on: date | None = None
    language: str
    duration_sec: int
    summary: str | None = None
    central_idea_title: str | None = None
    central_idea_body: str | None = None
    audio_url: str | None = None
    video_url: str | None = None
    artwork_url: str | None = None
    chapters: list[TalkChapterDTO] = Field(default_factory=list)
    themes: list[str] = Field(default_factory=list)
    is_saved: bool = False


class SegmentDTO(BaseModel):
    id: str
    talk_id: str
    idx: int
    start_ms: int
    end_ms: int | None = None
    text: str
    lang: str


class WorkDTO(BaseModel):
    id: str
    slug: str
    title: str
    subtitle: str | None = None
    kind: Literal["series", "book", "qa_book"]
    language: str
    year: int | None = None
    description: str | None = None
    central_idea_title: str | None = None
    central_idea_body: str | None = None
    cover_url: str | None = None
    talk_count: int = 0
    total_duration_sec: int = 0
    license_note: str | None = None


class WorkDetailDTO(WorkDTO):
    talks: list[TalkDTO] = Field(default_factory=list)


class QuoteDetailDTO(QuoteDTO):
    related_quotes: list[QuoteDTO] = Field(default_factory=list)


class TalkDetailDTO(TalkDTO):
    related_quotes: list[QuoteDTO] = Field(default_factory=list)


class ThemeSummaryDTO(BaseModel):
    slug: str
    label: str
    category: str
    quote_count: int
    talk_count: int


class CursorPageDTO(BaseModel):
    items: list[Any]
    next_cursor: str | None = None
    total_count: int = 0


# --- Auth & User DTOs ---

class GuestAuthRequest(BaseModel):
    device_token: str = Field(min_length=8, max_length=255)
    locale: Literal["en", "hi"] = "en"
    theme: Literal["dark", "light", "system"] = "dark"


class OtpRequestDTO(BaseModel):
    email: str = Field(min_length=5, max_length=320)


class OtpVerifyDTO(BaseModel):
    email: str = Field(min_length=5, max_length=320)
    code: str = Field(min_length=6, max_length=6)
    guest_device_token: str | None = None


class GoogleOAuthDTO(BaseModel):
    id_token: str = Field(min_length=10)
    guest_device_token: str | None = None


class TokenResponseDTO(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    expires_in: int
    dev_otp_preview: str | None = None


class UserProfileDTO(BaseModel):
    id: str
    email: str | None = None
    display_name: str | None = None
    auth_provider: str
    locale: str
    theme: str
    streak_days: int
    total_meditation_minutes: int


class UpdateProfileDTO(BaseModel):
    display_name: str | None = Field(default=None, max_length=120)
    locale: Literal["en", "hi"] | None = None
    theme: Literal["dark", "light", "system"] | None = None


class CollectionDTO(BaseModel):
    id: str
    name: str
    position: int
    item_count: int


class CreateCollectionDTO(BaseModel):
    name: str = Field(min_length=1, max_length=120)


class SaveItemRequestDTO(BaseModel):
    item_type: Literal["quote", "talk", "segment", "chat_answer", "work"]
    item_id: str = Field(min_length=1, max_length=36)
    collection_id: str | None = None
    note: str | None = Field(default=None, max_length=1000)


class SavedItemDTO(BaseModel):
    id: str
    item_type: str
    item_id: str
    collection_id: str | None = None
    note: str | None = None
    created_at: datetime
    quote: QuoteDTO | None = None
    talk: TalkDTO | None = None


class ProgressUpsertDTO(BaseModel):
    position_sec: int = Field(ge=0)
    percent: int = Field(ge=0, le=100)


class MeditationLogDTO(BaseModel):
    duration_sec: int = Field(ge=1)


class ContentReportCreateDTO(BaseModel):
    item_type: Literal["quote", "talk", "segment", "work"]
    item_id: str = Field(min_length=1, max_length=36)
    reason: str = Field(min_length=3, max_length=120)
    details: str | None = Field(default=None, max_length=1000)
