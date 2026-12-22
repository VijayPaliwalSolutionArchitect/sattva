# Sattva — VS Code Setup & Local Running Guide

This guide covers configuring **Visual Studio Code** for the Sattva monorepo and running all services (`services/api`, `services/ai`, `apps/web`, `apps/mobile`) locally.

---

## 1. Recommended VS Code Extensions

The repository includes `.vscode/extensions.json`. When you open the `Sattva` folder in VS Code, click **"Install All"** when prompted, or install these manually:

- **Python** (`ms-python.python`) & **Pylance** (`ms-python.vscode-pylance`)
- **Ruff** (`charliermarsh.ruff`) — fast Python linting & formatting
- **ESLint** (`dbaeumer.vscode-eslint`) & **Prettier** (`esbenp.prettier-vscode`)
- **Tailwind CSS IntelliSense** (`bradlc.vscode-tailwindcss`)
- **Docker** (`ms-azuretools.vscode-docker`)

---

## 2. Workspace Configuration (`.vscode/`)

Pre-configured files are committed in `.vscode/`:
- `.vscode/settings.json`: Points Python to `.venv`, enables format-on-save, and configures Tailwind CSS IntelliSense.
- `.vscode/launch.json`: One-click **Run & Debug** profiles (`F5`) for:
  - **Sattva Core API (`services/api`)** on port `8000`
  - **Sattva AI Sidecar (`services/ai`)** on port `8001`
  - **Full Backend Compound** (launches both Core API + AI Sidecar together)

---

## 3. Step-by-Step Local Setup

### Step 1: Clone & Open in VS Code
```bash
git clone https://github.com/VijayPaliwalSolutionArchitect/sattva.git
cd sattva
code .
```

### Step 2: Node.js Workspace Setup (Shared + Web + Mobile)
```bash
npm install
npm run build:shared
```

### Step 3: Python Virtual Environment Setup (Core API + AI Sidecar)
On **Windows (PowerShell)**:
```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install --upgrade pip
.\.venv\Scripts\python.exe -m pip install fastapi "uvicorn[standard]" "sqlalchemy[asyncio]" asyncpg aiosqlite alembic pydantic pydantic-settings pyjwt redis pgvector python-multipart httpx pytest pytest-asyncio ruff
```

On **macOS / Linux**:
```bash
python3 -m venv .venv
source .venv/bin/activate
pip install --upgrade pip
pip install fastapi "uvicorn[standard]" "sqlalchemy[asyncio]" asyncpg aiosqlite alembic pydantic pydantic-settings pyjwt redis pgvector python-multipart httpx pytest pytest-asyncio ruff
```

### Step 4: Environment Files
Copy the `.env.example` templates:
```powershell
Copy-Item services/api/.env.example services/api/.env
Copy-Item services/ai/.env.example services/ai/.env
Copy-Item apps/web/.env.example apps/web/.env
```

---

## 4. Running the Project Locally

### Option A: Zero-Docker Quick Mode (SQLite + Local Dev Servers)
Open 3 integrated terminals in VS Code:

1. **Terminal 1 — Core API (`http://localhost:8000`)**:
   ```powershell
   cd services/api
   ..\..\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
   ```
   *(Auto-creates `sattva_dev.db` and seeds the initial Osho corpus on startup.)*

2. **Terminal 2 — AI Sidecar (`http://localhost:8001`)**:
   ```powershell
   cd services/ai
   ..\..\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8001
   ```

3. **Terminal 3 — Web App (`http://localhost:5173`)**:
   ```powershell
   npm run dev:web
   ```

4. *(Optional)* **Terminal 4 — Mobile App (Expo)**:
   ```powershell
   cd apps/mobile
   npx expo start
   ```

### Option B: Full Docker Compose Stack (PostgreSQL 16 + pgvector + Redis 7)
```bash
docker compose up --build
```
- Core API Swagger UI: `http://localhost:8000/docs`
- AI Sidecar Swagger UI: `http://localhost:8001/docs`
- Postgres 16 (`pgvector` + `pg_trgm`): `localhost:5432`
- Redis 7: `localhost:6379`
