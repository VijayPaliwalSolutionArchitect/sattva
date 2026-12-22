# Sattva — System Architecture

> **Version:** 1.0.0  
> **Status:** Active Development  
> **Brand Identity:** Azure `#007FFF` · Dark Bento · Editorial Serif  

## 1. Architectural Vision & Guiding Principles

**Sattva** ("inner essence") is a free, cross-platform companion to Osho's talks, quotes, meditations, and books. The system is engineered around five non-negotiable architectural principles:

1. **Strict Separation of Concerns:**
   - **Content & User Core (`services/api`)** is isolated from **AI Reasoning & RAG (`services/ai`)**. LLM latency, token budgets, or provider outages never degrade content browsing, audio playback, or user saves.
   - **Shared Contracts (`packages/shared`)** act as the single source of truth for design tokens (`#007FFF` Azure system), TypeScript domain types, API error codes, and meditation stage metadata.
2. **Clean / Layered Architecture:**
   - Both Python services follow a strict four-layer boundary: `domain` (entities, value objects, interfaces) → `application` (use cases, DTOs, orchestration) → `infrastructure` (SQLAlchemy/asyncpg, Redis, S3, LLM providers) → `presentation` (FastAPI routers, SSE streams, RFC 7807 error handlers).
3. **Configuration-Driven Everything:**
   - Zero hardcoded magic numbers, URLs, rate limits, feature flags, or model names. Every service exposes a strongly typed, environment-backed `Settings` object (Pydantic `BaseSettings` on backend; typed `env` + `config` modules on frontends) with `.env.example` templates.
4. **Guest-First, Sync-Ready:**
   - Users can read, listen, search, meditate, and save immediately without signing up (via device-scoped guest tokens and local storage). Upgrading to an authenticated account (Email OTP or OAuth) seamlessly migrates guest saves and playback progress.
5. **Grounded AI with Provenance:**
   - The AI Sidecar (`Sattva Companion`) answers **only** from retrieved transcript chunks (`pgvector` cosine similarity + `tsvector` keyword boost), always cites `[Talk Title, Year]` with `start_ms` deep-links, enforces medical/crisis guardrails, and never impersonates Osho in the first person.

---

## 2. High-Level System Topology

```mermaid
flowchart TB
    subgraph Clients["Clients (TypeScript Strict)"]
        Mobile["apps/mobile<br/>Expo SDK 52+ · React Native · Expo Router"]
        Web["apps/web<br/>React 18 · Vite · Tailwind CSS"]
    end

    subgraph Shared["Shared Packages"]
        Tokens["packages/shared<br/>Azure Design Tokens · Domain Types · Constants"]
    end

    Mobile -.-> Tokens
    Web -.-> Tokens

    subgraph Edge["Edge / Gateway"]
        Nginx["Nginx / CDN<br/>TLS 1.3 · Range Requests · Rate Limiting"]
    end

    Mobile -->|HTTPS / JSON / SSE| Nginx
    Web -->|HTTPS / JSON / SSE| Nginx

    subgraph Services["Backend Services (Python 3.12 · FastAPI)"]
        CoreAPI["services/api (Core API)<br/>Auth · Quotes · Talks · Works · Saved · Meditations · Progress"]
        AISidecar["services/ai (AI Sidecar)<br/>Hybrid RAG · Guardrails · Tool Belt · SSE Stream"]
    end

    Nginx -->|/api/v1/*| CoreAPI
    Nginx -->|/api/v1/ask*| AISidecar

    subgraph Data["Data & Storage Layer"]
        PG[("PostgreSQL 16<br/>pgvector · pg_trgm · tsvector")]
        Redis[("Redis 7<br/>Cache · Rate Limits · OTP · Queues")]
        S3[("S3 / R2 Object Storage<br/>Audio AAC/HLS · Video · Cover Art")]
        LLM["OpenAI-Compatible LLM<br/>Chat + 1024-dim Embeddings"]
    end

    CoreAPI --> PG
    CoreAPI --> Redis
    CoreAPI --> S3
    AISidecar -->|Read-only Content / RW Chat| PG
    AISidecar --> Redis
    AISidecar --> LLM
```

---

## 3. Service Boundaries & Responsibilities

### 3.1 `services/api` — Core Platform API
- **Domain:** Immutable content (`works`, `talks`, `segments`, `quotes`, `themes`), mutable user state (`users`, `collections`, `saved_items`, `progress`, `meditation_sessions`), and content reporting.
- **Auth:** Passwordless Email OTP (hashed, single-use, rate-limited), Guest device-token accounts with seamless upgrade migration, and JWT access (15 min) + rotating refresh tokens.
- **Search:** PostgreSQL `tsvector` GIN-indexed full-text search with `pg_trgm` fuzzy similarity fallback.
- **Media:** Signed, expiring URLs (24 h) for S3/R2 audio & video assets; range-request friendly.
- **Error Contract:** Uniform RFC 7807 `application/problem+json` responses with stable machine codes (`AUTH_401`, `RATE_429`, `NOT_FOUND_404`, `VALIDATION_422`).

### 3.2 `services/ai` — Agentic AI Sidecar ("Sattva Companion")
- **Isolation:** Independent FastAPI process sharing PostgreSQL (read-only access to content/embeddings; read-write to `chat_threads` and `chat_messages`).
- **Hybrid Retrieval:** Single-query CTE combining `pgvector` HNSW cosine similarity (`<=>`) and `tsvector` keyword rank (`ts_rank_cd`), reranked to top 4–6 transcript chunks.
- **Guardrail Layer:** Pre-flight prompt-injection and medical/psychiatric/crisis keyword detection with compassionate professional-help handoff; PII scrubbing before persistence.
- **Tool Belt:** Agentic function calls (`search_archive`, `open_talk_at`, `save_to_collection`, `log_meditation_reminder`, `get_daily_quote`) streamed via SSE `action` events.
- **Model-Agnostic:** Configured via `LLM_BASE_URL`, `LLM_API_KEY`, `LLM_CHAT_MODEL`, and `LLM_EMBEDDING_MODEL`, with a built-in deterministic grounded fallback mode when running offline/without an API key during local development.

### 3.3 `apps/web` — Web Application
- **Stack:** React 18 + Vite + TypeScript + Tailwind CSS + TanStack Query v5 + Zustand.
- **Parity:** Mirrors all core mobile destinations (`Home`, `Archive`, `Corpus`, `Saved`, `Meditations`, `Ask` two-column chat with sources sidebar, `Reading Room`, `Talk Detail` + persistent HTML5 Audio Player with synced transcript, `Settings`).
- **Accessibility:** WCAG 2.2 AA contrast, semantic landmarks, keyboard navigation, focus-visible rings, and `prefers-reduced-motion` support.

### 3.4 `apps/mobile` — Cross-Platform Mobile App
- **Stack:** Expo SDK 52+ + React Native 0.76 + TypeScript strict + Expo Router.
- **Navigation:** Floating translucent pill bottom nav (`Home · Archive · [Center Azure FAB: Ask] · Corpus · Saved`) matching the exact Stitch design pack (`SP-01` to `SP-16`).
- **Audio & Offline:** Background audio playback, lock-screen metadata, offline quote cache, and local staged meditation timers with bell cues.

---

## 4. Design System Architecture (Azure `#007FFF`)

All visual tokens originate in `packages/shared/src/tokens/` and are consumed by both Tailwind CSS (`apps/web`) and React Native `StyleSheet` (`apps/mobile`):

| Token | Hex / Value | Role |
|---|---|---|
| `azure.500` | `#007FFF` | Primary CTAs, links, active nav, brand accent |
| `azure.700` | `#0057B8` | Headings, pressed states, deep gradient stop |
| `azure.300` | `#339DFF` | Icons, badges, highlights, light gradient stop |
| `azure.200` | `#66B2FF` | Pale accents, active nav dot, search match highlight |
| `azure.050` | `#E6F2FF` | Mist surface (light mode background / active transcript text) |
| `ink.950` | `#0A1626` | Dark mode level-0 base canvas |
| `ink.850` | `#132436` | Dark mode level-1 card surface |
| `ink.750` | `#1B3049` | Dark mode level-2 elevated surface |
| `border.subtle` | `rgba(51, 157, 255, 0.28)` | 1px glassmorphic card border |
| `font.serif` | `Fraunces` / `Playfair Display` | Quotes, editorial headlines, titles |
| `font.sans` | `Inter` | UI controls, eyebrows (`11px`, `+8%` tracking, uppercase), tabular numerals |
