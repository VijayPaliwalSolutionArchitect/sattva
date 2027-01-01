"""End-to-end tests for Admin authentication, multi-format ingestion, and CRUD."""

from __future__ import annotations

import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_admin_login_and_overview(client: AsyncClient) -> None:
    bad = await client.post(
        "/api/v1/admin/login",
        json={"email": "admin@sattva.app", "password": "wrong-password"},
    )
    assert bad.status_code == 401

    login = await client.post(
        "/api/v1/admin/login",
        json={"email": "admin@sattva.app", "password": "SattvaAdmin@2026"},
    )
    assert login.status_code == 200
    token = login.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    ov = await client.get("/api/v1/admin/overview", headers=headers)
    assert ov.status_code == 200
    data = ov.json()
    assert data["counts"]["works"] >= 5
    assert data["counts"]["quotes"] >= 100


@pytest.mark.asyncio
async def test_admin_ingest_text_srt_and_crud(client: AsyncClient) -> None:
    login = await client.post(
        "/api/v1/admin/login",
        json={"email": "admin@sattva.app", "password": "SattvaAdmin@2026"},
    )
    headers = {"Authorization": f"Bearer {login.json()['access_token']}"}

    # 1. Text ingestion -> creates talk + segments + auto-extracted quotes
    txt_res = await client.post(
        "/api/v1/admin/ingest/text",
        headers=headers,
        json={
            "content": (
                "Meditation is not concentration. Meditation is simply being aware of the "
                "silent sky behind all passing clouds of thought."
            ),
            "format": "txt",
            "work_title": "E2E Test Series",
            "talk_title": "The Silent Sky E2E",
            "language": "en",
            "themes": ["meditation", "silence"],
            "extract_quotes": True,
        },
    )
    assert txt_res.status_code == 200
    job = txt_res.json()
    assert job["talks_created"] == 1
    assert job["segments_created"] >= 1
    talk_id = job["talk_id"]

    # 2. Verify ingested talk is immediately searchable via public search/detail
    detail = await client.get(f"/api/v1/talks/{talk_id}")
    assert detail.status_code == 200
    assert detail.json()["title"] == "The Silent Sky E2E"

    segs = await client.get(f"/api/v1/talks/{talk_id}/segments")
    assert segs.status_code == 200
    assert len(segs.json()) >= 1

    # 3. SRT subtitle ingestion
    srt_res = await client.post(
        "/api/v1/admin/ingest/text",
        headers=headers,
        json={
            "content": "1\n00:00:01,000 --> 00:00:05,000\nAwareness is the flame of life.\n",
            "format": "srt",
            "talk_title": "SRT Test Talk",
        },
    )
    assert srt_res.status_code == 200
    assert srt_res.json()["segments_created"] == 1

    # 4. Admin CRUD: Update & Delete the created talk
    upd = await client.patch(
        f"/api/v1/admin/talks/{talk_id}",
        headers=headers,
        json={
            "title": "The Silent Sky Updated",
            "language": "en",
            "duration_sec": 600,
            "themes": ["silence"],
        },
    )
    assert upd.status_code == 200
    assert upd.json()["title"] == "The Silent Sky Updated"

    dele = await client.delete(f"/api/v1/admin/talks/{talk_id}", headers=headers)
    assert dele.status_code == 200


@pytest.mark.asyncio
async def test_media_upload_public_availability_and_user_auth(client: AsyncClient) -> None:
    # 1. Guest/Viewer auth + /me profile verification
    guest = await client.post(
        "/api/v1/auth/guest",
        json={"device_token": "e2e-device-token-001", "locale": "en", "theme": "dark"},
    )
    assert guest.status_code == 200
    user_token = guest.json()["access_token"]
    me = await client.get("/api/v1/me", headers={"Authorization": f"Bearer {user_token}"})
    assert me.status_code == 200

    # 2. Admin uploads an MP3 audio file -> becomes immediately available on public /talks
    login = await client.post(
        "/api/v1/admin/login",
        json={"email": "admin@sattva.app", "password": "SattvaAdmin@2026"},
    )
    admin_headers = {"Authorization": f"Bearer {login.json()['access_token']}"}
    upload = await client.post(
        "/api/v1/admin/ingest/file",
        headers=admin_headers,
        files={"file": ("e2e_discourse.mp3", b"ID3-TEST-AUDIO-BYTES", "audio/mpeg")},
        data={
            "work_title": "Uploaded Audio Series",
            "talk_title": "E2E Uploaded Audio Talk",
            "language": "en",
            "kind": "series",
            "themes": "meditation,audio",
            "storage_target": "local",
        },
    )
    assert upload.status_code == 200
    talk_id = upload.json()["talk_id"]
    assert talk_id

    public_talk = await client.get(f"/api/v1/talks/{talk_id}")
    assert public_talk.status_code == 200
    assert public_talk.json()["title"] == "E2E Uploaded Audio Talk"
    assert public_talk.json()["audio_url"].startswith("/uploads/media/")

    # 3. Non-admin user cannot access admin routes
    forbidden = await client.get(
        "/api/v1/admin/overview", headers={"Authorization": f"Bearer {user_token}"}
    )
    assert forbidden.status_code == 401

    # 4. Refresh token rotation & DPDP export + erasure
    refresh_token = guest.json()["refresh_token"]
    refreshed = await client.post("/api/v1/auth/refresh", json={"refresh_token": refresh_token})
    assert refreshed.status_code == 200
    new_access = refreshed.json()["access_token"]

    exported = await client.get(
        "/api/v1/me/export", headers={"Authorization": f"Bearer {new_access}"}
    )
    assert exported.status_code == 200
    assert "profile" in exported.json()

    deleted = await client.delete(
        "/api/v1/me", headers={"Authorization": f"Bearer {new_access}"}
    )
    assert deleted.status_code == 204
