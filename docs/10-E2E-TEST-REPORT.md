# Sattva — Full-Stack End-to-End Test & Audit Report

> **Audit Date:** December 23, 2026  
> **Scope:** `services/api` (:8000) + `services/ai` (:8001) + `apps/web` (:5173)  
> **Test Runner:** `pytest` + Playwright Headless Chromium (`tests/e2e/e2e_full_audit.py`)

---

## 1. Bugs Found & Fixed During the Audit

Running a real browser E2E test against the live stack uncovered **three real issues** that unit tests alone would have missed:

1. **Missing `127.0.0.1` CORS Origins (`services/api` & `services/ai`):**
   - *Symptom:* Opening the web app via `http://127.0.0.1:5173` caused preflight CORS rejections on `POST /api/v1/auth/guest` and `/api/v1/ask`, silently forcing the UI into offline fallback.
   - *Fix:* Added `http://127.0.0.1:5173` and `http://127.0.0.1:3000` to `cors_origins` in both `services/api/app/core/config.py` and `services/ai/app/core/config.py` (and `.env.example` templates).
2. **Concurrent Guest Session Race (`POST /api/v1/auth/guest`):**
   - *Symptom:* Simultaneous guest init calls with the same `device_token` could hit a `UNIQUE` constraint error.
   - *Fix:* Added `IntegrityError` rollback + re-select in `UserService.create_or_get_guest` so guest session creation is 100% idempotent.
3. **Missing Favicon 404 (`apps/web/index.html`):**
   - *Fix:* Added an inline Azure SVG favicon data URI, bringing browser console errors to **0**.

---

## 2. Backend Automated Test Results (`pytest`)

| Service | Tests | Result | Key Coverage |
|---|---|---|---|
| `services/api` | 6 | **6 PASSED** | `/health`, deterministic Quote of the Day, Archive search & theme filter, RFC 7807 `NOT_FOUND_404`, Guest → Save → Meditation Log → Email OTP upgrade, Google OAuth invalid token rejection (`401 AUTH_401`) & verified token login (`GET /api/v1/me`) |
| `services/ai` | 3 | **3 PASSED** | Crisis/medical & prompt-injection guardrails, PII scrubbing, `/health` |

---

## 3. Full-Stack Browser E2E Audit (`tests/e2e/e2e_full_audit.py`)

| # | Check | Status | Verified Behavior |
|---|---|---|---|
| 1 | **Guest Auto-Session & Home** | **PASS** | Guest JWT auto-issued & stored; Home Bento rendered |
| 2 | **Email OTP Login & Sign Out** | **PASS** | Request OTP → verify 6-digit code → persisted across reload → Sign Out resets to guest |
| 3 | **Google OAuth UI & Endpoint** | **PASS** | Button visible, gracefully surfaces missing `VITE_GOOGLE_CLIENT_ID` in dev; backend `POST /api/v1/auth/oauth/google` verified via pytest |
| 4 | **All 12 Navigation Routes** | **PASS** | `/`, `/archive`, `/paths`, `/corpus`, `/meditations`, `/journal`, `/saved`, `/ask`, `/settings`, `/quote/:id`, `/work/:slug`, `/talk/:id` |
| 5 | **Archive Search** | **PASS** | Live search (`"jealousy"`) & `#66B2FF` match highlighting |
| 6 | **Quote Card Studio** | **PASS** | HTML5 Canvas renders 1080×1350 / 1080×1920 Azure cards |
| 7 | **Paths & Journal** | **PASS** | Day completion progress & reflection creation persisted |
| 8 | **Ask Companion SSE** | **PASS** | Live SSE token streaming & cited source chips rendered |
| 9 | **Theme, i18n & Spotlight** | **PASS** | Dark/Light toggle, 7-language live UI switching, `⌘K` Command Spotlight |
| 10 | **Mobile 390×844 Layout** | **PASS** | Floating pill bottom nav & raised Azure FAB visible |

**Browser Health Metrics:** `Console Errors: 0` · `Page Errors: 0` · `HTTP 5xx: 0`

---

## 4. Google OAuth Production Note
- `POST /api/v1/auth/oauth/google` is live and verifies Google ID tokens against `https://oauth2.googleapis.com/tokeninfo` (including `email_verified` and `aud == SATTVA_GOOGLE_CLIENT_ID`).
- To enable 1-click Google Sign-In in production, set `SATTVA_GOOGLE_CLIENT_ID` in `services/api/.env` and `VITE_GOOGLE_CLIENT_ID` in `apps/web/.env`.
