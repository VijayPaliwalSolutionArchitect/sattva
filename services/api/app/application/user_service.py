"""User application service: Guest & OTP auth, Saves, Collections, Progress & Streaks."""

from __future__ import annotations

import hmac
from datetime import UTC, date, datetime, timedelta

from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.application.content_service import ContentService
from app.application.schemas import (
    CollectionDTO,
    SavedItemDTO,
    TokenResponseDTO,
    UserProfileDTO,
)
from app.core.config import SattvaSettings
from app.core.exceptions import ConflictError, NotFoundError, RateLimitError, UnauthorizedError
from app.core.security import create_token_pair, generate_otp_code, hash_otp_code
from app.infrastructure.db.models import (
    Collection,
    MeditationSession,
    Progress,
    Quote,
    SavedItem,
    Talk,
    User,
)

# In-memory OTP challenge store for dev/single-instance fallback;
# tuple: (digest, expires_at, send_count, failed_attempts)
_OTP_STORE: dict[str, tuple[str, datetime, int, int]] = {}
_MAX_OTP_ATTEMPTS = 5


class UserService:
    """Manages guest-first accounts, OTP upgrades, collections, saves, and meditation logs."""

    def __init__(self, session: AsyncSession, settings: SattvaSettings) -> None:
        self.session = session
        self.settings = settings

    async def _merge_guest_into_user(self, guest_user: User, target_user: User) -> None:
        """Reassign a guest account's collections and saves into an existing authenticated user."""
        if guest_user.id == target_user.id:
            return
        target_col = await self._ensure_default_collection(target_user.id)
        guest_cols = list(
            await self.session.scalars(
                select(Collection).where(Collection.user_id == guest_user.id)
            )
        )
        for col in guest_cols:
            if col.name.lower() == "kept":
                guest_saves = list(
                    await self.session.scalars(
                        select(SavedItem).where(
                            SavedItem.user_id == guest_user.id,
                            SavedItem.collection_id == col.id,
                        )
                    )
                )
                for item in guest_saves:
                    exists = await self.session.scalar(
                        select(SavedItem.id).where(
                            SavedItem.user_id == target_user.id,
                            SavedItem.item_type == item.item_type,
                            SavedItem.item_id == item.item_id,
                        )
                    )
                    if exists:
                        await self.session.delete(item)
                    else:
                        item.user_id = target_user.id
                        item.collection_id = target_col.id
            else:
                col.user_id = target_user.id
                col_saves = list(
                    await self.session.scalars(
                        select(SavedItem).where(SavedItem.collection_id == col.id)
                    )
                )
                for item in col_saves:
                    item.user_id = target_user.id
        guest_user.device_token = None

    async def _ensure_default_collection(self, user_id: str) -> Collection:
        existing = await self.session.scalar(
            select(Collection).where(Collection.user_id == user_id).order_by(Collection.position)
        )
        if existing:
            return existing
        default_col = Collection(user_id=user_id, name="Kept", position=0)
        self.session.add(default_col)
        await self.session.flush()
        return default_col

    async def create_or_get_guest(
        self, *, device_token: str, locale: str = "en", theme: str = "dark"
    ) -> TokenResponseDTO:
        user = await self.session.scalar(
            select(User).where(User.device_token == device_token)
        )
        if not user:
            try:
                user = User(
                    device_token=device_token,
                    auth_provider="guest",
                    display_name="Seeker",
                    locale=locale,
                    theme=theme,
                )
                self.session.add(user)
                await self.session.flush()
                await self._ensure_default_collection(user.id)
                await self.session.commit()
            except IntegrityError:
                await self.session.rollback()
                user = await self.session.scalar(
                    select(User).where(User.device_token == device_token)
                )
                if not user:
                    raise

        tokens = create_token_pair(user.id, self.settings)
        return TokenResponseDTO(**tokens)

    async def verify_google_oauth(
        self, *, id_token: str, guest_device_token: str | None = None
    ) -> TokenResponseDTO:
        """Verify a Google ID token via Google's tokeninfo endpoint and issue Sattva JWTs.

        Upgrades an existing guest account if guest_device_token is supplied.
        """
        if not self.settings.enable_oauth:
            raise UnauthorizedError("OAuth login is disabled.")

        import httpx

        try:
            async with httpx.AsyncClient(timeout=8.0) as client:
                resp = await client.get(
                    "https://oauth2.googleapis.com/tokeninfo",
                    params={"id_token": id_token},
                )
        except Exception as exc:
            raise UnauthorizedError("Could not reach Google authentication service.") from exc

        if resp.status_code != 200:
            raise UnauthorizedError("Invalid or expired Google credential.")

        info = resp.json()
        email = str(info.get("email") or "").strip().lower()
        email_verified = str(info.get("email_verified")).lower() == "true"
        aud = str(info.get("aud") or "")

        if not email or not email_verified:
            raise UnauthorizedError("Google account email is not verified.")
        if self.settings.env == "production" and not self.settings.google_client_id:
            raise UnauthorizedError("Google OAuth client ID is not configured in production.")
        if self.settings.google_client_id and aud != self.settings.google_client_id:
            raise UnauthorizedError("Google token audience mismatch.")

        display_name = str(info.get("name") or email.split("@")[0].title())

        user = await self.session.scalar(select(User).where(User.email == email))
        if not user:
            guest_user = None
            if guest_device_token:
                guest_user = await self.session.scalar(
                    select(User).where(
                        User.device_token == guest_device_token,
                        User.auth_provider == "guest",
                    )
                )
            if guest_user:
                guest_user.email = email
                guest_user.display_name = display_name
                guest_user.auth_provider = "google"
                user = guest_user
            else:
                user = User(
                    email=email,
                    display_name=display_name,
                    auth_provider="google",
                )
                self.session.add(user)
                await self.session.flush()
                await self._ensure_default_collection(user.id)
            await self.session.commit()
        elif guest_device_token:
            guest_user = await self.session.scalar(
                select(User).where(
                    User.device_token == guest_device_token,
                    User.auth_provider == "guest",
                )
            )
            if guest_user:
                await self._merge_guest_into_user(guest_user, user)
                await self.session.commit()

        tokens = create_token_pair(user.id, self.settings)
        return TokenResponseDTO(**tokens)

    def request_email_otp(self, email: str) -> str | None:
        normalized = email.strip().lower()
        now = datetime.now(UTC)
        existing = _OTP_STORE.get(normalized)
        count = 0
        if existing and existing[1] > now:
            count = existing[2]
            if count >= self.settings.otp_max_requests_per_hour:
                raise RateLimitError("Too many OTP requests for this email. Try again later.")

        code = generate_otp_code(6)
        digest = hash_otp_code(normalized, code, self.settings.jwt_secret)
        expires_at = now + timedelta(seconds=self.settings.otp_ttl_sec)
        _OTP_STORE[normalized] = (digest, expires_at, count + 1, 0)

        # In development mode, return OTP preview so local testing needs no SMTP server
        return code if self.settings.env == "development" else None

    async def verify_email_otp(
        self, *, email: str, code: str, guest_device_token: str | None = None
    ) -> TokenResponseDTO:
        normalized = email.strip().lower()
        record = _OTP_STORE.get(normalized)
        if not record:
            raise UnauthorizedError("No active verification code found for this email.")

        digest, expires_at, send_count, failed_attempts = record
        if datetime.now(UTC) > expires_at:
            _OTP_STORE.pop(normalized, None)
            raise UnauthorizedError("Verification code has expired.")

        candidate = hash_otp_code(normalized, code, self.settings.jwt_secret)
        if not hmac.compare_digest(candidate, digest):
            next_attempts = failed_attempts + 1
            if next_attempts >= _MAX_OTP_ATTEMPTS:
                _OTP_STORE.pop(normalized, None)
                raise RateLimitError("Too many invalid attempts. Please request a new code.")
            _OTP_STORE[normalized] = (digest, expires_at, send_count, next_attempts)
            raise UnauthorizedError("Invalid verification code.")

        _OTP_STORE.pop(normalized, None)

        user = await self.session.scalar(select(User).where(User.email == normalized))
        if not user:
            guest_user = None
            if guest_device_token:
                guest_user = await self.session.scalar(
                    select(User).where(
                        User.device_token == guest_device_token,
                        User.auth_provider == "guest",
                    )
                )
            if guest_user:
                guest_user.email = normalized
                guest_user.auth_provider = "email_otp"
                user = guest_user
            else:
                user = User(
                    email=normalized,
                    display_name=normalized.split("@")[0].title(),
                    auth_provider="email_otp",
                )
                self.session.add(user)
                await self.session.flush()
                await self._ensure_default_collection(user.id)
            await self.session.commit()
        elif guest_device_token:
            guest_user = await self.session.scalar(
                select(User).where(
                    User.device_token == guest_device_token,
                    User.auth_provider == "guest",
                )
            )
            if guest_user:
                await self._merge_guest_into_user(guest_user, user)
                await self.session.commit()

        tokens = create_token_pair(user.id, self.settings)
        return TokenResponseDTO(**tokens)

    async def get_profile(self, user_id: str) -> UserProfileDTO:
        user = await self.session.get(User, user_id)
        if not user:
            raise NotFoundError("User", user_id)

        sessions = (
            await self.session.scalars(
                select(MeditationSession)
                .where(MeditationSession.user_id == user_id)
                .order_by(MeditationSession.completed_at.desc())
            )
        ).all()

        streak = self._compute_streak([s.completed_at.date() for s in sessions])
        total_min = sum(s.duration_sec for s in sessions) // 60

        return UserProfileDTO(
            id=user.id,
            email=user.email,
            display_name=user.display_name,
            auth_provider=user.auth_provider,
            locale=user.locale,
            theme=user.theme,
            streak_days=streak,
            total_meditation_minutes=total_min,
        )

    @staticmethod
    def _compute_streak(dates: list[date]) -> int:
        if not dates:
            return 0
        unique_days = sorted(set(dates), reverse=True)
        today = datetime.now(UTC).date()
        if unique_days[0] < today - timedelta(days=1):
            return 0
        streak = 1
        for i in range(1, len(unique_days)):
            if unique_days[i - 1] - unique_days[i] == timedelta(days=1):
                streak += 1
            else:
                break
        return streak

    async def update_profile(
        self,
        user_id: str,
        *,
        display_name: str | None = None,
        locale: str | None = None,
        theme: str | None = None,
    ) -> UserProfileDTO:
        user = await self.session.get(User, user_id)
        if not user:
            raise NotFoundError("User", user_id)
        if display_name is not None:
            user.display_name = display_name
        if locale is not None:
            user.locale = locale
        if theme is not None:
            user.theme = theme
        await self.session.commit()
        return await self.get_profile(user_id)

    async def list_collections(self, user_id: str) -> list[CollectionDTO]:
        await self._ensure_default_collection(user_id)
        await self.session.commit()
        cols = (
            await self.session.scalars(
                select(Collection).where(Collection.user_id == user_id).order_by(Collection.position)
            )
        ).all()
        result: list[CollectionDTO] = []
        for col in cols:
            count = await self.session.scalar(
                select(func.count(SavedItem.id)).where(SavedItem.collection_id == col.id)
            )
            result.append(
                CollectionDTO(
                    id=col.id, name=col.name, position=col.position, item_count=count or 0
                )
            )
        return result

    async def create_collection(self, user_id: str, name: str) -> CollectionDTO:
        count = await self.session.scalar(
            select(func.count(Collection.id)).where(Collection.user_id == user_id)
        )
        if (count or 0) >= self.settings.max_collections_per_user:
            raise ConflictError(
                f"Maximum of {self.settings.max_collections_per_user} collections reached."
            )
        col = Collection(user_id=user_id, name=name.strip(), position=(count or 0))
        self.session.add(col)
        await self.session.commit()
        return CollectionDTO(id=col.id, name=col.name, position=col.position, item_count=0)

    async def list_saved(
        self, user_id: str, *, collection_id: str | None = None
    ) -> list[SavedItemDTO]:
        stmt = (
            select(SavedItem)
            .where(SavedItem.user_id == user_id)
            .order_by(SavedItem.created_at.desc())
        )
        if collection_id:
            stmt = stmt.where(SavedItem.collection_id == collection_id)
        items = (await self.session.scalars(stmt)).all()

        content_svc = ContentService(self.session)
        results: list[SavedItemDTO] = []
        for item in items:
            quote_dto = None
            talk_dto = None
            if item.item_type == "quote":
                q = await self.session.get(Quote, item.item_id)
                if q:
                    quote_dto = await content_svc._quote_to_dto(q, {q.id})
            elif item.item_type == "talk":
                t = await self.session.get(Talk, item.item_id)
                if t:
                    talk_dto = await content_svc._talk_to_dto(t, {t.id})
            results.append(
                SavedItemDTO(
                    id=item.id,
                    item_type=item.item_type,
                    item_id=item.item_id,
                    collection_id=item.collection_id,
                    note=item.note,
                    created_at=item.created_at,
                    quote=quote_dto,
                    talk=talk_dto,
                )
            )
        return results

    async def save_item(
        self,
        user_id: str,
        *,
        item_type: str,
        item_id: str,
        collection_id: str | None = None,
        note: str | None = None,
    ) -> SavedItemDTO:
        existing = await self.session.scalar(
            select(SavedItem).where(
                SavedItem.user_id == user_id,
                SavedItem.item_type == item_type,
                SavedItem.item_id == item_id,
            )
        )
        if existing:
            if collection_id is not None:
                existing.collection_id = collection_id
            if note is not None:
                existing.note = note
            await self.session.commit()
            saved = existing
        else:
            default_col = await self._ensure_default_collection(user_id)
            saved = SavedItem(
                user_id=user_id,
                item_type=item_type,
                item_id=item_id,
                collection_id=collection_id or default_col.id,
                note=note,
            )
            self.session.add(saved)
            await self.session.commit()

        all_saved = await self.list_saved(user_id)
        for dto in all_saved:
            if dto.id == saved.id:
                return dto
        raise NotFoundError("SavedItem", saved.id)

    async def delete_saved(self, user_id: str, saved_or_item_id: str) -> None:
        item = await self.session.scalar(
            select(SavedItem).where(
                SavedItem.user_id == user_id,
                (SavedItem.id == saved_or_item_id) | (SavedItem.item_id == saved_or_item_id),
            )
        )
        if not item:
            raise NotFoundError("SavedItem", saved_or_item_id)
        await self.session.delete(item)
        await self.session.commit()

    async def upsert_progress(
        self, user_id: str, *, item_type: str, item_id: str, position_sec: int, percent: int
    ) -> dict[str, int | str]:
        prog = await self.session.get(Progress, (user_id, item_type, item_id))
        if prog:
            prog.position_sec = position_sec
            prog.percent = percent
        else:
            prog = Progress(
                user_id=user_id,
                item_type=item_type,
                item_id=item_id,
                position_sec=position_sec,
                percent=percent,
            )
            self.session.add(prog)
        await self.session.commit()
        return {
            "item_type": item_type,
            "item_id": item_id,
            "position_sec": position_sec,
            "percent": percent,
        }

    async def log_meditation(
        self, user_id: str, *, technique_id: str, duration_sec: int
    ) -> dict[str, int | str]:
        entry = MeditationSession(
            user_id=user_id,
            technique_id=technique_id,
            duration_sec=duration_sec,
        )
        self.session.add(entry)
        await self.session.commit()
        profile = await self.get_profile(user_id)
        return {
            "session_id": entry.id,
            "technique_id": technique_id,
            "streak_days": profile.streak_days,
        }
