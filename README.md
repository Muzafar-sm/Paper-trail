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

WebSocket: `ws://127.0.0.1:1234` · Admin health: http://127.0.0.1:1235/health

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
| `COLLAB_ADMIN_URL` | backend | Collab HTTP base for revoke notify |
| `API_URL` | collab | FastAPI base URL |
| `PORT` | collab | Collab listen port (default 1234) |
| `VITE_API_URL` | frontend | FastAPI URL |
| `VITE_COLLAB_URL` | frontend | `ws://…` collab URL |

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

## Deploy

1. **Database:** Supabase Postgres; set `DATABASE_URL`.
2. **API:** Deploy `backend/` — `uvicorn app.main:app --host 0.0.0.0 --port $PORT`.
3. **Collab:** Deploy `collab/` Node service — `npm start`. Set `JWT_SECRET`, `COLLAB_INTERNAL_SECRET`, `API_URL`.
4. **Frontend:** Deploy `frontend/` — set `VITE_API_URL` and `VITE_COLLAB_URL` (use `wss://` in production).

## Docs

- [ARCHITECTURE.md](ARCHITECTURE.md) — models, save/auth/collab design
- [AI_WORKFLOW.md](AI_WORKFLOW.md) — AI usage notes
- [SUBMISSION.md](SUBMISSION.md) — shipped vs cut
