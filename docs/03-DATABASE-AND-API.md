# Sattva — Database Design & API Specification

## 1. PostgreSQL 16 Schema Architecture

The database separates **immutable ingested content** (with provenance and licensing) from **mutable user state** and **AI chat/vector tables**.

### 1.1 Extensions Required
- `pgcrypto` / `gen_random_uuid()` (built into PostgreSQL 16)
- `pgvector` (`vector(1024)` + HNSW cosine index for AI Sidecar RAG)
- `pg_trgm` (trigram similarity fallback for typo-tolerant search)

### 1.2 Core Content Tables
- `sources`: Provenance registry (`id`, `name`, `base_url`, `license_type`, `license_note`, `verified_at`)
- `works`: Series, books, and Q&A books (`id`, `slug`, `title`, `kind` ∈ `series|book|qa_book`, `language`, `year`, `description`, `subtitle`, `central_idea_title`, `central_idea_body`, `cover_url`, `source_id`, `license_note`, `search` generated `tsvector` GIN)
- `talks`: Individual audio/video discourses (`id`, `work_id`, `slug`, `title`, `recorded_on`, `language`, `duration_sec`, `summary`, `central_idea_title`, `central_idea_body`, `audio_url`, `video_url`, `artwork_url`, `transcript_status`, `chapters` JSONB, `search` generated `tsvector` GIN)
- `segments`: 300–500 token transcript chunks (`id`, `talk_id`, `idx`, `start_ms`, `end_ms`, `text`, `lang`, `search` generated `tsvector` GIN, composite index on `(talk_id, idx)`)
- `quotes`: Curated, attributed quotes (`id`, `quote_number`, `text`, `context`, `themes` TEXT[], `segment_id`, `work_id`, `date_used`, `verified`, `search` generated `tsvector` GIN)

### 1.3 User, Saves & Meditation Tables
- `users`: Guest or authenticated users (`id`, `email`, `display_name`, `auth_provider`, `device_token`, `locale`, `theme`, `preferences` JSONB, `created_at`)
- `collections`: Named save collections, default `"Kept"` (`id`, `user_id`, `name`, `position`, `created_at`)
- `saved_items`: Universal bookmarks (`id`, `user_id`, `item_type` ∈ `quote|talk|segment|chat_answer|work`, `item_id`, `collection_id`, `note`, `created_at`, unique `(user_id, item_type, item_id)`)
- `progress`: Playback & reading positions (`user_id`, `item_type`, `item_id`, `position_sec`, `percent`, `updated_at`, PK `(user_id, item_type, item_id)`)
- `meditation_sessions`: Completed meditation logs (`id`, `user_id`, `technique_id`, `duration_sec`, `completed_at`)
- `content_reports`: Attribution/transcript error reports (`id`, `item_type`, `item_id`, `reason`, `details`, `status`, `created_at`)

### 1.4 AI Sidecar Tables
- `embeddings`: 1024-dim vectors keyed by `chunk_id` → `segments(id)` with HNSW index (`vector_cosine_ops`)
- `chat_threads`: User conversation threads (`id`, `user_id`, `title`, `created_at`)
- `chat_messages`: Messages with `role` (`user|assistant`), `content`, `sources` JSONB, `rating` (`-1|1`), `created_at`

---

## 2. API Conventions (`/api/v1`)

- **Base Prefix:** `/api/v1`
- **Pagination:** Cursor-based (`limit`, `next_cursor`) on list endpoints.
- **Error Format:** RFC 7807 `ProblemDetails`:
  ```json
  {
    "type": "https://sattva.app/errors/NOT_FOUND_404",
    "title": "Resource not found",
    "status": 404,
    "detail": "Quote with id ... was not found.",
    "code": "NOT_FOUND_404",
    "request_id": "req_01J..."
  }
  ```
- **Idempotency:** `Idempotency-Key` header supported on `PUT /progress/{type}/{id}` and `POST /meditations/{id}/log`.

### 2.1 Core API Endpoints (`services/api`)
| Method & Path | Auth | Purpose |
|---|---|---|
| `GET /health` | Public | Liveness & DB/Redis readiness probe |
| `GET /api/v1/daily/quote` | Public | Deterministic Quote of the Day (`?date=` for last 7 days) |
| `GET /api/v1/daily/talk` | Public | Featured Talk of the Day |
| `GET /api/v1/quotes` | Public | Search/filter quotes (`q`, `theme`, `lang`, `sort`, `cursor`, `limit`) |
| `GET /api/v1/quotes/{id}` | Public | Quote detail + context + related quotes |
| `GET /api/v1/talks` | Public | Search/filter talks (`q`, `series`, `theme`, `lang`, `cursor`, `limit`) |
| `GET /api/v1/talks/{id}` | Public | Talk detail + chapters + related quotes |
| `GET /api/v1/talks/{id}/segments` | Public | Ordered transcript segments with `start_ms` |
| `GET /api/v1/works` | Public | Corpus shelves (`kind=series|book|qa_book`, `cursor`, `limit`) |
| `GET /api/v1/works/{slug}` | Public | Work detail + central idea + ordered talks |
| `GET /api/v1/works/{slug}/read` | Public | Reading room paragraphs |
| `GET /api/v1/themes` | Public | 40-theme taxonomy with live counts |
| `GET /api/v1/meditations` | Public | 10 signature active meditations with stage metadata |
| `POST /api/v1/auth/guest` | Public | Create/retrieve guest account by `device_token` |
| `POST /api/v1/auth/otp/request` | Public | Request 6-digit email OTP (rate-limited) |
| `POST /api/v1/auth/otp/verify` | Public | Verify OTP, optionally migrate guest saves, issue JWT pair |
| `GET /api/v1/me` | Bearer | Current user profile, streak, and preferences |
| `PATCH /api/v1/me` | Bearer | Update locale, theme, playback/notification preferences |
| `GET /api/v1/saved` | Bearer | List saved items (`?collection_id=`, cursor) |
| `POST /api/v1/saved` | Bearer | Save quote/talk/segment/chat_answer/work |
| `DELETE /api/v1/saved/{id}` | Bearer | Remove saved item |
| `GET /api/v1/collections` | Bearer | List user collections with item counts |
| `POST /api/v1/collections` | Bearer | Create collection (max 20) |
| `PATCH /api/v1/collections/{id}` | Bearer | Rename collection |
| `PUT /api/v1/progress/{type}/{id}` | Bearer | Upsert playback/reading position |
| `POST /api/v1/meditations/{id}/log` | Bearer | Log completed meditation session & increment streak |
| `POST /api/v1/reports/content` | Public | Submit attribution/transcript error report |

### 2.2 AI Sidecar Endpoints (`services/ai`)
| Method & Path | Auth | Purpose |
|---|---|---|
| `GET /health` | Public | Sidecar health + model configuration check |
| `POST /api/v1/ask` | Optional Bearer | SSE stream (`token`, `sources`, `action`, `done`, `error`) |
| `GET /api/v1/ask/threads` | Bearer | List user chat threads |
| `GET /api/v1/ask/threads/{id}` | Bearer | Fetch messages in a thread |
| `DELETE /api/v1/ask/threads/{id}` | Bearer | Delete chat thread |
| `POST /api/v1/ask/messages/{id}/rate` | Bearer | Submit thumbs up/down (`1` / `-1`) |
