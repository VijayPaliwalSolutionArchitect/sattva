# Sattva — Environment Variables & Secrets Reference

Every configurable parameter in Sattva is driven by typed environment variables. Never commit `.env` files or secrets to version control.

---

## 1. Core API (`services/api` — prefix `SATTVA_`)

| Variable | Default | Description |
|---|---|---|
| `SATTVA_ENV` | `development` | `development \| staging \| production` |
| `SATTVA_DEBUG` | `true` | Enables verbose JSON logging |
| `SATTVA_DATABASE_URL` | `sqlite+aiosqlite:///./sattva_dev.db` | Async SQLAlchemy DSN (`postgresql+asyncpg://...` in prod) |
| `SATTVA_REDIS_URL` | `redis://localhost:6379/0` | Redis DSN for cache & rate limits |
| `SATTVA_JWT_SECRET` | *(dev placeholder)* | **Required in prod**: >= 32-byte random hex secret |
| `SATTVA_JWT_ACCESS_TTL_MIN` | `15` | Access token lifetime in minutes |
| `SATTVA_JWT_REFRESH_TTL_DAYS` | `30` | Refresh token lifetime in days |
| `SATTVA_OTP_TTL_SEC` | `600` | Email OTP expiration window (seconds) |
| `SATTVA_OTP_MAX_REQUESTS_PER_HOUR` | `5` | OTP request rate limit per email |
| `SATTVA_MAX_COLLECTIONS_PER_USER` | `20` | Maximum custom collections per user |
| `SATTVA_AUTO_SEED_DEV_DATA` | `true` | Auto-creates tables & seeds sample corpus on startup |

---

## 2. AI Sidecar (`services/ai` — prefix `SATTVA_AI_`)

| Variable | Default | Description |
|---|---|---|
| `SATTVA_AI_DATABASE_URL` | `sqlite+aiosqlite:///../api/sattva_dev.db` | Shared DB DSN |
| `SATTVA_AI_LLM_BASE_URL` | `https://api.openai.com/v1` | Any OpenAI-compatible base URL |
| `SATTVA_AI_LLM_API_KEY` | `""` | API key; when empty, uses deterministic grounded fallback |
| `SATTVA_AI_CHAT_MODEL` | `gpt-4o-mini` | Chat completion model |
| `SATTVA_AI_EMBEDDING_MODEL` | `text-embedding-3-small` | Vector embedding model |
| `SATTVA_AI_RETRIEVAL_TOP_K` | `4` | Number of transcript chunks retrieved per turn |
| `SATTVA_AI_MAX_ANSWER_WORDS` | `220` | Conciseness target in system prompt |
| `SATTVA_AI_ENABLED` | `true` | Kill-switch flag to pause AI Companion without redeploying clients |

---

## 3. Web App (`apps/web` — prefix `VITE_`)

| Variable | Default | Description |
|---|---|---|
| `VITE_API_BASE_URL` | `http://localhost:8000` | Core API origin |
| `VITE_AI_BASE_URL` | `http://localhost:8001` | AI Sidecar origin |
| `VITE_DEFAULT_THEME` | `dark` | `dark \| light` |
| `VITE_ENABLE_AI_COMPANION` | `true` | Toggles Ask UI & FAB |
