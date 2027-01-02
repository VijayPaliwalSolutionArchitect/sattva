"""Content application service: Daily Quote, Talks, Archive Search, Works & Themes."""

from __future__ import annotations

import hashlib
from datetime import date

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.application.schemas import (
    CursorPageDTO,
    QuoteDetailDTO,
    QuoteDTO,
    SegmentDTO,
    TalkChapterDTO,
    TalkDetailDTO,
    TalkDTO,
    ThemeSummaryDTO,
    WorkDetailDTO,
    WorkDTO,
)
from app.core.exceptions import NotFoundError
from app.domain.constants import CURATED_THEMES, MEDITATION_TECHNIQUES
from app.infrastructure.db.models import ContentReport, Quote, SavedItem, Segment, Talk, Work


class ContentService:
    """Orchestrates read-only content queries and deterministic daily selections."""

    def __init__(self, session: AsyncSession) -> None:
        self.session = session

    async def _saved_ids(self, user_id: str | None, item_type: str) -> set[str]:
        if not user_id:
            return set()
        rows = await self.session.scalars(
            select(SavedItem.item_id).where(
                SavedItem.user_id == user_id,
                SavedItem.item_type == item_type,
            )
        )
        return set(rows.all())

    async def _quote_to_dto(
        self, quote: Quote, saved_ids: set[str] | None = None
    ) -> QuoteDTO:
        work = await self.session.get(Work, quote.work_id) if quote.work_id else None
        segment = await self.session.get(Segment, quote.segment_id) if quote.segment_id else None
        talk = await self.session.get(Talk, segment.talk_id) if segment else None

        work_title = work.title if work else "OSHO Discourses"
        work_year = work.year if work else None
        attribution = f"OSHO · {work_title}" + (f" ({work_year})" if work_year else "")

        return QuoteDTO(
            id=quote.id,
            quote_number=quote.quote_number,
            text=quote.text,
            context=quote.context,
            themes=list(quote.themes or []),
            work_id=quote.work_id,
            work_title=work_title,
            work_year=work_year,
            talk_id=talk.id if talk else None,
            talk_title=talk.title if talk else None,
            segment_id=quote.segment_id,
            start_ms=segment.start_ms if segment else None,
            language=quote.language,
            date_used=quote.date_used,
            verified=quote.verified,
            attribution=attribution,
            is_saved=(quote.id in saved_ids) if saved_ids else False,
        )

    async def _talk_to_dto(
        self, talk: Talk, saved_ids: set[str] | None = None
    ) -> TalkDTO:
        work = await self.session.get(Work, talk.work_id) if talk.work_id else None
        chapters = [TalkChapterDTO(**ch) for ch in (talk.chapters or [])]
        return TalkDTO(
            id=talk.id,
            slug=talk.slug,
            work_id=talk.work_id,
            work_title=work.title if work else None,
            title=talk.title,
            recorded_on=talk.recorded_on,
            language=talk.language,
            duration_sec=talk.duration_sec,
            summary=talk.summary,
            central_idea_title=talk.central_idea_title,
            central_idea_body=talk.central_idea_body,
            audio_url=talk.audio_url,
            video_url=talk.video_url,
            artwork_url=talk.artwork_url,
            chapters=chapters,
            themes=list(talk.themes or []),
            is_saved=(talk.id in saved_ids) if saved_ids else False,
        )

    async def get_daily_quote(
        self, target_date: date, locale: str = "en", user_id: str | None = None
    ) -> QuoteDTO:
        """Select a deterministic Quote of the Day seeded by date + locale."""
        quotes = (
            await self.session.scalars(
                select(Quote).where(Quote.verified.is_(True)).order_by(Quote.quote_number)
            )
        ).all()
        if not quotes:
            raise NotFoundError("DailyQuote", target_date.isoformat())

        localized = [q for q in quotes if q.language == locale] or list(quotes)
        seed_input = f"{target_date.isoformat()}:{locale}".encode("utf-8")
        idx = int(hashlib.sha256(seed_input).hexdigest(), 16) % len(localized)
        saved_ids = await self._saved_ids(user_id, "quote")
        return await self._quote_to_dto(localized[idx], saved_ids)

    async def get_daily_talk(
        self, target_date: date, locale: str = "en", user_id: str | None = None
    ) -> TalkDTO:
        """Select a deterministic Featured Talk of the Day."""
        talks = (await self.session.scalars(select(Talk).order_by(Talk.slug))).all()
        if not talks:
            raise NotFoundError("DailyTalk", target_date.isoformat())

        localized = [t for t in talks if t.language == locale] or list(talks)
        seed_input = f"talk:{target_date.isoformat()}:{locale}".encode("utf-8")
        idx = int(hashlib.sha256(seed_input).hexdigest(), 16) % len(localized)
        saved_ids = await self._saved_ids(user_id, "talk")
        return await self._talk_to_dto(localized[idx], saved_ids)

    async def list_quotes(
        self,
        *,
        q: str | None = None,
        theme: str | None = None,
        language: str | None = None,
        cursor: int = 0,
        limit: int = 20,
        user_id: str | None = None,
    ) -> CursorPageDTO:
        all_quotes = (
            await self.session.scalars(select(Quote).order_by(Quote.quote_number))
        ).all()
        filtered = list(all_quotes)

        if language:
            filtered = [item for item in filtered if item.language == language]
        if theme:
            t_lower = theme.lower()
            filtered = [
                item for item in filtered if any(t.lower() == t_lower for t in (item.themes or []))
            ]
        if q:
            q_lower = q.lower().strip()
            filtered = [
                item
                for item in filtered
                if q_lower in item.text.lower()
                or (item.context and q_lower in item.context.lower())
                or any(q_lower in t.lower() for t in (item.themes or []))
            ]

        total = len(filtered)
        page_items = filtered[cursor : cursor + limit]
        next_cursor = str(cursor + limit) if cursor + limit < total else None
        saved_ids = await self._saved_ids(user_id, "quote")

        dtos = [await self._quote_to_dto(item, saved_ids) for item in page_items]
        return CursorPageDTO(items=dtos, next_cursor=next_cursor, total_count=total)

    async def get_quote_detail(
        self, quote_id: str, user_id: str | None = None
    ) -> QuoteDetailDTO:
        quote = await self.session.get(Quote, quote_id)
        if not quote:
            raise NotFoundError("Quote", quote_id)

        saved_ids = await self._saved_ids(user_id, "quote")
        base_dto = await self._quote_to_dto(quote, saved_ids)

        all_quotes = (
            await self.session.scalars(select(Quote).where(Quote.id != quote_id))
        ).all()
        q_themes = set(quote.themes or [])
        related = [
            item for item in all_quotes if q_themes.intersection(set(item.themes or []))
        ][:3]
        related_dtos = [await self._quote_to_dto(item, saved_ids) for item in related]
        return QuoteDetailDTO(**base_dto.model_dump(), related_quotes=related_dtos)

    async def list_talks(
        self,
        *,
        q: str | None = None,
        theme: str | None = None,
        language: str | None = None,
        cursor: int = 0,
        limit: int = 20,
        user_id: str | None = None,
    ) -> CursorPageDTO:
        all_talks = (
            await self.session.scalars(
                select(Talk).order_by(Talk.recorded_on.desc().nulls_last(), Talk.id.desc())
            )
        ).all()
        filtered = list(all_talks)
        if language:
            filtered = [t for t in filtered if t.language == language]
        if theme:
            t_lower = theme.lower()
            filtered = [t for t in filtered if any(x.lower() == t_lower for x in (t.themes or []))]
        if q:
            q_lower = q.lower().strip()
            filtered = [
                t
                for t in filtered
                if q_lower in t.title.lower()
                or (t.summary and q_lower in t.summary.lower())
            ]

        total = len(filtered)
        page_items = filtered[cursor : cursor + limit]
        next_cursor = str(cursor + limit) if cursor + limit < total else None
        saved_ids = await self._saved_ids(user_id, "talk")
        dtos = [await self._talk_to_dto(t, saved_ids) for t in page_items]
        return CursorPageDTO(items=dtos, next_cursor=next_cursor, total_count=total)

    async def get_talk_detail(
        self, talk_id: str, user_id: str | None = None
    ) -> TalkDetailDTO:
        talk = await self.session.get(Talk, talk_id)
        if not talk:
            talk = await self.session.scalar(select(Talk).where(Talk.slug == talk_id))
        if not talk:
            raise NotFoundError("Talk", talk_id)

        saved_ids = await self._saved_ids(user_id, "talk")
        base = await self._talk_to_dto(talk, saved_ids)
        seg_ids = (
            await self.session.scalars(select(Segment.id).where(Segment.talk_id == talk.id))
        ).all()
        related_quotes: list[QuoteDTO] = []
        if seg_ids:
            q_rows = (
                await self.session.scalars(
                    select(Quote).where(Quote.segment_id.in_(seg_ids)).limit(4)
                )
            ).all()
            q_saved = await self._saved_ids(user_id, "quote")
            related_quotes = [await self._quote_to_dto(q, q_saved) for q in q_rows]

        return TalkDetailDTO(**base.model_dump(), related_quotes=related_quotes)

    async def get_talk_segments(self, talk_id: str) -> list[SegmentDTO]:
        talk = await self.session.get(Talk, talk_id)
        if not talk:
            raise NotFoundError("Talk", talk_id)
        rows = (
            await self.session.scalars(
                select(Segment).where(Segment.talk_id == talk_id).order_by(Segment.idx)
            )
        ).all()
        return [
            SegmentDTO(
                id=s.id,
                talk_id=s.talk_id,
                idx=s.idx,
                start_ms=s.start_ms,
                end_ms=s.end_ms,
                text=s.text,
                lang=s.lang,
            )
            for s in rows
        ]

    async def list_works(
        self, *, kind: str | None = None, cursor: int = 0, limit: int = 20
    ) -> CursorPageDTO:
        stmt = select(Work).order_by(Work.year.desc())
        if kind:
            stmt = stmt.where(Work.kind == kind)
        works = (await self.session.scalars(stmt)).all()
        total = len(works)
        page_items = works[cursor : cursor + limit]
        next_cursor = str(cursor + limit) if cursor + limit < total else None

        dtos: list[WorkDTO] = []
        for w in page_items:
            talks = (await self.session.scalars(select(Talk).where(Talk.work_id == w.id))).all()
            dtos.append(
                WorkDTO(
                    id=w.id,
                    slug=w.slug,
                    title=w.title,
                    subtitle=w.subtitle,
                    kind=w.kind,  # type: ignore[arg-type]
                    language=w.language,
                    year=w.year,
                    description=w.description,
                    central_idea_title=w.central_idea_title,
                    central_idea_body=w.central_idea_body,
                    cover_url=w.cover_url,
                    talk_count=len(talks),
                    total_duration_sec=sum(t.duration_sec for t in talks),
                    license_note=w.license_note,
                )
            )
        return CursorPageDTO(items=dtos, next_cursor=next_cursor, total_count=total)

    async def get_work_detail(
        self, slug: str, user_id: str | None = None
    ) -> WorkDetailDTO:
        work = await self.session.scalar(select(Work).where(Work.slug == slug))
        if not work:
            work = await self.session.get(Work, slug)
        if not work:
            raise NotFoundError("Work", slug)

        talks = (
            await self.session.scalars(
                select(Talk).where(Talk.work_id == work.id).order_by(Talk.recorded_on)
            )
        ).all()
        saved_ids = await self._saved_ids(user_id, "talk")
        talk_dtos = [await self._talk_to_dto(t, saved_ids) for t in talks]

        return WorkDetailDTO(
            id=work.id,
            slug=work.slug,
            title=work.title,
            subtitle=work.subtitle,
            kind=work.kind,  # type: ignore[arg-type]
            language=work.language,
            year=work.year,
            description=work.description,
            central_idea_title=work.central_idea_title,
            central_idea_body=work.central_idea_body,
            cover_url=work.cover_url,
            talk_count=len(talk_dtos),
            total_duration_sec=sum(t.duration_sec for t in talks),
            license_note=work.license_note,
            talks=talk_dtos,
        )

    async def get_themes_summary(self) -> list[ThemeSummaryDTO]:
        quotes = (await self.session.scalars(select(Quote))).all()
        talks = (await self.session.scalars(select(Talk))).all()

        results: list[ThemeSummaryDTO] = []
        for theme in CURATED_THEMES:
            slug = theme["slug"]
            q_count = sum(1 for q in quotes if slug in (q.themes or []))
            t_count = sum(1 for t in talks if slug in (t.themes or []))
            results.append(
                ThemeSummaryDTO(
                    slug=slug,
                    label=theme["label"],
                    category=theme["category"],
                    quote_count=q_count,
                    talk_count=t_count,
                )
            )
        return results

    @staticmethod
    def list_meditations() -> list[dict]:
        return MEDITATION_TECHNIQUES

    async def create_content_report(
        self, *, item_type: str, item_id: str, reason: str, details: str | None
    ) -> dict[str, str]:
        report = ContentReport(
            item_type=item_type,
            item_id=item_id,
            reason=reason,
            details=details,
        )
        self.session.add(report)
        await self.session.commit()
        return {"id": report.id, "status": report.status}
