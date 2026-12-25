# Sattva — Production VPS Deployment Guide

This guide covers deploying **Sattva** (`services/api`, `services/ai`, `apps/web`, PostgreSQL 16 + `pgvector`, Redis 7) on a Linux VPS (Ubuntu 24.04 LTS) with Docker Compose, Nginx reverse proxy, and automatic TLS 1.3 via Let's Encrypt.

---

## 1. Recommended VPS Sizing

| Tier | Specs | Suitable For |
|---|---|---|
| **Starter Launch** | 2 vCPU · 4 GB RAM · 80 GB NVMe | Up to ~10,000 MAU, ~900 talks metadata + embeddings |
| **Growth** | 4 vCPU · 8 GB RAM · 160 GB NVMe | Full 5,000-talk corpus + higher concurrent AI Sidecar streams |

> **Media Storage Note:** Audio/video files (`.m4a`, HLS segments) should live in **Cloudflare R2** or **AWS S3** behind a CDN, keeping the VPS database lean (< 5 GB).

---

## 2. Initial Server Hardening (Ubuntu 24.04)

```bash
# Update packages & install essentials
sudo apt update && sudo apt upgrade -y
sudo apt install -y curl git ufw nginx certbot python3-certbot-nginx

# Configure firewall
sudo ufw allow OpenSSH
sudo ufw allow 'Nginx Full'
sudo ufw enable
```

### Install Docker & Docker Compose Plugin
```bash
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker $USER
newgrp docker
```

---

## 3. Clone & Configure Production Secrets

```bash
sudo mkdir -p /opt/sattva && sudo chown $USER:$USER /opt/sattva
git clone https://github.com/VijayPaliwalSolutionArchitect/sattva.git /opt/sattva
cd /opt/sattva
```

Create production `.env` files (never commit `.env` to Git):

```bash
# Generate a strong 32-byte JWT secret
openssl rand -hex 32
```

1. **`services/api/.env`**:
   - `SATTVA_ENV=production`
   - `SATTVA_DEBUG=false`
   - `SATTVA_JWT_SECRET=<generated-hex-secret>`
   - `SATTVA_DATABASE_URL=postgresql+asyncpg://sattva:<STRONG_DB_PASSWORD>@postgres:5432/sattva`
   - `SATTVA_REDIS_URL=redis://redis:6379/0`
   - `SATTVA_CORS_ORIGINS=["https://sattva.yourdomain.com"]`
   - `SATTVA_GOOGLE_CLIENT_ID=<your-google-oauth-client-id>`
   - `SATTVA_AUTO_SEED_DEV_DATA=false` (run Alembic migrations + seed explicitly)

2. **`services/ai/.env`**:
   - `SATTVA_AI_ENV=production`
   - `SATTVA_AI_DEBUG=false`
   - `SATTVA_AI_DATABASE_URL=postgresql+asyncpg://sattva:<STRONG_DB_PASSWORD>@postgres:5432/sattva`
   - `SATTVA_AI_LLM_BASE_URL=https://api.openai.com/v1` (or your preferred OpenAI-compatible provider)
   - `SATTVA_AI_LLM_API_KEY=<your-llm-api-key>`
   - `SATTVA_AI_EMBEDDING_MODEL=BAAI/bge-m3` (cross-lingual retrieval)
   - `SATTVA_AI_CORS_ORIGINS=["https://sattva.yourdomain.com"]`

---

## 4. Build & Start Backend Services

```bash
# Build & launch Postgres, Redis, Core API, and AI Sidecar
POSTGRES_PASSWORD=<STRONG_DB_PASSWORD> docker compose up -d --build

# Run Alembic database migrations
docker compose exec api alembic upgrade head

# Seed initial curated corpus (idempotent)
docker compose exec api python -m app.infrastructure.db.seed
```

### Build Static Web Bundle (`apps/web`)
```bash
npm ci
npm run build --workspace=@sattva/shared
VITE_API_BASE_URL=https://sattva.yourdomain.com \
VITE_AI_BASE_URL=https://sattva.yourdomain.com \
VITE_GOOGLE_CLIENT_ID=<your-google-oauth-client-id> \
npm run build --workspace=@sattva/web
```
Copy `apps/web/dist/` to `/var/www/sattva`:
```bash
sudo mkdir -p /var/www/sattva
sudo cp -r apps/web/dist/* /var/www/sattva/
```

---

## 5. Nginx Reverse Proxy (with SSE Streaming Support)

Create `/etc/nginx/sites-available/sattva`:

```nginx
server {
    listen 80;
    server_name sattva.yourdomain.com;

    root /var/www/sattva;
    index index.html;

    # PWA Service Worker (must never be aggressively cached)
    location = /sw.js {
        add_header Cache-Control "no-cache, no-store, must-revalidate";
        try_files $uri =404;
    }

    # SPA routing for React Router
    location / {
        try_files $uri $uri/ /index.html;
    }

    # AI Sidecar SSE Streaming (/api/v1/ask)
    location /api/v1/ask {
        proxy_pass http://127.0.0.1:8001;
        proxy_http_version 1.1;
        proxy_set_header Connection "";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_buffering off;
        proxy_cache off;
        chunked_transfer_encoding on;
        proxy_read_timeout 120s;
    }

    # Core Platform API
    location /api/v1/ {
        proxy_pass http://127.0.0.1:8000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
}
```

Enable site & issue TLS 1.3 certificate:
```bash
sudo ln -s /etc/nginx/sites-available/sattva /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d sattva.yourdomain.com
```

---

## 6. Backups & Restore Drill

### Automated Nightly Backup (`cron`)
```bash
0 2 * * * docker compose -f /opt/sattva/docker-compose.yml exec -T postgres pg_dump -U sattva sattva | gzip > /opt/sattva/backups/sattva_$(date +\%F).sql.gz
```

### One-Command Restore Verification
```bash
gunzip -c /opt/sattva/backups/sattva_YYYY-MM-DD.sql.gz | docker compose exec -T postgres psql -U sattva -d sattva
```

---

## 7. Post-Deploy Smoke Test & Content Ingestion

```bash
# 1. Verify Core API & AI Sidecar health
curl -fsS https://sattva.yourdomain.com/api/v1/daily/quote
curl -fsS http://127.0.0.1:8001/health

# 2. Verify PWA manifest & Service Worker headers
curl -I https://sattva.yourdomain.com/sw.js
curl -fsS https://sattva.yourdomain.com/manifest.webmanifest

# 3. Zero-downtime update workflow on VPS
cd /opt/sattva && git pull origin main
docker compose up -d --build
docker compose exec api alembic upgrade head
```

---

## 7. Latest Production Verification Notes (`2026-12-25`)
- **SPA Static Build & Assets**: Build `apps/web` with `npm run build` (`dist/`), ensure Nginx/Caddy serves `try_files $uri /index.html` for React Router routes (`/archive`, `/paths`, `/corpus`, `/meditations`, `/journal`, `/saved`, `/ask`, `/radio`, `/wisdom-graph`), and verify `public/brand/logo.png` + `public/favicon.ico` are present.
- **Standalone Offline Mode**: When `services/api` is not deployed yet, `apps/web` automatically falls back to `fallbackCorpus.ts` without crashing.
