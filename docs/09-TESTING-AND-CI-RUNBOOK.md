# Sattva — Testing & CI/CD Runbook

## 1. Running All Checks Locally

### Backend Tests (`services/api` & `services/ai`)
```powershell
# Core API integration & contract tests
Push-Location services/api
..\..\.venv\Scripts\python.exe -m pytest -v
Pop-Location

# AI Sidecar guardrail & health tests
Push-Location services/ai
..\..\.venv\Scripts\python.exe -m pytest -v
Pop-Location
```

### Python Linting (`ruff`)
```powershell
.\.venv\Scripts\ruff.exe check services/api services/ai
```

### TypeScript & Production Web Build
```powershell
npm run build:shared
npm run typecheck
npm run build:web
```

---

## 2. CI Pipeline (`.github/workflows/ci.yml`)

Every push and pull request to `main` executes three parallel jobs:
1. `backend-api`: Python 3.12 + `pytest` in `services/api`
2. `ai-sidecar`: Python 3.12 + `pytest` in `services/ai`
3. `web-and-shared`: Node 22 + `npm run typecheck` + `npm run build:web`
