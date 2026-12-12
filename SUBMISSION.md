# Submission Notes

## What shipped

- Full-stack Papertrail monorepo (`frontend/` + `backend/` + `collab/`)
- JWT auth (signup/signin) + demo one-click Alice/Bob/Carol login
- Document CRUD, rename, sharing, TXT/MD import
- Real-time collaboration: Tiptap + Yjs + Hocuspocus
- Presence avatars, named carets, connection status
- Yjs persistence + legacy Tiptap JSON seed
- Share-revoke disconnects collab sessions
- Version snapshots + owner restore
- Pytest (29) + collab seed unit test + Playwright dual-browser smoke

## Intentionally cut

- Password reset / social login
- Docker Compose
- Pagination / folders / search
- Markdown export

## Known limits

- Three processes required locally (API, collab, Vite)
- JWT in localStorage (assessment-grade)
- Version restore clears Yjs state and re-seeds from JSON (clients should reconnect)
- Playwright e2e assumes API + collab already running

## How to verify

```bash
# API
cd backend && .venv\Scripts\activate && uvicorn app.main:app --reload --port 8000

# Collab
cd collab && npm start

# Frontend
cd frontend && npm run dev

# Tests
cd backend && pytest -q
cd collab && npm test
cd frontend && npm run build && npm run test:e2e
```

Open two browsers as Alice and Bob on the same shared document to see live edits and cursors.
