# Sattva — Milestones, Roadmap & Developer Runbook

## 1. Build Milestones (Aligned with PRD Chapter 12)

| Milestone | Scope & Deliverables | Status |
|---|---|---|
| **M0 — Architecture & Documentation** | System architecture, folder structure, DB/API contracts, codebase guide, milestone tracker in `docs/`. | **Done** |
| **M1 — Monorepo & Shared Foundation** | Root workspace, `docker-compose.yml` (Postgres 16 + pgvector + pg_trgm, Redis 7), `@sattva/shared` tokens, types, and taxonomy constants. | **Done** |
| **M2 — Core Backend (`services/api`)** | Clean-architecture FastAPI service, Pydantic Settings, SQLAlchemy 2.0 async models, Alembic migrations, deterministic seed corpus (flagship series, talks, transcript segments, verified quotes), Auth (Guest + Email OTP + JWT), RFC 7807 errors, pytest suite. | **Done** |
| **M3 — AI Sidecar (`services/ai`)** | Isolated FastAPI RAG service, hybrid pgvector + tsvector retrieval, medical/crisis guardrails, agentic tool belt, SSE streaming, offline grounded fallback, pytest suite. | **Done** |
| **M4 — Web Application (`apps/web`)** | React 18 + Vite + Tailwind Azure `#007FFF` dark/light bento UI, Home, Archive (+ live search), Reading Room, Corpus & Work Detail, Talk Detail & persistent Audio Player with live synced transcript, Meditations Hub & active staged timer, Saved Collections, Ask two-column SSE chat, Settings. | **Done** |
| **M5 — Mobile Application (`apps/mobile`)** | Expo SDK 52+ + Expo Router scaffold, `@sattva/shared` theme integration, floating pill bottom nav with center Azure FAB, Home, Archive, Corpus, Saved, Ask, Meditations screens. | **Done** |
| **M6 — Verification & CI** | GitHub Actions CI, backend pytest, TypeScript `tsc --noEmit`, Vite production build, accessibility & responsiveness audit. | **Done** |

---

## 2. Local Development Runbook

### Prerequisites
- Python 3.12+ (tested on Python 3.14)
- Node.js 20+ (tested on v24.20) & npm 10+
- Docker & Docker Compose (for PostgreSQL 16 + pgvector + Redis 7)

### Quick Start (Docker Compose)
```bash
# 1. Copy environment templates
cp services/api/.env.example services/api/.env
cp services/ai/.env.example services/ai/.env
cp apps/web/.env.example apps/web/.env

# 2. Start Postgres (pgvector + pg_trgm), Redis, API, AI Sidecar, and Web
docker compose up --build
```

### Running Services Individually (Local Dev)
1. **Shared Package:**
   ```bash
   npm install
   npm run build --workspace=@sattva/shared
   ```
2. **Core API (`services/api`):**
   ```bash
   cd services/api
   pip install -e ".[dev]"
   alembic upgrade head
   python -m app.infrastructure.seed
   uvicorn app.main:app --reload --port 8000
   ```
3. **AI Sidecar (`services/ai`):**
   ```bash
   cd services/ai
   pip install -e ".[dev]"
   uvicorn app.main:app --reload --port 8001
   ```
4. **Web App (`apps/web`):**
   ```bash
   npm run dev --workspace=@sattva/web
   ```
5. **Mobile App (`apps/mobile`):**
   ```bash
   cd apps/mobile
   npx expo start
   ```
