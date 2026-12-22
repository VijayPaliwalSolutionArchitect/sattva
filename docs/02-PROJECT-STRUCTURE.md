# Sattva — Project Structure & Naming Conventions

## 1. Monorepo Directory Tree

```text
Sattva/
├── docs/                               # All project documentation, PRD, Stitch prompts, architecture
│   ├── Sattva_PRD.pdf                  # Master Product Requirements Document (v1.0)
│   ├── sattva_stitch_prompts.md        # Google Stitch UI Prompt Pack (SP-01..SP-16)
│   ├── 01-ARCHITECTURE.md              # System architecture, boundaries, design tokens
│   ├── 02-PROJECT-STRUCTURE.md         # Folder layout, naming rules, module boundaries
│   ├── 03-DATABASE-AND-API.md          # PostgreSQL DDL, indexes, API & SSE contracts
│   ├── 04-MILESTONES-AND-ROADMAP.md    # 7-day roadmap, milestone tracker, runbook
│   └── 05-CODEBASE-GUIDE.md            # Layering guide, config system, testing conventions
│
├── packages/
│   └── shared/                         # @sattva/shared — Single source of truth for clients
│       ├── package.json
│       ├── tsconfig.json
│       └── src/
│           ├── index.ts
│           ├── tokens/                 # Azure #007FFF palette, typography, spacing, radii, motion
│           ├── types/                  # Domain DTOs matching OpenAPI schema
│           └── constants/              # 40-theme taxonomy, 10 meditation techniques, error codes
│
├── services/
│   ├── api/                            # Core FastAPI Service (Content, Auth, Saves, Meditations)
│   │   ├── pyproject.toml
│   │   ├── Dockerfile
│   │   ├── .env.example
│   │   ├── alembic.ini
│   │   ├── alembic/                    # Versioned PostgreSQL migrations
│   │   ├── app/
│   │   │   ├── main.py                 # FastAPI app factory, lifespan, middleware, routers
│   │   │   ├── core/                   # Config (Pydantic Settings), logging, security, exceptions
│   │   │   ├── domain/                 # Pure domain entities, enums, repository protocols
│   │   │   ├── application/            # Use-case services, DTO schemas, business rules
│   │   │   ├── infrastructure/         # SQLAlchemy models, Postgres repos, Redis, S3, seeders
│   │   │   └── presentation/           # /api/v1 routers, dependencies, RFC 7807 handlers
│   │   └── tests/                      # Unit & integration pytest suite
│   │
│   └── ai/                             # AI Sidecar Service (Sattva Companion — RAG + Agentic Tools)
│       ├── pyproject.toml
│       ├── Dockerfile
│       ├── .env.example
│       ├── app/
│       │   ├── main.py                 # Sidecar FastAPI app factory
│       │   ├── core/                   # Sidecar Settings, prompting contract, guardrails config
│       │   ├── domain/                 # Chat/RAG domain models & citation contracts
│       │   ├── application/            # Orchestrator, hybrid retriever, tool belt, evaluator
│       │   ├── infrastructure/         # pgvector query repo, OpenAI-compatible LLM client
│       │   └── presentation/           # SSE /api/v1/ask, threads, rating endpoints
│       └── tests/                      # Guardrail, retrieval, and SSE contract tests
│
├── apps/
│   ├── web/                            # React 18 + Vite + Tailwind CSS Web App
│   │   ├── package.json
│   │   ├── tsconfig.json
│   │   ├── vite.config.ts
│   │   ├── tailwind.config.ts
│   │   ├── index.html
│   │   ├── .env.example
│   │   └── src/
│   │       ├── main.tsx
│   │       ├── App.tsx
│   │       ├── config/                 # Typed env & feature flag configuration
│   │       ├── styles/                 # CSS custom properties & Tailwind base
│   │       ├── lib/                    # API client, SSE stream parser, query client
│   │       ├── store/                  # Zustand stores (player, theme, auth/guest)
│   │       ├── components/             # Reusable UI primitives (BentoCard, PillNav, QuoteCard, etc.)
│   │       ├── features/               # Feature modules (home, archive, corpus, player, meditations, saved, ask, settings)
│   │       └── pages/                  # Route-level page components
│   │
│   └── mobile/                         # Expo SDK 52+ React Native App (iOS & Android)
│       ├── package.json
│       ├── app.json
│       ├── eas.json
│       ├── tsconfig.json
│       ├── .env.example
│       └── src/
│           ├── app/                    # Expo Router routes ONLY (_layout.tsx, (tabs)/, modals)
│           ├── components/             # Reusable RN primitives (BentoCard, FloatingPillNav, etc.)
│           ├── screens/                # Screen bodies rendered by src/app/ routes
│           ├── theme/                  # Consumes @sattva/shared tokens for RN StyleSheet
│           ├── services/               # Typed API client & offline storage
│           └── store/                  # Zustand player & session state
│
├── infra/
│   └── docker/
│       └── postgres-init.sql           # Enables pgvector & pg_trgm extensions on boot
│
├── .github/
│   └── workflows/
│       └── ci.yml                      # Lint, typecheck, unit tests, build checks
│
├── docker-compose.yml                  # Full local stack: Postgres 16 + pgvector, Redis 7, API, AI, Web
├── package.json                        # Root npm workspaces & orchestration scripts
└── README.md                           # Project overview & quickstart
```

---

## 2. Naming Conventions

| Context | Convention | Examples |
|---|---|---|
| **Python packages & modules** | `snake_case` | `quote_repository.py`, `hybrid_retriever.py` |
| **Python classes & Pydantic DTOs** | `PascalCase` | `QuoteResponse`, `HybridRetrieverService` |
| **TypeScript components (Web)** | `PascalCase.tsx` or `kebab-case.tsx` (consistent per app: `PascalCase.tsx` in `apps/web`, `kebab-case.tsx` in `apps/mobile` per `expo-project-structure`) | `BentoCard.tsx`, `bento-card.tsx` |
| **Hooks & utilities** | `camelCase.ts` (Web) / `kebab-case.ts` (Mobile) | `useDailyQuote.ts`, `use-daily-quote.ts` |
| **Database tables & columns** | `snake_case` plural tables, singular FKs | `saved_items`, `work_id`, `created_at` |
| **API endpoints** | Plural `kebab-case` nouns under `/api/v1` | `/api/v1/quotes`, `/api/v1/meditations/{id}/log` |
| **Environment variables** | `UPPER_SNAKE_CASE` with service prefix | `SATTVA_DATABASE_URL`, `SATTVA_AI_LLM_MODEL` |
