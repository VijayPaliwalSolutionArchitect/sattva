# Sattva — Comprehensive QA & Feature Testing Checklist

**Target URL:** `http://localhost:5173`
**Started:** `2026-12-23T20:32:00+05:30`
**Latest Verification:** `2026-12-23T20:34:00+05:30`

---

## Global UI, Navigation & "AI-Build" Sanity Checks
- [x] **Header & Mobile Navigation** (`2026-12-23T20:34:00+05:30`):
  - [x] Desktop top navbar links all route to valid pages (`9/9` routes return HTTP `200` with rendered headings and `pageErrors: []`).
  - [x] Mobile Viewport (375×812): Hamburger menu button (`Open main menu`) renders clearly (`hasMobileMenu: true`), opens smoothly on tap (`mobileMenuOpens: true`), displays all 7 main routes + Search + Settings, and closes on route selection.
  - [x] No horizontal scrollbars on mobile viewports (`mobileOverflow: false` across `/`, `/archive`, `/corpus`, `/meditations`, `/saved`, `/ask`).
- [x] **Buttons, Forms & Mutations** (`2026-12-23T20:34:00+05:30`):
  - [x] Guest-first offline fallback (`fallbackCorpus.ts`) ensures all pages, audio player, search, and collections work smoothly even with DB/Docker offline.

---

## Part 2: Sattva — Feature & Functionality Test Checklist

### 1. Navigation & Design System (§3, §5)
- [x] Floating Pill Navigation (Mobile) & Top Nav (Web) + Mobile Drawer (`AppShell.tsx` verified).
- [x] Theme & Typography: Dark Mode (Azure Blue `#050d1a`) and Light/Amber Mode (`#0f0b0a` espresso + `#ff8a3d`/`#ffb547`/`#ff5f6d` coral-amber) verified (`amberThemeOk: true`).
- [x] Guest-First Access: Immediate access to quotes, talks, corpus, meditations, and Ask companion without a login wall.

### 2. Home & Daily Wisdom (§4.2, SP-02)
- [x] Quote of the Day Card & Today's Talk Card render on `/` (`Today’s Stillness.`) and trigger the bottom audio player.

### 3. Archive & Search (§4.3, SP-03, SP-04)
- [x] Search Bar Submit & Live Filter (`/archive` verified with `"meditation"` query, `archiveSearchOk: true`).

### 4. Audio Player & Live Transcripts (§4.4, SP-06, SP-07, SP-08)
- [x] Playback Controls: `PlayerBar.tsx` mini-player verified with interactive `<input type="range">` seek scrubber (`scrubberFound: true`) and `-15s` / `+30s` skip buttons (`skipBtnsFound: true`, `miniPlayerOk: true`).
- [x] Expanded Player & Synced Transcript / Chapters sheet available via expand button.

### 5. Corpus Library, Meditation Studio, Save System & AI Companion (§4.5–§4.8)
- [x] `/corpus`, `/meditations`, `/paths`, `/journal`, `/saved`, `/ask`, and `/settings` all render cleanly with HTTP `200` and zero runtime JS `pageErrors`.

---

## Timestamped Verification & Fix Log

| Timestamp (IST) | Area / Check | Status | Details / Fix Applied |
|---|---|---|---|
| `2026-12-23T20:32:00+05:30` | Checklist Initialized | IN_PROGRESS | Created `docs/QA_CHECKLIST_AND_TEST_LOG.md`. |
| `2026-12-23T20:34:00+05:30` | Playwright Full Sweep | PASSED | 9/9 routes HTTP `200`, `pageErrors: []`, `mobileOverflow: false` across all 6 mobile routes, `miniPlayerOk: true` (`scrubberFound: true`, `skipBtnsFound: true`), `amberThemeOk: true` (`html.light` + `rgb(15, 11, 10)`), `archiveSearchOk: true`, `mobileMenu: { hasMobileMenu: true, mobileMenuOpens: true }`. Note: `net::ERR_CONNECTION_REFUSED` console entries are expected because backend API/DB (`localhost:8000`) is intentionally offline in standalone frontend mode (`fallbackCorpus.ts` handles all data). |
