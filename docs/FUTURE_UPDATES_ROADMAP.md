# Sattva — Future Updates & Production Roadmap

**Taxonomy:** `docs/FUTURE_UPDATES_ROADMAP.md`  
**Last Updated:** `2026-12-25T07:20:00+05:30`  
**Current Baseline:** React + Vite + Tailwind CSS (Azure Dark & Warm Espresso-Amber Light themes, standalone offline corpus + FastAPI/PostgreSQL backend)

---

## 1. Completed Baseline (Verified)
- **Navigation & Dual Theme**: Desktop top bar + responsive 375px mobile hamburger menu drawer + floating bottom pill; Dark (Azure) and Light/Amber (`#0f0b0a` / `#ff8a3d` / `#ffb547`) themes.
- **Audio Player & Controls**: Persistent bottom mini-player with interactive `<input type="range">` seek scrubber, `-15s` / `+30s` skip buttons, playback speed (`0.75x–2.0x`), and expanded synced transcript/chapter sheet.
- **Offline-First Guest Experience**: Instant access to Daily Quote, Archive search, Corpus, Meditations, Journal, Saved collections, and Ask Companion via `fallbackCorpus.ts` when backend DB/Docker is offline.

---

## 2. Phase Next-A: Backend & Streaming Audio Activation
1. **Docker / FastAPI + PostgreSQL Startup**:
   - Run `docker-compose.yml` so `/api/v1/*` endpoints replace offline fallback data with live database persistence, cross-device bookmarks, and practice streaks.
2. **CDN Audio & Media Session API**:
   - Stream full-length MP3/HLS discourse audio with lock-screen Media Session metadata, artwork, and sleep-timer fade-out.

---

## 3. Phase Next-B: AI Companion, Radio & Wisdom Graph
1. **Live Streaming RAG Companion (`/ask`)**:
   - Connect `AskPage` to pgvector + LLM streaming with verified talk/year/timestamp citations and strict out-of-scope guardrails.
2. **24/7 Contemplative Radio & Wisdom Graph**:
   - Expand `RadioPage` (continuous curated discourse stream) and `WisdomGraphPage` (interactive concept/theme network across Osho's works).
3. **Multilingual Corpus Expansion**:
   - Full Hindi + English side-by-side transcripts and audio language switching.
