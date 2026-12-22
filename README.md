# Sattva — Osho's Wisdom, Free for All

A cross-platform companion to Osho's talks, quotes, meditations, and books — engineered with a dark-mode **Azure `#007FFF` Bento** design system, editorial serif typography (`Fraunces` + `Inter`), a Clean-Architecture **FastAPI** core API, an isolated **AI Sidecar** RAG companion, **React + Vite** web app, and **Expo React Native** mobile app.

## Documentation

All architecture, database, API, milestone, and developer guides live in [`docs/`](./docs/):

- [01 — System Architecture](./docs/01-ARCHITECTURE.md)
- [02 — Project Structure & Naming Conventions](./docs/02-PROJECT-STRUCTURE.md)
- [03 — Database Design & API Specification](./docs/03-DATABASE-AND-API.md)
- [04 — Milestones, Roadmap & Developer Runbook](./docs/04-MILESTONES-AND-ROADMAP.md)
- [05 — Codebase & Configuration Guide](./docs/05-CODEBASE-GUIDE.md)
- [Google Stitch Prompt Pack](./docs/sattva_stitch_prompts.md)
- [Product Requirements Document (PDF)](./docs/Sattva_PRD.pdf)

## Quick Start

```bash
# 1. Start PostgreSQL 16 (pgvector + pg_trgm), Redis 7, Core API, and AI Sidecar
docker compose up --build

# 2. Or run frontend locally
npm install
npm run build:shared
npm run dev:web
```
