# Papertrail

Collaborative document editor with sharing permissions and real-time CRDT editing (Yjs + Hocuspocus).

**Stack:** React + TypeScript + Vite + Tailwind + Tiptap + Yjs · FastAPI · SQLAlchemy · Hocuspocus · Postgres (Supabase) · Pytest · Playwright

## Quick start (three processes)

### 1. Backend API (`:8000`)

```bash
cd backend
python -m venv .venv
# Windows
.venv\Scripts\activate
# macOS/Linux
source .venv/bin/activate

pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

### 2. Collaboration server (`:1234`)

```bash
cd collab
npm install
# copy .env.example → .env (JWT_SECRET must match backend)
npm run dev
```

WebSocket and admin HTTP share one port: `ws://127.0.0.1:1234` · health: http://127.0.0.1:1234/health

### 3. Frontend (`:5173`)

```bash
cd frontend
npm install
# ensure .env has:
# VITE_API_URL=http://localhost:8000
# VITE_COLLAB_URL=ws://localhost:1234
npm run dev
```

App: http://localhost:5173

## Authentication

- Email/password signup and signin (bcrypt + JWT Bearer)
- Demo one-click login on `/signin`: Continue as Alice / Bob / Carol
- WebSocket collab connections use the same JWT

| Name | Email | Role on sample doc |
|------|-------|--------------------|
| Alice Writer | alice@papertrail.demo | Owner |
| Bob Editor | bob@papertrail.demo | Edit |
| Carol Viewer | carol@papertrail.demo | View |

Optional demo password: `demo-pass-123` (assessment only).

## Real-time collaboration

- Tiptap + Yjs CRDT; Hocuspocus WebSocket sync
- Named carets / presence avatars / connection status
- Yjs binary state is authoritative; `documents.content` is a denormalized Tiptap JSON mirror
- Share revoke disconnects active collab sessions
- Version snapshots + owner restore (re-seeds Yjs from restored JSON)

## Environment

| Variable | Where | Purpose |
|----------|-------|---------|
| `DATABASE_URL` | backend | Postgres URL (defaults to SQLite) |
| `CORS_ORIGINS` | backend | Allowed frontend origins |
| `JWT_SECRET` | backend + collab | Shared JWT signing secret |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | backend | Token lifetime |
| `COLLAB_INTERNAL_SECRET` | backend + collab | Internal persist/admin auth |
| `COLLAB_ADMIN_URL` | backend | Collab HTTP base for revoke notify (same origin as the WebSocket port) |
| `API_URL` | collab | FastAPI base URL |
| `PORT` | collab | Listen port (local 1234; Render assigns `$PORT`) |
| `COLLAB_ALLOWED_ORIGINS` | collab | Comma-separated browser origins allowed to upgrade to WebSocket |
| `VITE_API_URL` | frontend | FastAPI URL (build-time) |
| `VITE_COLLAB_URL` | frontend | Collaboration WebSocket URL (build-time). `ws://` locally, `wss://` in production |

See [`.env.example`](.env.example).

## Tests

```bash
# Backend
cd backend && pytest -q

# Collab seed unit test
cd collab && npm test

# Frontend build
cd frontend && npm run build

# E2E (API + collab must already be running)
cd frontend
npx playwright install chromium
npx playwright test
```

## Production deploy

Three services, one Supabase Postgres. Do not commit `.env` files.

| Service | Host | Root directory | Build | Start |
|---------|------|----------------|-------|-------|
| Frontend | Vercel | `frontend` | `npm run build` | static `dist` (Vite preset) |
| API | Render | `backend` | `pip install -r requirements.txt` | `uvicorn app.main:app --host 0.0.0.0 --port $PORT` |

The API is pinned to Python 3.11.11 in `.python-version` (repo root and `backend/`). Render does not read `runtime.txt`. You can also set the Render env var `PYTHON_VERSION=3.11.11`, which takes precedence.
| Collab | Render | `collab` | `npm install` | `npm start` |

`frontend/vercel.json` rewrites client routes to `index.html`. Vercel must set `VITE_API_URL` and `VITE_COLLAB_URL` **before** the build; Vite bakes them into the bundle.

### Environment

**Backend (Render)**

| Variable | Purpose |
|----------|---------|
| `DATABASE_URL` | Supabase Postgres. Driver is `psycopg2`. Example: `postgresql+psycopg2://postgres:PASSWORD@db.PROJECT.supabase.co:5432/postgres?sslmode=require` |
| `CORS_ORIGINS` | Exact Vercel origin, e.g. `https://papertrail.vercel.app` (no trailing slash) |
| `JWT_SECRET` | Same long random string as the collab service |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | Optional. Default 10080 |
| `COLLAB_INTERNAL_SECRET` | Same secret as collab. Required on `/admin/disconnect` and internal Yjs persist |
| `COLLAB_ADMIN_URL` | Public collab base URL, e.g. `https://papertrail-collab.onrender.com` (same port as WebSocket; Render terminates TLS) |

**Collab (Render)**

| Variable | Purpose |
|----------|---------|
| `PORT` | Set by Render. The process listens on `0.0.0.0:$PORT` for both WebSocket upgrades and HTTP |
| `API_URL` | Public FastAPI URL, e.g. `https://papertrail-api.onrender.com` |
| `JWT_SECRET` | Same value as the backend |
| `COLLAB_INTERNAL_SECRET` | Same value as the backend |
| `COLLAB_ALLOWED_ORIGINS` | Vercel origin, e.g. `https://papertrail.vercel.app` |

**Frontend (Vercel, build-time)**

| Variable | Purpose |
|----------|---------|
| `VITE_API_URL` | Public FastAPI URL, `https://…` |
| `VITE_COLLAB_URL` | Public collab WebSocket URL, `wss://papertrail-collab.onrender.com` |

### Database

There is no Alembic command. On startup the API runs `create_all` plus additive `ALTER TABLE` for missing columns. Existing rows are not dropped. Point `DATABASE_URL` at the Supabase database before the first boot.

### Collab HTTP

`GET /health` and `POST /admin/disconnect` are served on the same port as the WebSocket. Disconnect requires header `X-Internal-Secret`. There is no separate public admin port. Set `COLLAB_ALLOWED_ORIGINS` so browser WebSocket upgrades from other sites are rejected.

TXT/MD import is parsed in memory and stored as document JSON in Postgres. Nothing is written to the local disk.

## Docs

- [ARCHITECTURE.md](ARCHITECTURE.md) — models, save/auth/collab design
- [AI_WORKFLOW.md](AI_WORKFLOW.md) — AI usage notes
- [SUBMISSION.md](SUBMISSION.md) — shipped vs cut
