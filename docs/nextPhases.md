# Sattva — Master Phase Roadmap & Execution Tracker

> **Last Updated:** December 23, 2026  
> **Repository:** `https://github.com/VijayPaliwalSolutionArchitect/sattva.git`  
> **Purpose:** Single source of truth for what is completed, what is currently in progress, and what comes next so development can resume seamlessly at any time.

---

## Status Legend
- **DONE** — Implemented, verified (tests/typecheck/build), screens captured, and pushed to `main`.
- **IN PROGRESS** — Currently under active development.
- **NEXT** — Queued immediately after the active phase.
- **PLANNED** — Scoped for upcoming milestones.

---

## Phase 0 — Core v1.0 Foundation (`DONE`)
- **Backend (`services/api`):** Clean-architecture FastAPI service, SQLAlchemy 2.0 async ORM, Alembic migrations, deterministic seeded corpus, Guest + Email OTP + JWT auth, RFC 7807 `ProblemDetails`, pytest suite.
- **AI Sidecar (`services/ai`):** Isolated RAG FastAPI service, crisis/medical & prompt-injection guardrails, PII scrubbing, SSE streaming, offline grounded fallback, pytest suite.
- **Clients (`apps/web`, `apps/mobile`, `packages/shared`):** Shared Azure `#007FFF` design tokens, 40-theme taxonomy, 10 active meditations, React + Vite web app, Expo Router mobile scaffold.
- **Docs & DevOps:** `docs/01..09`, `.vscode/` debug & workspace config, `docker-compose.yml`, GitHub Actions CI, 15 E2E screenshots.

---

## Phase 1 — International i18n Foundation & Quote Card Studio (`DONE`)
- **7-Language UI Foundation (`@sattva/shared` + `apps/web`):** Typed dictionaries for **English (`en`), Hindi (`hi`), Spanish (`es`), German (`de`), Portuguese (`pt`), Japanese (`ja`), and French (`fr`)**, Devanagari & Japanese web fonts, and 7-language Settings selector.
- **Quote Card Studio (`S-18`):** HTML5 Canvas PNG exporter (`1080×1350` Post & `1080×1920` Story) with 4 Azure editorial templates (*Azure Gradient*, *Midnight Ink*, *Mist Light*, *Deep Royal*).
- **Reading Room Typography Controls:** Font size (`sm/md/lg/xl`) and line-height (`compact/editorial/airy`) popover persisted in store.

---

## Phase 2 — Total UI/UX Revamp & Deep Personal Practice (`DONE`)
- **Total Frontend UI/UX Revamp (`apps/web`):**
  - **Framer Motion Choreography:** GPU-composited (`transform`/`opacity`) staggered bento reveals, shared `layoutId` active nav indicators, smooth modal transitions, and full `prefers-reduced-motion` compliance.
  - **Spotlight Bento Cards (`SpotlightCard`):** Pointer-tracking radial Azure `#007FFF` spotlight border and surface glow.
  - **Global Command Spotlight (`⌘K` / `Ctrl+K`):** Instant keyboard-first search across quotes, talks, themes, meditations, and routes.
  - **Dynamic Time-of-Day Azure Rhythm:** Dawn, Day, Evening, and Night hero atmosphere.
- **Sattva Paths (`S-17`):** Curated 7-day, 14-day, and 21-day guided journeys (*Beyond Fear*, *Heart & Relationships*, *Morning Dynamic*) with progress rings and daily prompts.
- **Private Contemplation Journal (`S-20`):** Local-first private reflections with mood/clarity tags (*Stillness*, *Clarity*, *Gratitude*, *Release*), quote/talk links, and Markdown export.
- **Ambient Soundscapes & Breathing Pacer (`MeditationsPage`):** Mixable Web Audio API synthesized soundscapes (*Himalayan Rain*, *Temple Bell Drone*, *Bamboo Flute*) + breathing pacer orb during active sessions.
- **Quote-to-Moment Deep Audio:** Instant playback of the source talk at the exact `start_ms` timestamp.

---

## Phase 3 — Next-Gen AI Sidecar & Cross-Lingual RAG (`IN PROGRESS / UP NEXT`)
- **Cross-Lingual RAG:** Multilingual embeddings (`BAAI/bge-m3` or `text-embedding-3-large`) so users can ask in any of the 7 languages and retrieve across the full English + Hindi corpus with localized answers and original talk citations.
- **End-to-End Agentic Tool Execution:** Companion directly invokes `search_archive`, `open_talk_at(start_ms)`, `save_to_collection`, and `log_meditation_reminder` via tool calls.
- **Voice-to-Companion (Whisper) & "Compare Perspectives":** Voice input and side-by-side comparison across traditions (*Zen vs. Tantra vs. Sufism vs. Gita*).
- **Automated Nightly RAG Evaluator:** 150-question golden eval suite in CI enforcing `>= 85%` retrieval hit@4 and `>= 90%` citation faithfulness.

---

## Phase 4 — Discovery, Live Radio & Sangha Circles (`PLANNED`)
- **Interactive Wisdom Graph ("Constellation of Themes") (`S-19`):** Visual force/node graph connecting all 40 themes to explore multi-theme intersections.
- **Sattva Radio (`S-21`):** 24/7 continuous curated discourse + ambient streams (*Morning Awakening*, *Evening Silence*, *Hindi Darshan*).
- **Sangha Circles:** Opt-in private 2–10 person listening circles for shared series study without public feeds or vanity metrics.
- **Real-Time Audio Waveform & Timestamp Bookmarks:** Interactive Azure waveform scrubber with chapter markers.

---

## Phase 5 — Full Corpus Ingestion & Global Ecosystem (`PLANNED`)
- **5-Stage Ingestion Worker (`services/ingest`):** Redis-backed pipeline (`Acquire & -16 LUFS Normalize` → `Whisper ASR` → `300–500 Token Chunking` → `40-Theme Tagging` → `pgvector Embedding + License Gate`) scaling to 900+ launch talks and the full 5,000-talk archive.
- **Mobile Parity & Native Polish (`apps/mobile`):** `expo-av` background playback + lock-screen bells, `expo-haptics` choreography, offline downloads manager (`S-22`), and **iOS WidgetKit / Android Glance** daily quote widgets.
- **CarPlay / Android Auto & PWA:** Commute-friendly audio playback and installable offline Workbox PWA.
