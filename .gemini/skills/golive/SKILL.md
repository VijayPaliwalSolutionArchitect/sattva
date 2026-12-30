---
name: golive
description: >-
  Full end-to-end release & deployment pipeline triggered by /golive: verifies all
  checks, executes /repoupdate to ensure the latest code is committed and pushed to
  GitHub, then deploys Web & Backend to the VPS (103.212.120.81) and Mobile to
  Expo EAS / App Stores directly from the verified GitHub commit.
---

# `/golive` — Verify, Push to GitHub (`/repoupdate`), and Deploy Web + Mobile

Use this workflow whenever shipping a release from local development to **GitHub**, **VPS Web/API Production**, and **Expo Mobile (EAS Build / OTA Update / Store Submit)**.

---

## Phase 1: Pre-Flight Verification & GitHub Sync (`/repoupdate`)

1. **Cleanliness & Security Check**:
   - Run `git status` and ensure no `.env`, credentials, `.db`, `.venv/`, or `.expo/` caches are staged.
   - Verify `.gitignore` covers build artifacts and secrets.
2. **Full-Stack Verification**:
   - **Shared & Web**: `npm run typecheck && npm run build:web`
   - **Mobile**: `npx tsc --noEmit` in `apps/mobile` (and `npx expo install --check`)
   - **Backend (`services/api` / `services/ai`)**: `.venv\Scripts\python.exe -m pytest tests -q`
3. **Commit & Push to GitHub (`/repoupdate`)**:
   - Follow `repoupdate`: craft a rich Conventional Commit message summarizing all upgrades and verified checks, commit, and push to `origin/main`.
   - Record the pushed commit SHA (`git rev-parse --short HEAD`) — **GitHub is the single source of truth** for all deployments below.

---

## Phase 2: Deploy Web & Backend from GitHub to VPS (`103.212.120.81`)

Follow `milesweb-vps-deploy` (`vijaydev@103.212.120.81`):
1. Connect to VPS (`vijaydev@103.212.120.81`) and pull the verified commit from GitHub (`git pull origin main` in the server app directory, or build & upload `apps/web/dist/`).
2. Update Python/Node dependencies and run database migrations if needed.
3. Restart API / AI backend services (`pm2` / `systemd`) and verify local health (`curl http://127.0.0.1:8000/health`).
4. Validate NGINX (`sudo nginx -t && sudo systemctl reload nginx`) and verify SSL (`certbot` / HTTPS) on the live domain (e.g. `https://sattva.shivamitai.com`).

---

## Phase 3: Deploy Mobile from GitHub (`apps/mobile` via Expo EAS)

1. Verify `apps/mobile/eas.json` (`preview` / `production` profiles) and `apps/mobile/app.json` (`version`, `ios.bundleIdentifier`, `android.package`).
2. Ensure `EXPO_PUBLIC_API_BASE_URL` and `EXPO_PUBLIC_AI_BASE_URL` point to the live HTTPS backend domain (never `localhost` or a LAN IP).
3. Run the appropriate Expo release command:
   - **JS/UI-only OTA Update** (existing binary): `eas update --branch production --message "<commit summary>"`
   - **Full Native Binary Build**: `eas build --platform all --profile production`
   - **Store Submission**: `eas submit --platform all --latest`

---

## Phase 4: Post-Deploy Smoke Check & Release Report

1. Confirm Web HTTPS (`200 OK`), API `/health`, and Mobile EAS build/update URLs.
2. Report the exact **GitHub Commit SHA**, **Live Web URL**, **API Health**, and **EAS Mobile Build/Update Link**.
