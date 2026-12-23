# Sattva — International Expansion, Feature Add-Ons & Experience Upgrade Blueprint

> **Date:** December 23, 2026  
> **Document:** `docs/23-Dec-new-feature-func-add-ons.md`  
> **Goal:** Elevate **Sattva** from a strong v1.0 launch into an **internationally recognized, award-caliber wisdom, audio, and meditation platform** — while preserving its core promise: *100% free, ad-free, calm, and grounded in Osho's actual talks.*

---

## Table of Contents
1. [Executive Vision: What Makes Sattva Internationally Iconic](#1-executive-vision-what-makes-sattva-internationally-iconic)
2. [Multi-Lingual Architecture (7+ Languages Made Easy)](#2-multi-lingual-architecture-7-languages-made-easy)
3. [New High-Impact Features & Functionalities](#3-new-high-impact-features--functionalities)
4. [Look, Feel & Craft Upgrades (Design & Motion)](#4-look-feel--craft-upgrades-design--motion)
5. [New Screens & Flows to Add](#5-new-screens--flows-to-add)
6. [AI Sidecar ("Sattva Companion") Next-Gen Upgrades](#6-ai-sidecar-sattva-companion-next-gen-upgrades)
7. [Platform, Distribution & Ecosystem Extensions](#7-platform-distribution--ecosystem-extensions)
8. [Implementation Priority Matrix](#8-implementation-priority-matrix)

---

## 1. Executive Vision: What Makes Sattva Internationally Iconic

Apps that win international recognition (Apple Design Award / Google Play Best of the Year / Product Hunt #1) share three traits:
1. **Unmistakable Aesthetic Identity:** Sattva already has the **Azure `#007FFF` Dark Bento + Literary Serif** signature. Taking it to award level means tactile micro-interactions, dynamic ambient soundscapes, and zero generic templates.
2. **Cultural & Linguistic Accessibility:** Osho's audience is deeply global — **India, Europe (Germany, Italy, Spain, France), Latin America (Brazil, Mexico, Argentina), North America, and East Asia (Japan)**. Supporting 7+ languages across UI, transcripts, and AI Companion unlocks massive international reach.
3. **Depth Without Clutter:** Serious seekers want **study tools** (cross-talk theme graphs, synced audio-transcripts, personal reflection journals, offline packs), while newcomers want **effortless daily calm** (10-second daily quote, 5-minute breathing/meditation reset, shareable quote cards).

---

## 2. Multi-Lingual Architecture (7+ Languages Made Easy)

### 2.1 How Easy Is It to Make Sattva Multi-Lingual?
**Very straightforward**, because our architecture already separates content (`works`, `talks`, `segments`, `quotes`), APIs, and UI tokens:

| Layer | Current State | Effort to Support 7+ Languages |
|---|---|---|
| **UI Chrome (Buttons, Tabs, Headers)** | Externalizable React/RN strings | **Low (1–2 days)** using `i18next` + `react-i18next` + `expo-localization` |
| **Database Schema** | `language` / `lang` columns already exist on `works`, `talks`, `segments`, `quotes`, `users` | **Low (1 day)** — add `translations` JSONB or `quote_translations` / `segment_translations` tables |
| **AI Companion (RAG)** | OpenAI-compatible + `pgvector` | **Low–Medium (2–3 days)** — switch embedding model to multilingual (`BAAI/bge-m3` or `text-embedding-3-large`) and instruct the LLM to respond in `user.locale` while citing original talk titles |
| **Transcripts & Subtitles** | `segments` table with `start_ms` / `end_ms` | **Medium (Automated Pipeline)** — batch-translate verified English/Hindi segments via LLM/DeepL with human spot-check |

### 2.2 Recommended Top 7 Launch Languages (Covering ~75% of Global Osho Seekers)

| Code | Language | Script | Why Essential |
|---|---|---|---|
| `en` | **English** | Latin | Primary original discourse language (~3,500+ talks) |
| `hi` | **Hindi (हिन्दी)** | Devanagari | Primary original discourse language (~1,500+ talks) + India core |
| `es` | **Spanish (Español)** | Latin | Huge Latin America & Spain meditation community |
| `de` | **German (Deutsch)** | Latin | Historically one of the largest international Osho reader bases |
| `pt` | **Portuguese (Português)** | Latin | Brazil's massive meditation & mindfulness audience |
| `ja` | **Japanese (日本語)** | CJK | Deep Zen & mindfulness resonance |
| `fr` | **French (Français)** | Latin | Europe & Francophone Africa reach |

*(Optional Phase 2: `it` Italian, `zh-Hans` Simplified Chinese, `ru` Russian, `ar` Arabic with RTL layout).*

### 2.3 Concrete Technical Implementation Plan for i18n
1. **Shared Translation Keys (`packages/shared/src/i18n/`):**
   - Store typed JSON dictionaries (`en.json`, `hi.json`, `es.json`, `de.json`, `pt.json`, `ja.json`, `fr.json`) in `@sattva/shared` so Web and Mobile share 100% identical copy.
2. **Bilingual / Dual-Subtitle Transcript Mode:**
   - Allow users listening to a **Hindi** talk (`Gita Darshan`) to view **Hindi (Devanagari) + English** side-by-side (or Spanish/German subtitles synced to `start_ms`).
3. **Typography Support:**
   - Load `Noto Serif Devanagari`, `Noto Sans JP`, and `Fraunces` so Hindi, Japanese, and Latin scripts render with equal editorial elegance.
4. **API `Accept-Language` & `?locale=` Negotiation:**
   - `GET /api/v1/daily/quote?locale=es` returns the deterministic Quote of the Day in Spanish (falling back to English if a specific item isn't translated yet).

---

## 3. New High-Impact Features & Functionalities

### 3.1 Study, Discovery & Contemplation
1. **Interactive Wisdom Graph ("Constellation of Themes"):**
   - Visual node graph connecting the 40 themes (*Love ↔ Trust ↔ Jealousy ↔ Freedom ↔ Awareness*) so seekers can explore how Osho's ideas interrelate and jump directly to talks at the intersection of two themes (e.g., *Creativity + Fear*).
2. **Quote-to-Moment Deep Audio Jump:**
   - Every quote card with a `segment_id` plays the exact 45-second audio clip of Osho speaking those words — hearing the pauses, laughter, and cadence transforms reading into a living experience.
3. **"Sattva Paths" (Curated 7-Day & 21-Day Journeys):**
   - Structured multi-day guided paths without paywalls:
     - *7 Days Beyond Fear*
     - *14 Days of Heart & Relationships*
     - *21 Days of Morning Dynamic Habit*
   - Each day unlocks 1 short talk (10–15 min), 1 quote, and 1 reflection prompt.
4. **Private Contemplation Journal (Encrypted / Local-First):**
   - Attach private reflections to any quote, talk timestamp, or completed meditation session. Exportable as Markdown/PDF.

### 3.2 Audio, Video & Meditation Studio Upgrades
5. **Continuous "Sattva Radio" Stream:**
   - A 24/7 curated ambient + discourse stream (e.g., *Morning Awakening*, *Evening Silence*, *Hindi Darshan*) — one tap to tune in without deciding what to pick.
6. **Real-Time Audio Waveform & Chapter Scrubbing:**
   - Interactive Azure waveform scrubber in the Player Sheet with chapter markers and "bookmark this exact timestamp" (`⌘B` on web, button on mobile).
7. **Spatial / Ambient Soundscapes Layering:**
   - Optional low-volume background layers (*Himalayan Rain*, *Temple Bell Drone*, *Bamboo Flute*, *River*) mixable during reading or silent meditation stages.
8. **True Background & Lock-Screen Meditation Cues (Mobile):**
   - Pre-scheduled local audio notifications / background audio session so stage bells ring reliably even when the phone is locked in Do Not Disturb / Battery Saver mode.
9. **Breathing Pacer & Visual Guide:**
   - Optional 4-7-8 or Chaotic Breath visual orb animation during Stage 1 of *OSHO Dynamic* or standalone 3-minute *Micro-Reset* sessions.

### 3.3 Social & Shareability (Without Toxic Feeds)
10. **Studio-Grade Quote Card Generator:**
    - One-tap export of any quote as a crisp **1080×1350 (Instagram)** or **1080×1920 (Story/Reel)** PNG card in 4 Azure editorial templates (Midnight Ink, Azure Gradient, Minimal Mist, Serif Editorial) with attribution and a QR/deep link back to the exact talk.
11. **Shared Reading Rooms ("Sangha Circles" — Opt-In):**
    - Invite 2–10 friends via private link to listen to a series together and share highlights on the same talk (no public comments, no follower counts, no vanity metrics).

---

## 4. Look, Feel & Craft Upgrades (Design & Motion)

1. **Dynamic Ambient Glow & Time-of-Day Rhythm:**
   - Subtle shift in the Azure hero gradient by local time:
     - *Dawn (5–9 AM):* Cool Mist Azure (`#0D2B4E → #339DFF`)
     - *Day:* Crisp Royal Azure (`#0057B8 → #007FFF`)
     - *Night (9 PM–5 AM):* Deep Contemplative Navy (`#060E19 → #0D2B4E`)
2. **Haptic Choreography (Mobile):**
   - Subtle `expo-haptics` Light impact on bookmark toggle, Selection feedback on theme chips, and Soft notification pulse on meditation stage transitions.
3. **Editorial Typography Controls in Reading Room:**
   - Reader popover: **4 font sizes**, **line-height** (Compact / Editorial / Airy), **column width**, and **Sepia-Azure** night-reading mode.
4. **Fluid Shared-Element Transitions:**
   - Smooth hero-card expansion when tapping Quote of the Day → Reading Room, and Talk card → Player Sheet.
5. **Micro-Illustrations & Custom SVG Iconography:**
   - Bespoke minimal line-art glyphs (Azure stroke) for each of the 10 active meditations (*Dynamic*, *Kundalini*, *Nadabrahma*, *Nataraj*, *Whirling*) instead of generic icons.

---

## 5. New Screens & Flows to Add

| ID | New Screen | Purpose & Experience |
|---|---|---|
| **S-17** | **Sattva Paths (Curated Journeys)** | 7-day / 21-day guided audio + reading + meditation tracks with progress rings. |
| **S-18** | **Quote Card Studio (Share Sheet)** | Live preview of 4 Azure visual templates + aspect ratio picker + one-tap PNG export/share. |
| **S-19** | **Wisdom Graph / Theme Explorer** | Interactive visual map of the 40 themes showing connections and top talks per node. |
| **S-20** | **Private Reflection Journal** | Timeline of user's private notes, saved highlights, and post-meditation mood/clarity check-ins. |
| **S-21** | **Sattva Radio (Live Stream)** | Minimalist one-tap continuous discourse & instrumental radio player with current talk info. |
| **S-22** | **Offline & Storage Manager** | Granular control over downloaded talks, language packs, and cache size (with 2 GB cap slider). |
| **W-05** | **Embeddable Quote Widget / Public Web Card** | Clean OpenGraph/SEO-rich `/quote/:id` & `/talk/:id` pages with instant audio preview for anyone opening a shared link. |

---

## 6. AI Sidecar ("Sattva Companion") Next-Gen Upgrades

1. **Cross-Lingual RAG:**
   - Ask in Spanish, German, or Hindi → retrieve across the entire English + Hindi corpus via multilingual embeddings (`BAAI/bge-m3`) → synthesize the answer in the user's language with original talk citations.
2. **True Agentic Tool Execution (End-to-End):**
   - *"Remind me to do Kundalini every evening at 6 PM"* → Companion calls `log_meditation_reminder` tool and schedules the local notification.
   - *"Find talks where Osho discusses laughter and death"* → Companion calls `search_archive` and renders interactive Talk Cards directly in chat.
   - *"Save this insight to my 'Morning Reflections' collection"* → Companion calls `save_to_collection`.
3. **Voice-to-Companion (Whisper):**
   - Hold mic button to ask a question by voice (English/Hindi/Spanish/etc.) and optionally hear the Companion's reply read aloud.
4. **"Compare Perspectives" Mode:**
   - Ask how Osho approaches a topic across different traditions he spoke on (*Zen vs. Tantra vs. Sufism vs. Gita*), with side-by-side cited passages.
5. **Automated Nightly RAG Evaluator:**
   - 150-question golden eval set running in CI to guarantee `>= 85%` retrieval hit@4 and `>= 90%` citation faithfulness before any prompt or model change ships.

---

## 7. Platform, Distribution & Ecosystem Extensions

1. **Home Screen & Lock Screen Widgets (iOS WidgetKit & Android Glance):**
   - Daily Quote widget in Dark Azure Bento style updating automatically at midnight.
2. **CarPlay & Android Auto Support:**
   - Safe, voice-friendly browsing of *Today's Talk*, *Continue Listening*, and *Sattva Radio* during commutes.
3. **Desktop PWA & Apple Silicon / Windows Installable App:**
   - Full offline Workbox caching + media session hardware key support (Play/Pause/Next from keyboard) on `apps/web`.
4. **Public REST + MCP / RSS Feeds:**
   - RSS feed for *Daily Quote* and *Today's Talk* so seekers can subscribe in any reader.
5. **Automated 5-Stage Ingestion Pipeline Worker (`services/ingest`):**
   - Turnkey CLI/Redis-worker pipeline: `Acquire + Loudness Normalize (-16 LUFS)` → `Whisper ASR + Timestamps` → `300-500 Token Chunking + Quote Mining` → `40-Theme Classification` → `Multilingual Embedding + License Gate Publish`.

---

## 8. Implementation Priority Matrix

| Phase | Horizon | Key Deliverables |
|---|---|---|
| **Phase 1 (Immediate Polish)** | Weeks 1–2 | `i18next` 7-language UI + bilingual transcripts, Quote Card Studio PNG exporter, Quote-to-Moment 45s audio clips, Reading Room typography controls. |
| **Phase 2 (Engagement & Depth)** | Weeks 3–5 | *Sattva Paths* (7/21-day journeys), Private Journal, Ambient Soundscapes in Meditation Studio, Cross-Lingual RAG (`bge-m3`), True Agentic Tool execution in `services/ai`. |
| **Phase 3 (Global Scale & Ecosystem)** | Weeks 6–10 | *Sattva Radio* 24/7 stream, Interactive Wisdom Graph, iOS/Android Home Widgets, CarPlay/Android Auto, Automated Whisper + Ingestion Worker for the full 5,000-talk corpus. |
