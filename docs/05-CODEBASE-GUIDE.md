# Sattva — Codebase & Configuration Guide

## 1. Clean Architecture in Python Services (`services/api` & `services/ai`)

Every backend module follows strict dependency inversion: outer layers depend on inner layers, never the reverse.

```text
presentation/  ──▶  application/  ──▶  domain/
      │                  │                ▲
      └──────────▶ infrastructure/ ───────┘
```

- **`core/`**: Application configuration (`Settings` via `pydantic-settings`), structured JSON logging, JWT/OTP cryptography, and custom domain exceptions.
- **`domain/`**: Pure Python dataclasses/entities, enums, and `Protocol` repository interfaces. Zero SQLAlchemy or FastAPI imports.
- **`application/`**: Use-case orchestrators and Pydantic v2 request/response DTOs. Enforces business rules (e.g., max 20 collections, deterministic daily quote seeding, guardrail enforcement).
- **`infrastructure/`**: SQLAlchemy 2.0 async ORM models, PostgreSQL/pgvector queries, Redis cache/rate-limiter, S3 URL signer, and deterministic seed data.
- **`presentation/`**: FastAPI routers, dependency injection (`Depends`), OpenAPI tags, SSE event formatters, and RFC 7807 `ProblemDetails` exception handlers.

---

## 2. Configuration System (Zero Hardcoding)

All behavior is configurable via environment variables and typed settings:

### `services/api` (`SATTVA_` prefix)
- `SATTVA_ENV`: `development | staging | production`
- `SATTVA_DATABASE_URL`: Async Postgres DSN (`postgresql+asyncpg://...`)
- `SATTVA_REDIS_URL`: Redis DSN (`redis://...`)
- `SATTVA_JWT_SECRET`, `SATTVA_JWT_ACCESS_TTL_MIN`, `SATTVA_JWT_REFRESH_TTL_DAYS`
- `SATTVA_CORS_ORIGINS`: JSON list of allowed origins
- `SATTVA_RATE_LIMIT_PUBLIC_PER_MIN`, `SATTVA_MAX_COLLECTIONS_PER_USER`
- `SATTVA_ENABLE_OAUTH`, `SATTVA_ENABLE_VIDEO_PLAYBACK` (feature flags)

### `services/ai` (`SATTVA_AI_` prefix)
- `SATTVA_AI_DATABASE_URL`: Postgres DSN (reads `segments`/`embeddings`, writes `chat_threads`/`chat_messages`)
- `SATTVA_AI_LLM_BASE_URL`, `SATTVA_AI_LLM_API_KEY`, `SATTVA_AI_CHAT_MODEL`, `SATTVA_AI_EMBEDDING_MODEL`
- `SATTVA_AI_RETRIEVAL_TOP_K`, `SATTVA_AI_VECTOR_WEIGHT`, `SATTVA_AI_KEYWORD_WEIGHT`
- `SATTVA_AI_MAX_ANSWER_WORDS`, `SATTVA_AI_RATE_LIMIT_PER_HOUR`, `SATTVA_AI_ENABLED`

### `apps/web` (`VITE_` prefix)
- `VITE_API_BASE_URL`: Core API base URL (default `http://localhost:8000`)
- `VITE_AI_BASE_URL`: AI Sidecar base URL (default `http://localhost:8001`)
- `VITE_DEFAULT_THEME`: `dark` | `light`
- `VITE_ENABLE_AI_COMPANION`: `true` | `false`

---

## 3. Frontend Architecture (`apps/web` & `apps/mobile`)

- **Token-Driven Styling:** Never hardcode hex values in components. Use CSS variables (`--sattva-bg-base`, `--sattva-azure-500`, etc.) in `apps/web` and `src/theme/` in `apps/mobile`, both derived from `@sattva/shared`.
- **State Separation:**
  - *Server state* (quotes, talks, corpus, saved items) → **TanStack Query v5** with stale-while-revalidate caching.
  - *Client/ephemeral state* (active audio track, playback time, speed, sleep timer, theme, guest token) → **Zustand** persisted to `localStorage` (web) / `AsyncStorage` or `MMKV` (mobile).
- **Accessibility & Motion:** All interactive elements have visible focus rings, `44x44px` minimum touch targets, semantic landmarks, and honor `prefers-reduced-motion`.

---

## 4. Testing Strategy

- **Backend (`services/api` & `services/ai`):**
  - `pytest` + `pytest-asyncio` + `httpx.AsyncClient`
  - Unit tests for domain rules (daily quote determinism, streak calculation, guardrails, RFC 7807 error formatting, hybrid score fusion).
  - Integration tests against SQLite/Postgres test fixtures for API contracts.
- **Frontend (`apps/web` & `packages/shared`):**
  - Strict TypeScript (`tsc --noEmit`), Vite production bundle check, and ESLint.
