
Here is the full roadmap of phases for **Sattva**, building on what is already live and pushed (`v1.0` Foundation + **Phase 1: 7-Language i18n, Quote Card Studio & Reading Room Typography**):

---

### ✅ Completed
- **v1.0 Foundation:** Clean-architecture FastAPI Core API, isolated AI Sidecar (RAG + guardrails + SSE), React + Vite Web App, Expo Mobile App scaffold, PostgreSQL + `pgvector` schema, Docker Compose, VS Code & VPS docs, and 18 E2E screenshots.
- **Phase 1 (Global Polish):** 7-language UI (`en`, `hi`, `es`, `de`, `pt`, `ja`, `fr`), Reading Room typography controls, and the **Quote Card Studio** (`1080×1350` & `1080×1920` PNG generator).

---

### 🔜 Upcoming Phases

#### **Phase 2 — Deep Engagement & Personal Practice**
- **Sattva Paths (7-Day & 21-Day Guided Journeys):** Structured, paywall-free multi-day tracks (*7 Days Beyond Fear*, *14 Days of Heart & Relationships*, *21 Days of Morning Dynamic*) combining one short talk, one quote, and one reflection prompt per day.
- **Private Contemplation Journal:** Local-first / synced private reflections attached to any quote, talk timestamp, or completed meditation session, with Markdown/PDF export.
- **Quote-to-Moment 45s Audio Clips:** Tapping any quote plays the exact 45-second audio excerpt of Osho speaking those words.
- **Ambient Soundscapes in Meditation Studio:** Mixable low-volume background layers (*Himalayan Rain*, *Temple Bell Drone*, *Bamboo Flute*) during reading or silent meditation stages, plus a visual breathing pacer orb.

#### **Phase 3 — Next-Gen AI Sidecar & Cross-Lingual RAG**
- **Cross-Lingual RAG (`BAAI/bge-m3` / Multilingual Embeddings):** Ask in Spanish, German, French, Japanese, Portuguese, or Hindi, retrieve across the full English + Hindi corpus, and receive cited answers in your chosen language.
- **End-to-End Agentic Tool Execution:** Companion can directly execute actions in-app (`search_archive`, `open_talk_at(start_ms)`, `save_to_collection`, `log_meditation_reminder`).
- **Voice-to-Companion (Whisper) & "Compare Perspectives":** Ask questions by voice and compare how Osho speaks on a topic across traditions (*Zen vs. Tantra vs. Sufism vs. Gita*).
- **Automated Nightly RAG Evaluator:** 150-question golden test suite in CI enforcing `>= 85%` retrieval hit@4 and `>= 90%` citation faithfulness.

#### **Phase 4 — Discovery, Live Radio & Social-Lite**
- **Interactive Wisdom Graph ("Constellation of Themes"):** Visual node map connecting all 40 themes (*Love ↔ Trust ↔ Jealousy ↔ Freedom*) to discover talks at the intersection of two themes.
- **Sattva Radio (24/7 Continuous Stream):** One-tap curated ambient + discourse streams (*Morning Awakening*, *Evening Silence*, *Hindi Darshan*) with live talk metadata.
- **Sangha Circles (Opt-In Private Reading Rooms):** Invite 2–10 friends via private link to listen to a series together and share highlights—no public feeds, no follower counts.
- **Real-Time Audio Waveform & Timestamp Bookmarks:** Interactive Azure waveform scrubber with chapter markers and instant timestamp bookmarking.

#### **Phase 5 — Full Corpus Ingestion & Global Ecosystem**
- **Automated 5-Stage Ingestion Pipeline (`services/ingest`):** Scalable Redis-worker pipeline (`Acquire & -16 LUFS Normalize` → `Whisper ASR + Timestamps` → `300–500 Token Chunking + Quote Mining` → `40-Theme Tagging` → `pgvector Embedding + License Gate`) to scale from the pilot corpus to 900+ launch talks and the full 5,000-talk archive.
- **Mobile Parity & Native Polish (`apps/mobile`):** Full player, background/lock-screen meditation bells, `expo-haptics` choreography, offline downloads manager (2 GB cap), and **iOS WidgetKit / Android Glance** daily quote widgets.
- **CarPlay / Android Auto & PWA:** Commute-friendly audio playback and installable desktop/mobile PWA with Workbox offline caching.

---

Would you like to kick off **Phase 2** next (starting with **Sattva Paths**, **Private Reflection Journal**, and **Ambient Soundscapes**)?


>>>>>


Created capture_phase2_screens.py

Typechecking and building the revamped web application with Framer Motion, Spotlight Cards, Command Spotlight, Sattva Paths, Contemplation Journal, and Ambient Soundscapes. Waiting for the build to complete.

Ran capture Phase 2 revamped screenshots

Capturing 4 revamped Phase 2 screenshots (Home Bento, `⌘K` Command Spotlight, Sattva Paths, and Contemplation Journal) into `screens/`. Waiting for the capture script to finish.

Analyzed 19-revamped-home-desktop.png
Analyzed 20-command-spotlight-desktop.png
Analyzed 21-sattva-paths-desktop.png
Analyzed 22-contemplation-journal-desktop.png
Edited nextPhases.md
Edited nextPhases.md
Edited README.md
Ran commit and push Phase 2 to GitHub

**Phase 2 (Total Frontend UI/UX Revamp & Deep Personal Practice)** is complete, verified, captured in `screens/`, documented in [nextPhases.md](file:///c:/Vijay-Projects/001-New-Projects/Sattva/docs/nextPhases.md), and pushed to GitHub (`main` → `abd2003`).

### 1. Roadmap & Phase Tracker (`docs/nextPhases.md`)
- Created [nextPhases.md](file:///c:/Vijay-Projects/001-New-Projects/Sattva/docs/nextPhases.md) tracking **Phase 0 (Done)**, **Phase 1 (Done)**, **Phase 2 (Done)**, and **Phase 3–5 (Up Next / Planned)** so the system and team always know exact status and next deliverables.

### 2. Total Frontend UI/UX Revamp (`apps/web`)
- **Spotlight Bento Primitives (`framer-motion`):** Built [SpotlightCard.tsx](file:///c:/Vijay-Projects/001-New-Projects/Sattva/apps/web/src/components/ui/SpotlightCard.tsx) with GPU-composited (`transform`/`opacity`) staggered reveals, `useReducedMotion()` support, and pointer-tracking Azure `#007FFF` radial spotlight glow.
- **Global Command Spotlight (`⌘K` / `Ctrl+K`):** Built [CommandSpotlight.tsx](file:///c:/Vijay-Projects/001-New-Projects/Sattva/apps/web/src/components/CommandSpotlight.tsx) for instant keyboard search across quotes, talks, meditations, and routes.
- **Revamped Navigation & Home Bento:** Updated [AppShell.tsx](file:///c:/Vijay-Projects/001-New-Projects/Sattva/apps/web/src/components/AppShell.tsx) with Framer Motion `layoutId` active nav pills and [HomePage.tsx](file:///c:/Vijay-Projects/001-New-Projects/Sattva/apps/web/src/pages/HomePage.tsx) with time-of-day dynamic Azure rhythm (*Dawn / Midday / Evening / Night*), Quote-to-Moment playback, and live Paths & Journal bento tiles.

### 3. Phase 2 Features
- **Sattva Paths (`S-17`):** [PathsPage.tsx](file:///c:/Vijay-Projects/001-New-Projects/Sattva/apps/web/src/pages/PathsPage.tsx) (*7 Days Beyond Fear* & *14 Days of Heart & Trust*) with persisted day-by-day completion, progress bars, reflection prompts, and 1-click talk playback.
- **Private Contemplation Journal (`S-20`):** [JournalPage.tsx](file:///c:/Vijay-Projects/001-New-Projects/Sattva/apps/web/src/pages/JournalPage.tsx) with mood/clarity tags (*Stillness*, *Clarity*, *Gratitude*, *Release*), filtering, and **Export Markdown**.
- **Ambient Soundscapes & Breathing Orb:** Built [ambientAudio.ts](file:///c:/Vijay-Projects/001-New-Projects/Sattva/apps/web/src/lib/ambientAudio.ts) (Web Audio API synthesized *Himalayan Rain*, *Temple Drone*, *Bamboo Breath*, and harmonic bells) integrated into [MeditationsPage.tsx](file:///c:/Vijay-Projects/001-New-Projects/Sattva/apps/web/src/pages/MeditationsPage.tsx) with an interactive volume mixer.

### 4. Verification, Screenshots & GitHub Push
- `npm run build:shared`, `npm run typecheck`, and `npm run build:web` all passed with 0 errors.
- Captured 4 new screenshots (`19-revamped-home-desktop.png`, `20-command-spotlight-desktop.png`, `21-sattva-paths-desktop.png`, `22-contemplation-journal-desktop.png`) and updated [screens/README.md](file:///c:/Vijay-Projects/001-New-Projects/Sattva/screens/README.md).
- Committed & pushed (`b0b9069..abd2003  main -> main`) to `https://github.com/VijayPaliwalSolutionArchitect/sattva.git`.



>>>>>>


Here is the realistic timeline once you share VPS, Play Store, and App Store access:

1. **Web + Backend + AI Sidecar Live on VPS:** **2–4 hours**
   - Docker Compose deployment (`PostgreSQL 16 + pgvector`, `Redis`, `services/api`, `services/ai`), Alembic migrations, corpus seeding, Nginx reverse proxy with SSE streaming, and Let's Encrypt SSL.
2. **iOS (TestFlight) & Android (Internal Testing) Builds:** **1–2 days**
   - Bringing `apps/mobile` screens to full API/audio/meditation parity with `apps/web`, configuring App Store Connect / Play Console signing & `eas.json`, and shipping via EAS Build.
3. **Public App Store & Play Store Approval (External Review):**
   - **Apple App Store:** **1–3 days** (Apple review).
   - **Google Play Store:** **1–3 days** for an existing/organization Play Console account (or **14 days** if it is a brand-new personal Play Console account due to Google's mandatory closed-testing rule).

**Summary:** Web & APIs go live **the same day (within hours)**; TestFlight/Internal mobile builds in **1–2 days**; public store availability in **3–7 days** depending on store review.



>>>>>>



Created e2e_full_audit.py
Ran typecheck and build web with auth flows

Implemented Guest auto-session, Email OTP login/upgrade, and Google OAuth verification (`services/api` + `apps/web`), created the full-stack Playwright E2E suite in `tests/e2e/e2e_full_audit.py`, and launched TypeScript typecheck and web build. Waiting for the build to complete.

Ran run backend pytest suites · Exited with code 1
Ran run full-stack Playwright E2E audit · Exited with code 1
Checked task Run full-stack Playwright E2E audit
Edited test_api.py
Ran re-run backend pytest suites

Fixed the Google OAuth mock scope in `test_api.py` (all 6 API tests now pass) and waiting for the full-stack Playwright E2E audit (`e2e_full_audit.py`) to finish.

Checked task Run full-stack Playwright E2E audit

Backend unit & integration tests all passed (`6/6` in `services/api`, `3/3` in `services/ai`). Waiting for the live Playwright browser E2E audit (`e2e_full_audit.py`) to complete.

Edited config.py
Edited .env.example
Edited config.py
Edited .env.example
Ran re-run full-stack Playwright E2E audit

The first E2E run caught a real CORS origin gap (`127.0.0.1:5173` was missing from `cors_origins` in `services/api` and `services/ai`, blocking live auth & API calls when accessed via `127.0.0.1`). I fixed both services and re-launched the full Playwright E2E audit (`e2e_full_audit.py`). Waiting for it to complete.

Edited index.html
Edited user_service.py
Edited user_service.py
Ran rebuild web with favicon fix
Ran run backend pytest suites
Ran run final Playwright E2E audit

Rebuilt `apps/web` with the inline SVG favicon and made `POST /api/v1/auth/guest` idempotent against concurrent requests. Re-running the full Playwright E2E audit (`e2e_full_audit.py`) to confirm 0 console errors.


Created 10-E2E-TEST-REPORT.md
Ran commit and push E2E audit and fixes to GitHub

I completed a full-stack audit across **Core API (`:8000`)**, **AI Sidecar (`:8001`)**, and **Web App (`:5173`)**, implemented the missing **Google OAuth + Account Sign-In UI**, fixed the real bugs caught by the live browser test, and pushed everything to `main` (`30112bb`).

Full report saved at [10-E2E-TEST-REPORT.md](file:///c:/Vijay-Projects/001-New-Projects/Sattva/docs/10-E2E-TEST-REPORT.md) and reusable test script at [e2e_full_audit.py](file:///c:/Vijay-Projects/001-New-Projects/Sattva/tests/e2e/e2e_full_audit.py).

---

### 1. Real Bugs Caught & Fixed During the Audit
1. **Missing `127.0.0.1` CORS Origins (`services/api` & `services/ai`):** Requests from `http://127.0.0.1:5173` were blocked on preflight CORS checks, which would silently break Guest/OTP/Google login and AI streaming locally. Fixed in [services/api/app/core/config.py](file:///c:/Vijay-Projects/001-New-Projects/Sattva/services/api/app/core/config.py) and [services/ai/app/core/config.py](file:///c:/Vijay-Projects/001-New-Projects/Sattva/services/ai/app/core/config.py).
2. **Missing Google OAuth Endpoint & Sign-In UI:** Added `POST /api/v1/auth/oauth/google` in [user.py](file:///c:/Vijay-Projects/001-New-Projects/Sattva/services/api/app/presentation/routers/user.py) + [AccountAuthModal.tsx](file:///c:/Vijay-Projects/001-New-Projects/Sattva/apps/web/src/components/AccountAuthModal.tsx) wired into [SettingsPage.tsx](file:///c:/Vijay-Projects/001-New-Projects/Sattva/apps/web/src/pages/SettingsPage.tsx) and auto-guest initialization in [App.tsx](file:///c:/Vijay-Projects/001-New-Projects/Sattva/apps/web/src/App.tsx).
3. **Concurrent Guest Session Race (`POST /api/v1/auth/guest`):** Made `create_or_get_guest` in [user_service.py](file:///c:/Vijay-Projects/001-New-Projects/Sattva/services/api/app/application/user_service.py) idempotent on `IntegrityError`.
4. **Missing Favicon 404:** Added inline Azure SVG favicon in [index.html](file:///c:/Vijay-Projects/001-New-Projects/Sattva/apps/web/index.html).

---

### 2. Automated Test & Browser E2E Results

- **Core API (`services/api` `pytest -v`):** **6/6 PASSED** (health, deterministic Quote of the Day, Archive search/theme filter, RFC 7807 `NOT_FOUND_404`, Guest → Save → Meditation Log → Email OTP upgrade, Google OAuth invalid token `401 AUTH_401` + verified token login).
- **AI Sidecar (`services/ai` `pytest -v`):** **3/3 PASSED** (crisis/medical & prompt-injection guardrails, PII scrubbing, health).
- **Live Playwright E2E Audit (`e2e_full_audit.py`):** **10/10 PASSED** with **0 Console Errors · 0 Page Errors · 0 HTTP 5xx**:
  1. Guest Auto-Session & Home Bento
  2. Email OTP Login, Reload Persistence & Sign Out
  3. Google OAuth UI Check
  4. All 12 Navigation Routes (`/`, `/archive`, `/paths`, `/corpus`, `/meditations`, `/journal`, `/saved`, `/ask`, `/settings`, `/quote/:id`, `/work/:slug`, `/talk/:id`)
  5. Archive Live Search & Highlighting
  6. Quote Card Studio Canvas
  7. Sattva Paths & Contemplation Journal Persistence
  8. Ask Companion SSE Streaming & Cited Sources
  9. Theme (`dark`/`light`), 7-Language i18n & `⌘K` Command Spotlight
  10. Mobile `390×844` Floating Pill Nav & Center FAB

> **Google Login Production Note:** Set `SATTVA_GOOGLE_CLIENT_ID` in `services/api/.env` and `VITE_GOOGLE_CLIENT_ID` in `apps/web/.env` when deploying to enable live Google Sign-In.