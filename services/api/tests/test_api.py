"""Integration tests for Sattva Core API endpoints and RFC 7807 contracts."""

from __future__ import annotations

import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_health_endpoint(client: AsyncClient) -> None:
    res = await client.get("/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"
    assert body["service"] == "sattva-api"


@pytest.mark.asyncio
async def test_daily_quote_is_deterministic(client: AsyncClient) -> None:
    res1 = await client.get("/api/v1/daily/quote?date=2026-12-22&locale=en")
    res2 = await client.get("/api/v1/daily/quote?date=2026-12-22&locale=en")
    assert res1.status_code == 200
    assert res1.json()["id"] == res2.json()["id"]
    assert res1.json()["attribution"].startswith("OSHO")


@pytest.mark.asyncio
async def test_quotes_search_and_theme_filter(client: AsyncClient) -> None:
    res = await client.get("/api/v1/quotes?q=jealousy")
    assert res.status_code == 200
    data = res.json()
    assert data["total_count"] >= 1
    assert any("jealousy" in q["text"].lower() for q in data["items"])

    themed = await client.get("/api/v1/quotes?theme=love")
    assert themed.status_code == 200
    assert themed.json()["total_count"] >= 1


@pytest.mark.asyncio
async def test_not_found_returns_rfc7807_problem_details(client: AsyncClient) -> None:
    res = await client.get("/api/v1/quotes/non-existent-id")
    assert res.status_code == 404
    assert res.headers["content-type"].startswith("application/problem+json")
    body = res.json()
    assert body["code"] == "NOT_FOUND_404"
    assert body["status"] == 404


@pytest.mark.asyncio
async def test_guest_auth_save_meditation_and_otp_upgrade(client: AsyncClient) -> None:
    # 1. Create guest account
    guest_res = await client.post(
        "/api/v1/auth/guest",
        json={"device_token": "device-test-token-123456", "locale": "en", "theme": "dark"},
    )
    assert guest_res.status_code == 200
    guest_jwt = guest_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {guest_jwt}"}

    # 2. Save a quote
    save_res = await client.post(
        "/api/v1/saved",
        headers=headers,
        json={"item_type": "quote", "item_id": "quote-001", "note": "Morning reflection"},
    )
    assert save_res.status_code == 201
    saved_id = save_res.json()["id"]

    # 3. Verify saved list
    list_res = await client.get("/api/v1/saved", headers=headers)
    assert list_res.status_code == 200
    assert len(list_res.json()) == 1

    # 4. Log meditation & check streak
    med_res = await client.post(
        "/api/v1/meditations/osho-dynamic/log",
        headers=headers,
        json={"duration_sec": 600},
    )
    assert med_res.status_code == 201
    assert med_res.json()["streak_days"] >= 1

    # 5. Upgrade guest to Email OTP
    otp_req = await client.post("/api/v1/auth/otp/request", json={"email": "meera@sattva.app"})
    assert otp_req.status_code == 200
    code = otp_req.json()["dev_otp_preview"]
    assert code is not None

    otp_ver = await client.post(
        "/api/v1/auth/otp/verify",
        json={
            "email": "meera@sattva.app",
            "code": code,
            "guest_device_token": "device-test-token-123456",
        },
    )
    assert otp_ver.status_code == 200
    upgraded_jwt = otp_ver.json()["access_token"]

    # Saved items survived upgrade
    upgraded_saved = await client.get(
        "/api/v1/saved", headers={"Authorization": f"Bearer {upgraded_jwt}"}
    )
    assert upgraded_saved.status_code == 200
    assert any(item["id"] == saved_id for item in upgraded_saved.json())


@pytest.mark.asyncio
async def test_google_oauth_rejects_invalid_and_accepts_verified_token(
    client: AsyncClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    import httpx

    # 1. Invalid token must be rejected cleanly with 401 AUTH_401
    bad_res = await client.post(
        "/api/v1/auth/oauth/google",
        json={"id_token": "invalid-google-token-12345"},
    )
    assert bad_res.status_code == 401
    assert bad_res.json()["code"] == "AUTH_401"

    # 2. Mock Google tokeninfo verification for valid token
    class MockResponse:
        status_code = 200

        @staticmethod
        def json():
            return {
                "email": "arjun@sattva.app",
                "email_verified": "true",
                "name": "Arjun",
                "aud": "",
            }

    orig_get = httpx.AsyncClient.get

    async def mock_get(self, url, *args, **kwargs):
        if "oauth2.googleapis.com" in str(url):
            return MockResponse()
        return await orig_get(self, url, *args, **kwargs)

    monkeypatch.setattr(httpx.AsyncClient, "get", mock_get)

    ok_res = await client.post(
        "/api/v1/auth/oauth/google",
        json={"id_token": "valid-mock-google-id-token-12345"},
    )
    assert ok_res.status_code == 200
    jwt_token = ok_res.json()["access_token"]

    me_res = await client.get("/api/v1/me", headers={"Authorization": f"Bearer {jwt_token}"})
    assert me_res.status_code == 200
    assert me_res.json()["email"] == "arjun@sattva.app"
    assert me_res.json()["auth_provider"] == "google"


@pytest.mark.asyncio
async def test_admin_login_and_overview(client: AsyncClient) -> None:
    bad = await client.post(
        "/api/v1/admin/login",
        json={"email": "admin@sattva.app", "password": "wrong-password"},
    )
    assert bad.status_code == 401

    ok = await client.post(
        "/api/v1/admin/login",
        json={"email": "admin@sattva.app", "password": "SattvaAdmin@2026"},
    )
    assert ok.status_code == 200
    admin_jwt = ok.json()["access_token"]

    ov = await client.get(
        "/api/v1/admin/overview",
        headers={"Authorization": f"Bearer {admin_jwt}"},
    )
    assert ov.status_code == 200
    data = ov.json()
    assert data["counts"]["quotes"] >= 100
    assert "database" in data["infrastructure"]
