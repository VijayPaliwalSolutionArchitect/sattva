"""SQLAlchemy 2.0 ORM models for Sattva Core API.

Designed to be compatible with PostgreSQL 16 (production) and SQLite (unit/dev tests).
"""

from __future__ import annotations

import uuid
from datetime import UTC, date, datetime
from typing import Any

from sqlalchemy import (
    JSON,
    Boolean,
    CheckConstraint,
    Date,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    SmallInteger,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship


def _uuid() -> str:
    return str(uuid.uuid4())


def _now() -> datetime:
    return datetime.now(UTC)


class Base(DeclarativeBase):
    """Declarative base for all Sattva ORM models."""


class Source(Base):
    __tablename__ = "sources"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    base_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    license_type: Mapped[str] = mapped_column(String(64), nullable=False, default="free_download")
    license_note: Mapped[str | None] = mapped_column(Text, nullable=True)
    verified_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)


class Work(Base):
    """A series of talks, a book compilation, or a Q&A book."""

    __tablename__ = "works"
    __table_args__ = (
        CheckConstraint("kind IN ('series','book','qa_book')", name="ck_works_kind"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    slug: Mapped[str] = mapped_column(String(180), unique=True, nullable=False, index=True)
    title: Mapped[str] = mapped_column(String(300), nullable=False)
    subtitle: Mapped[str | None] = mapped_column(String(300), nullable=True)
    kind: Mapped[str] = mapped_column(String(24), nullable=False, default="series")
    language: Mapped[str] = mapped_column(String(12), nullable=False, default="en")
    year: Mapped[int | None] = mapped_column(Integer, nullable=True)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    central_idea_title: Mapped[str | None] = mapped_column(String(300), nullable=True)
    central_idea_body: Mapped[str | None] = mapped_column(Text, nullable=True)
    cover_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    source_id: Mapped[str | None] = mapped_column(ForeignKey("sources.id"), nullable=True)
    license_note: Mapped[str | None] = mapped_column(Text, nullable=True)

    talks: Mapped[list[Talk]] = relationship(back_populates="work", cascade="all, delete-orphan")


class Talk(Base):
    """An individual recorded discourse (audio/video + transcript)."""

    __tablename__ = "talks"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    work_id: Mapped[str | None] = mapped_column(ForeignKey("works.id"), nullable=True, index=True)
    slug: Mapped[str] = mapped_column(String(180), unique=True, nullable=False, index=True)
    title: Mapped[str] = mapped_column(String(300), nullable=False)
    recorded_on: Mapped[date | None] = mapped_column(Date, nullable=True)
    language: Mapped[str] = mapped_column(String(12), nullable=False, default="en")
    duration_sec: Mapped[int] = mapped_column(Integer, nullable=False, default=2400)
    summary: Mapped[str | None] = mapped_column(Text, nullable=True)
    central_idea_title: Mapped[str | None] = mapped_column(String(300), nullable=True)
    central_idea_body: Mapped[str | None] = mapped_column(Text, nullable=True)
    audio_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    video_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    artwork_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    transcript_status: Mapped[str] = mapped_column(String(32), nullable=False, default="verified")
    chapters: Mapped[list[dict[str, Any]]] = mapped_column(JSON, nullable=False, default=list)
    themes: Mapped[list[str]] = mapped_column(JSON, nullable=False, default=list)

    work: Mapped[Work | None] = relationship(back_populates="talks")
    segments: Mapped[list[Segment]] = relationship(
        back_populates="talk",
        cascade="all, delete-orphan",
        order_by="Segment.idx",
    )


class Segment(Base):
    """A 300-500 token transcript chunk with playback timestamps."""

    __tablename__ = "segments"
    __table_args__ = (Index("ix_segments_talk_idx", "talk_id", "idx"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    talk_id: Mapped[str] = mapped_column(
        ForeignKey("talks.id", ondelete="CASCADE"), nullable=False
    )
    idx: Mapped[int] = mapped_column(Integer, nullable=False)
    start_ms: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    end_ms: Mapped[int | None] = mapped_column(Integer, nullable=True)
    text: Mapped[str] = mapped_column(Text, nullable=False)
    lang: Mapped[str] = mapped_column(String(12), nullable=False, default="en")

    talk: Mapped[Talk] = relationship(back_populates="segments")


class Quote(Base):
    """A curated, attributed Osho quote linked to its source work and segment."""

    __tablename__ = "quotes"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    quote_number: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    text: Mapped[str] = mapped_column(Text, nullable=False)
    context: Mapped[str | None] = mapped_column(Text, nullable=True)
    themes: Mapped[list[str]] = mapped_column(JSON, nullable=False, default=list)
    segment_id: Mapped[str | None] = mapped_column(ForeignKey("segments.id"), nullable=True)
    work_id: Mapped[str | None] = mapped_column(ForeignKey("works.id"), nullable=True, index=True)
    language: Mapped[str] = mapped_column(String(12), nullable=False, default="en")
    date_used: Mapped[date | None] = mapped_column(Date, nullable=True)
    verified: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)


class User(Base):
    """Guest or authenticated Sattva user."""

    __tablename__ = "users"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    email: Mapped[str | None] = mapped_column(String(320), unique=True, nullable=True)
    display_name: Mapped[str | None] = mapped_column(String(120), nullable=True)
    auth_provider: Mapped[str] = mapped_column(String(24), nullable=False, default="guest")
    device_token: Mapped[str | None] = mapped_column(String(255), unique=True, nullable=True)
    locale: Mapped[str] = mapped_column(String(12), nullable=False, default="en")
    theme: Mapped[str] = mapped_column(String(16), nullable=False, default="dark")
    preferences: Mapped[dict[str, Any]] = mapped_column(JSON, nullable=False, default=dict)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)


class Collection(Base):
    """Named user collection for saved quotes, talks, and passages."""

    __tablename__ = "collections"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    user_id: Mapped[str] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    name: Mapped[str] = mapped_column(String(120), nullable=False, default="Kept")
    position: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)


class SavedItem(Base):
    """Universal bookmark across quotes, talks, segments, AI answers, and works."""

    __tablename__ = "saved_items"
    __table_args__ = (
        CheckConstraint(
            "item_type IN ('quote','talk','segment','chat_answer','work')",
            name="ck_saved_item_type",
        ),
        UniqueConstraint("user_id", "item_type", "item_id", name="uq_user_saved_item"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    user_id: Mapped[str] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    item_type: Mapped[str] = mapped_column(String(24), nullable=False)
    item_id: Mapped[str] = mapped_column(String(36), nullable=False)
    collection_id: Mapped[str | None] = mapped_column(
        ForeignKey("collections.id", ondelete="SET NULL"), nullable=True
    )
    note: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)


class Progress(Base):
    """Cross-device playback and reading progress."""

    __tablename__ = "progress"

    user_id: Mapped[str] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), primary_key=True
    )
    item_type: Mapped[str] = mapped_column(String(24), primary_key=True)
    item_id: Mapped[str] = mapped_column(String(36), primary_key=True)
    position_sec: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    percent: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_now, onupdate=_now
    )


class MeditationSession(Base):
    """Completed guided meditation log for streak & practice tracking."""

    __tablename__ = "meditation_sessions"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    user_id: Mapped[str] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    technique_id: Mapped[str] = mapped_column(String(64), nullable=False)
    duration_sec: Mapped[int] = mapped_column(Integer, nullable=False)
    completed_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)


class ContentReport(Base):
    """User-submitted attribution or transcript correction report."""

    __tablename__ = "content_reports"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    item_type: Mapped[str] = mapped_column(String(24), nullable=False)
    item_id: Mapped[str] = mapped_column(String(36), nullable=False)
    reason: Mapped[str] = mapped_column(String(120), nullable=False)
    details: Mapped[str | None] = mapped_column(Text, nullable=True)
    status: Mapped[str] = mapped_column(String(24), nullable=False, default="open")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)


class ChatThread(Base):
    """AI Sidecar conversation thread (shared schema)."""

    __tablename__ = "chat_threads"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    user_id: Mapped[str | None] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), nullable=True, index=True
    )
    title: Mapped[str | None] = mapped_column(String(200), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)


class ChatMessage(Base):
    """AI Sidecar message with JSONB citations and feedback rating."""

    __tablename__ = "chat_messages"
    __table_args__ = (
        CheckConstraint("role IN ('user','assistant')", name="ck_chat_message_role"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    thread_id: Mapped[str] = mapped_column(
        ForeignKey("chat_threads.id", ondelete="CASCADE"), nullable=False, index=True
    )
    role: Mapped[str] = mapped_column(String(16), nullable=False)
    content: Mapped[str] = mapped_column(Text, nullable=False)
    sources: Mapped[list[dict[str, Any]] | None] = mapped_column(JSON, nullable=True)
    rating: Mapped[int | None] = mapped_column(SmallInteger, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)
