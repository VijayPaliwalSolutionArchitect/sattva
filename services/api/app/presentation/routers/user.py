"""User, Auth, Collections, Saves, Progress & Meditation Log endpoints."""

from __future__ import annotations

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.application.schemas import (
    CollectionDTO,
    CreateCollectionDTO,
    GoogleOAuthDTO,
    GuestAuthRequest,
    MeditationLogDTO,
    OtpRequestDTO,
    OtpVerifyDTO,
    ProgressUpsertDTO,
    SavedItemDTO,
    SaveItemRequestDTO,
    TokenResponseDTO,
    UpdateProfileDTO,
    UserProfileDTO,
)
from app.application.user_service import UserService
from app.core.config import SattvaSettings, get_settings
from app.infrastructure.db.session import get_db
from app.presentation.dependencies import get_current_user_id

router = APIRouter(tags=["User & Saves"])


@router.post("/auth/guest", response_model=TokenResponseDTO)
async def auth_guest(
    body: GuestAuthRequest,
    db: AsyncSession = Depends(get_db),
    settings: SattvaSettings = Depends(get_settings),
) -> TokenResponseDTO:
    return await UserService(db, settings).create_or_get_guest(
        device_token=body.device_token,
        locale=body.locale,
        theme=body.theme,
    )


@router.post("/auth/otp/request")
async def request_otp(
    body: OtpRequestDTO,
    db: AsyncSession = Depends(get_db),
    settings: SattvaSettings = Depends(get_settings),
) -> dict[str, str | None]:
    preview = UserService(db, settings).request_email_otp(body.email)
    return {"status": "sent", "dev_otp_preview": preview}


@router.post("/auth/otp/verify", response_model=TokenResponseDTO)
async def verify_otp(
    body: OtpVerifyDTO,
    db: AsyncSession = Depends(get_db),
    settings: SattvaSettings = Depends(get_settings),
) -> TokenResponseDTO:
    return await UserService(db, settings).verify_email_otp(
        email=body.email,
        code=body.code,
        guest_device_token=body.guest_device_token,
    )


@router.post("/auth/oauth/google", response_model=TokenResponseDTO)
async def oauth_google(
    body: GoogleOAuthDTO,
    db: AsyncSession = Depends(get_db),
    settings: SattvaSettings = Depends(get_settings),
) -> TokenResponseDTO:
    return await UserService(db, settings).verify_google_oauth(
        id_token=body.id_token,
        guest_device_token=body.guest_device_token,
    )


@router.get("/me", response_model=UserProfileDTO)
async def get_me(
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
    settings: SattvaSettings = Depends(get_settings),
) -> UserProfileDTO:
    return await UserService(db, settings).get_profile(user_id)


@router.patch("/me", response_model=UserProfileDTO)
async def update_me(
    body: UpdateProfileDTO,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
    settings: SattvaSettings = Depends(get_settings),
) -> UserProfileDTO:
    return await UserService(db, settings).update_profile(
        user_id,
        display_name=body.display_name,
        locale=body.locale,
        theme=body.theme,
    )


@router.get("/collections", response_model=list[CollectionDTO])
async def list_collections(
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
    settings: SattvaSettings = Depends(get_settings),
) -> list[CollectionDTO]:
    return await UserService(db, settings).list_collections(user_id)


@router.post("/collections", response_model=CollectionDTO, status_code=201)
async def create_collection(
    body: CreateCollectionDTO,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
    settings: SattvaSettings = Depends(get_settings),
) -> CollectionDTO:
    return await UserService(db, settings).create_collection(user_id, body.name)


@router.get("/saved", response_model=list[SavedItemDTO])
async def list_saved(
    collection_id: str | None = Query(default=None),
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
    settings: SattvaSettings = Depends(get_settings),
) -> list[SavedItemDTO]:
    return await UserService(db, settings).list_saved(user_id, collection_id=collection_id)


@router.post("/saved", response_model=SavedItemDTO, status_code=201)
async def save_item(
    body: SaveItemRequestDTO,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
    settings: SattvaSettings = Depends(get_settings),
) -> SavedItemDTO:
    return await UserService(db, settings).save_item(
        user_id,
        item_type=body.item_type,
        item_id=body.item_id,
        collection_id=body.collection_id,
        note=body.note,
    )


@router.delete("/saved/{saved_id}", status_code=204)
async def delete_saved(
    saved_id: str,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
    settings: SattvaSettings = Depends(get_settings),
) -> None:
    await UserService(db, settings).delete_saved(user_id, saved_id)


@router.put("/progress/{item_type}/{item_id}")
async def upsert_progress(
    item_type: str,
    item_id: str,
    body: ProgressUpsertDTO,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
    settings: SattvaSettings = Depends(get_settings),
) -> dict[str, int | str]:
    return await UserService(db, settings).upsert_progress(
        user_id,
        item_type=item_type,
        item_id=item_id,
        position_sec=body.position_sec,
        percent=body.percent,
    )


@router.post("/meditations/{technique_id}/log", status_code=201)
async def log_meditation(
    technique_id: str,
    body: MeditationLogDTO,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
    settings: SattvaSettings = Depends(get_settings),
) -> dict[str, int | str]:
    return await UserService(db, settings).log_meditation(
        user_id,
        technique_id=technique_id,
        duration_sec=body.duration_sec,
    )
