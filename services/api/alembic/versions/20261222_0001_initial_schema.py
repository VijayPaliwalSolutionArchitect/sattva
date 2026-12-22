"""Initial Sattva database schema (works, talks, segments, quotes, users, saves, AI tables).

Revision ID: 20261222_0001
Revises:
Create Date: 2026-12-22
"""

from alembic import op
import sqlalchemy as sa

revision = "20261222_0001"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "sources",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("name", sa.String(200), nullable=False),
        sa.Column("base_url", sa.Text(), nullable=True),
        sa.Column("license_type", sa.String(64), nullable=False, server_default="free_download"),
        sa.Column("license_note", sa.Text(), nullable=True),
        sa.Column("verified_at", sa.DateTime(timezone=True), nullable=True),
    )

    op.create_table(
        "works",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("slug", sa.String(180), nullable=False, unique=True),
        sa.Column("title", sa.String(300), nullable=False),
        sa.Column("subtitle", sa.String(300), nullable=True),
        sa.Column("kind", sa.String(24), nullable=False, server_default="series"),
        sa.Column("language", sa.String(12), nullable=False, server_default="en"),
        sa.Column("year", sa.Integer(), nullable=True),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("central_idea_title", sa.String(300), nullable=True),
        sa.Column("central_idea_body", sa.Text(), nullable=True),
        sa.Column("cover_url", sa.Text(), nullable=True),
        sa.Column("source_id", sa.String(36), sa.ForeignKey("sources.id"), nullable=True),
        sa.Column("license_note", sa.Text(), nullable=True),
        sa.CheckConstraint("kind IN ('series','book','qa_book')", name="ck_works_kind"),
    )

    op.create_table(
        "talks",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("work_id", sa.String(36), sa.ForeignKey("works.id"), nullable=True),
        sa.Column("slug", sa.String(180), nullable=False, unique=True),
        sa.Column("title", sa.String(300), nullable=False),
        sa.Column("recorded_on", sa.Date(), nullable=True),
        sa.Column("language", sa.String(12), nullable=False, server_default="en"),
        sa.Column("duration_sec", sa.Integer(), nullable=False, server_default="2400"),
        sa.Column("summary", sa.Text(), nullable=True),
        sa.Column("central_idea_title", sa.String(300), nullable=True),
        sa.Column("central_idea_body", sa.Text(), nullable=True),
        sa.Column("audio_url", sa.Text(), nullable=True),
        sa.Column("video_url", sa.Text(), nullable=True),
        sa.Column("artwork_url", sa.Text(), nullable=True),
        sa.Column("transcript_status", sa.String(32), nullable=False, server_default="verified"),
        sa.Column("chapters", sa.JSON(), nullable=False),
        sa.Column("themes", sa.JSON(), nullable=False),
    )

    op.create_table(
        "segments",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("talk_id", sa.String(36), sa.ForeignKey("talks.id", ondelete="CASCADE"), nullable=False),
        sa.Column("idx", sa.Integer(), nullable=False),
        sa.Column("start_ms", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("end_ms", sa.Integer(), nullable=True),
        sa.Column("text", sa.Text(), nullable=False),
        sa.Column("lang", sa.String(12), nullable=False, server_default="en"),
    )
    op.create_index("ix_segments_talk_idx", "segments", ["talk_id", "idx"])

    op.create_table(
        "quotes",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("quote_number", sa.Integer(), nullable=False, server_default="1"),
        sa.Column("text", sa.Text(), nullable=False),
        sa.Column("context", sa.Text(), nullable=True),
        sa.Column("themes", sa.JSON(), nullable=False),
        sa.Column("segment_id", sa.String(36), sa.ForeignKey("segments.id"), nullable=True),
        sa.Column("work_id", sa.String(36), sa.ForeignKey("works.id"), nullable=True),
        sa.Column("language", sa.String(12), nullable=False, server_default="en"),
        sa.Column("date_used", sa.Date(), nullable=True),
        sa.Column("verified", sa.Boolean(), nullable=False, server_default=sa.true()),
    )

    op.create_table(
        "users",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("email", sa.String(320), unique=True, nullable=True),
        sa.Column("display_name", sa.String(120), nullable=True),
        sa.Column("auth_provider", sa.String(24), nullable=False, server_default="guest"),
        sa.Column("device_token", sa.String(255), unique=True, nullable=True),
        sa.Column("locale", sa.String(12), nullable=False, server_default="en"),
        sa.Column("theme", sa.String(16), nullable=False, server_default="dark"),
        sa.Column("preferences", sa.JSON(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )

    op.create_table(
        "collections",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("user_id", sa.String(36), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("name", sa.String(120), nullable=False, server_default="Kept"),
        sa.Column("position", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )

    op.create_table(
        "saved_items",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("user_id", sa.String(36), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("item_type", sa.String(24), nullable=False),
        sa.Column("item_id", sa.String(36), nullable=False),
        sa.Column("collection_id", sa.String(36), sa.ForeignKey("collections.id", ondelete="SET NULL"), nullable=True),
        sa.Column("note", sa.Text(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.UniqueConstraint("user_id", "item_type", "item_id", name="uq_user_saved_item"),
    )

    op.create_table(
        "progress",
        sa.Column("user_id", sa.String(36), sa.ForeignKey("users.id", ondelete="CASCADE"), primary_key=True),
        sa.Column("item_type", sa.String(24), primary_key=True),
        sa.Column("item_id", sa.String(36), primary_key=True),
        sa.Column("position_sec", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("percent", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
    )

    op.create_table(
        "meditation_sessions",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("user_id", sa.String(36), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("technique_id", sa.String(64), nullable=False),
        sa.Column("duration_sec", sa.Integer(), nullable=False),
        sa.Column("completed_at", sa.DateTime(timezone=True), nullable=False),
    )

    op.create_table(
        "content_reports",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("item_type", sa.String(24), nullable=False),
        sa.Column("item_id", sa.String(36), nullable=False),
        sa.Column("reason", sa.String(120), nullable=False),
        sa.Column("details", sa.Text(), nullable=True),
        sa.Column("status", sa.String(24), nullable=False, server_default="open"),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )

    op.create_table(
        "chat_threads",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("user_id", sa.String(36), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=True),
        sa.Column("title", sa.String(200), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )

    op.create_table(
        "chat_messages",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("thread_id", sa.String(36), sa.ForeignKey("chat_threads.id", ondelete="CASCADE"), nullable=False),
        sa.Column("role", sa.String(16), nullable=False),
        sa.Column("content", sa.Text(), nullable=False),
        sa.Column("sources", sa.JSON(), nullable=True),
        sa.Column("rating", sa.SmallInteger(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )


def downgrade() -> None:
    for table in [
        "chat_messages",
        "chat_threads",
        "content_reports",
        "meditation_sessions",
        "progress",
        "saved_items",
        "collections",
        "users",
        "quotes",
        "segments",
        "talks",
        "works",
        "sources",
    ]:
        op.drop_table(table)
