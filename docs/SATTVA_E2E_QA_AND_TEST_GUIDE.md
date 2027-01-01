# Sattva — End-to-End QA & Feature Verification Guide

> **Scope:** Complete step-by-step verification manual for **Web (`@sattva/web`)**, **Core API (`services/api`)**, **Local RAG AI Sidecar (`services/ai`)**, **Admin Studio (`/admin/*`)**, and **Mobile (`@sattva/mobile`)**.
> **Repository:** `C:\Vijay-Projects\001-New-Projects\personal-projects\Sattva` (`origin/main`)

---

## 1. Environment Startup & Automated Pre-Flight

### A. Automated Verification Commands (VS Code PowerShell Terminal)
Run these from `C:\Vijay-Projects\001-New-Projects\personal-projects\Sattva`:

```powershell
# 1. Core API + Admin + Media Upload + Auth E2E Suite (10 tests)
Push-Location services\api; ..\..\.venv\Scripts\python.exe -m pytest tests -q; Pop-Location

# 2. Shared + Web Typecheck & Production Build
npm run typecheck; if ($LASTEXITCODE -eq 0) { npm run build:web }

# 3. Mobile TypeScript Verification
Push-Location apps\mobile; npx tsc --noEmit; Pop-Location
```

### B. Start Local Services (3 Separate Terminals)
1. **Core API (`:8000`)**:
   ```powershell
   Push-Location services\api; ..\..\.venv\Scripts\python.exe -m uvicorn app.main:app --host 0.0.0.0 --port 8000
   ```
2. **AI RAG Sidecar (`:8001`)**:
   ```powershell
   Push-Location services\ai; ..\..\.venv\Scripts\python.exe -m uvicorn app.main:app --host 0.0.0.0 --port 8001
   ```
3. **Web Frontend (`:5173`)**:
   ```powershell
   npm run dev --workspace=@sattva/web -- --host 127.0.0.1 --port 5173
   ```

### C. Health & Telemetry Smoke Checks
| Service | Endpoint | Expected Response |
|---|---|---|
| Core API | `http://127.0.0.1:8000/health` | `{"status": "ok", "service": "sattva-api"}` |
| AI Sidecar | `http://127.0.0.1:8001/health` | `{"status": "ok", "service": "sattva-ai"}` |
| Local RAG Index | `http://127.0.0.1:8001/api/v1/rag/status` | `{"status": "indexed", "engine": "local-bm25-crosslingual", "talks": ..., "segments": ..., "quotes": ...}` |
| Web App | `http://localhost:5173` | Home Sanctuary renders with zero console errors |

---

## 2. Priority 1 — Media Upload (Backend Admin) → Public Frontend → AI RAG

This verifies the core heart of Sattva: anything ingested or edited by an Admin becomes immediately available to readers, listeners, search (`⌘K`), and the AI Companion.

### Test 2.1: Admin Authentication & Security Gate (`/admin`)
- **Navigate to:** `http://localhost:5173/admin`
- **Negative Test:** Leave password blank and click **Sign In to Admin** → confirm the animated **Security Gate** banner appears (`Passphrase Required`), with **no** ugly browser tooltip.
- **Negative Test:** Enter wrong password → confirm `Access Denied — Administrator credentials did not match.`
- **Positive Test:** Sign in with dev credentials:
  - **Email:** `admin@sattva.app`
  - **Password:** `SattvaAdmin@2026`
- **Expected:** Unlocks **Admin Studio** with 5 sub-tabs (`Overview`, `Input & Ingestion`, `Corpus & Quotes`, `Reports`, `Admin Settings`), persisted across tab switches via `sessionStorage`.

### Test 2.2: Text / Transcript / Document Ingestion (`/admin/ingest`)
1. Open **Input & Ingestion** (`http://localhost:5173/admin/ingest`).
2. Select **Paste Text / JSON / CSV / SRT** (or upload `.txt`, `.md`, `.pdf`, `.docx`, `.epub`, `.srt`, `.csv`, `.json`).
3. Enter:
   - **Target Work:** `QA Verification Series`
   - **Talk Title:** `QA Silence Test`
   - **Themes:** `silence, awareness`
   - **Content:** Paste 2–3 paragraphs about inner silence and witnessing.
   - Ensure **Auto-extract Quotes** is checked.
4. Click **Run Ingestion Pipeline**.
5. **Expected Results:**
   - Green confirmation banner appears (`1 talk(s), >=1 segment(s), >=1 quote(s)`).
   - Click **Open Talk** → routes to `/talk/<id>`:
     - **Discourse Transcript** section displays your pasted paragraphs.
     - Click **Listen Now** → `PlayerBar` opens at bottom and **speaks the ingested text aloud** via Web Speech TTS.
   - Press `⌘K` (or click Search bar) and search `QA Silence Test` → Talk appears in global search.

### Test 2.3: Audio & Video File Upload (`.mp3` / `.mp4`)
1. On `/admin/ingest`, select **File Upload (All Formats)**.
2. Drag & drop or choose an `.mp3` audio file (or `.mp4` video file).
3. Choose **Media Target:** `Auto (MinIO S3 if set, else Local)` and click **Run Ingestion Pipeline**.
4. **Expected Results:**
   - File is stored under `/uploads/media/<hash>_<filename>` (or MinIO bucket when `SATTVA_MINIO_ENDPOINT` is configured).
   - Open the created Talk (`/talk/<id>`):
     - `.mp3`: **Listen Now** plays the uploaded audio stream in `PlayerBar`.
     - `.mp4`: Embedded HTML5 `<video controls>` player renders on the Talk page.

### Test 2.4: YouTube / Shorts Link Ingestion
1. On `/admin/ingest`, select **URL / YouTube / Audio & Video Stream**.
2. Paste a YouTube or Shorts URL (e.g. `https://youtube.com/shorts/UUdZz3pqPyM?feature=shared`) and leave **Talk Title** blank.
3. Click **Run Ingestion Pipeline** → click **Inspect** / **Open Talk**.
4. **Expected Results:**
   - Real video title/channel is fetched via YouTube oEmbed.
   - Talk detail page renders a working embedded YouTube `<iframe>` player.

### Test 2.5: Admin Corpus CRUD (`/admin/corpus`)
1. Open **Corpus & Quotes** (`http://localhost:5173/admin/corpus`).
2. Click **Expand Seed Media** → confirm expanded Works & Talks are present.
3. **Create:** Add a new Talk/Work/Quote → confirm it appears in the list and is searchable via `⌘K` and `/archive` or `/corpus`.
4. **Edit:** Click the **Pencil** icon on a record, update the title/summary, and click **Save Changes** → verify updated text on the public page.
5. **Delete:** Click the **Trash** icon on your QA test record → verify it is removed from the list.

### Test 2.6: Verify Ingested Content in AI Companion RAG (`/ask`)
1. Navigate to `http://localhost:5173/ask`.
2. Ask a specific question using keywords from the talk you ingested in **Test 2.2** (e.g., *"What does Osho say about inner silence in QA Silence Test?"*).
3. **Expected Results:**
   - AI Sidecar (`:8001`) ranks the newly ingested segment using BM25 + cross-lingual matching and cites your ingested talk title in the response and source chips.

---

## 3. Priority 2 — User Management & Authentication

### Test 3.1: Guest / Viewer Auto-Session
1. Open a fresh Incognito window at `http://localhost:5173`.
2. Open DevTools → Network tab → verify `POST /api/v1/auth/guest` (`200 OK`) followed by `GET /api/v1/me` (`200 OK`).
3. Visit `/settings` → confirm **Account** section shows your active guest session token.

### Test 3.2: User Sign-In / Sync Modal
1. On `/settings`, click **Sign In / Sync** to open `AccountAuthModal`.
2. Verify Email/OTP sign-in fields and Google OAuth button behavior (when `SATTVA_GOOGLE_CLIENT_ID` is configured).
3. Bookmark a quote on `/archive` and add a note on `/journal` → verify saved items appear on `/saved`.

### Test 3.3: Admin RBAC Isolation
1. Attempt to call `GET http://127.0.0.1:8000/api/v1/admin/overview` using a **guest user JWT** (or no token).
2. **Expected:** API returns `401 Unauthorized` (`Admin access required.`). Only tokens issued by `POST /api/v1/admin/login` can access `/admin/*` endpoints.

---

## 4. Priority 3 — Complete Web Frontend Checklist

| Area | Route | What to Verify |
|---|---|---|
| **YouTube Left Drawer** | All routes | Hamburger button collapses/expands `w-60` drawer ↔ `w-[72px]` mini-rail on desktop; slide-over drawer on mobile |
| **Theme Switcher** | Header | Clicking **Amber** switches to warm Amber & changes button label to **Azure** (and vice-versa) |
| **Royal Read Mode** | Header `FileText` | Transforms **the entire current page** into book-folio Read Mode with **Light Paper (`#FAF6EE`) / Dark Paper (`#0B111B`)** toggle, `A- / A+` sizing, and **Listen** button |
| **Home Sanctuary** | `/` | Mood check-in bar, Hero Quote of the Day (`Save`, `Share`/Quote Card Studio, `Ask`), Today's Talk, Meditate, Streak, Paths, Journal, Media Bento, and `og-cover.png` Sanctuary Banner |
| **Archive** | `/archive` | Search bar, 40 theme chips, 100+ quotes, Quote Card Studio modal |
| **Corpus & Works** | `/corpus`, `/work/:slug` | Works list, Series/Book/Q&A filters, Work detail with talks |
| **Practice Tools** | `/meditations`, `/paths`, `/journal`, `/radio`, `/wisdom-graph` | Stage timers, 7-day path tracker, private notes, radio channels, theme graph |
| **7-Language i18n** | `/settings` | Switching between `EN`, `HI`, `ES`, `FR`, `DE`, `JA`, `PT` updates UI and content |
| **Privacy & Compliance** | `/privacy` | Loads cleanly with DPDP erasure contact (`support@shivamitai.com`) |

---

## 5. Priority 4 — Complete Mobile App Checklist (`@sattva/mobile`)

Run Metro in `apps\mobile`: `npx expo start --lan --max-workers 1 --port 8081` (or test your **EAS Preview APK**).

1. **SafeArea & Branding**: `Sattva.` header + golden `icon.png` sit cleanly below the Android/iOS status bar with zero clipping.
2. **Azure ↔ Amber Theme**: Header pill toggles between **Azure** and **Amber**, updating background, cards, status bar, bottom pill bar, and Ask FAB.
3. **Home & Drawer Menu**: Live stats strip, Mood pills, Hero Quote (Save/Share/Ask), Today's Talk, 2-col Meditate + Radio cards, 7-Day Path tracker, Discourses list, and icon-grouped **Menu** drawer.
4. **All Native Screens**:
   - **Archive** (`/(tabs)/archive`): Search + 40 theme chips + Save/Share.
   - **Corpus** (`/(tabs)/corpus`) & **Talk Reader** (`/talk/[id]`): Switch Works/Talks, tap any talk to view overview, central insight, and chapters.
   - **Ask Companion** (`/(tabs)/ask`): Suggested prompts, live AI chat with citations & offline fallback.
   - **Meditations** (`/meditations`): Interactive Start/Pause/Reset timer.
   - **Contemplation Rooms** (`/radio`): 10-minute silent session timer across 3 rooms.
   - **Paths** (`/paths`): 7-day completion toggle with daily prompts.
   - **Saved & Journal** (`/(tabs)/saved`): Saved quotes + private reflection composer.
   - **Settings** (`/settings`): Theme toggle, API/AI endpoints, and **Privacy Policy** link (`https://sattva.shivamitai.com/privacy`).
