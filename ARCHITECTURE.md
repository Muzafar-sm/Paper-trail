# Papertrail Architecture

Collaborative document editor with **sharing permissions** and **real-time CRDT editing** (Yjs + Hocuspocus).

## Stack

| Layer | Choice |
|-------|--------|
| Frontend | React + TypeScript + Vite + Tailwind + Tiptap + Yjs |
| API | FastAPI + SQLAlchemy + JWT |
| Collab | Hocuspocus (Node) WebSocket server |
| Database | PostgreSQL (Supabase) via `DATABASE_URL`; SQLite for local/tests |
| Auth | Email/password + demo one-click login; JWT Bearer |

## System diagram

```
React (Tiptap+Yjs) --REST JWT--> FastAPI --> Postgres/SQLite
       |                              ^
       |                              | authorize / persist hooks
       +-----WebSocket JWT----> Hocuspocus
```

## Source of truth for document body

- **Authoritative:** Yjs binary state in `document_collab_states.state`
- **Denormalized mirror:** `documents.content` (Tiptap JSON) updated by collab persistence (not client keystroke PATCH)
- **Metadata** (title, shares, ownership): FastAPI REST as before
- Legacy docs: on first collab open, seed Y.Doc from `documents.content` once (idempotent)

## Data models

### User
`id`, `email`, `display_name`, `password_hash`, `is_demo`, `created_at`

### Document
`id`, `title`, `content` (Tiptap JSON mirror), `owner_id`, timestamps

### DocumentShare
`document_id`, `user_id`, `permission` ∈ {view, edit}, unique (document_id, user_id)

### DocumentCollabState
`document_id` PK/FK, `state` BLOB (Yjs snapshot), `updated_at`

### DocumentVersion
`id`, `document_id`, `author_id`, `content` JSON, `label`, `created_at`

## Access rules

| Action | Owner | Edit | View | Other |
|--------|-------|------|------|-------|
| REST read / WS connect | yes | yes | yes | no |
| Edit body (Yjs writes) | yes | yes | no | no |
| Rename title | yes | yes | no | no |
| Delete / manage shares | yes | no | no | no |
| Restore version | yes | no | no | no |

JWT identity is verified on REST and WebSocket. Client-supplied roles are never trusted. Share revoke disconnects active collab sessions.

## Collaboration flow

1. Client loads doc metadata via REST.
2. `HocuspocusProvider` connects with JWT; document name = document UUID.
3. Collab server verifies JWT, calls `GET /api/collab/authorize/{id}`.
4. Loads/stores Yjs state via internal FastAPI persistence endpoints.
5. Awareness carries `{ userId, name, color }` for carets and presence.

## Services to run locally

1. FastAPI `:8000`
2. Hocuspocus collab WebSocket and admin HTTP on the same port (`:1234` locally, Render `$PORT` in production)
3. Vite frontend `:5173`

Provider is pinned to `@hocuspocus/provider@2.x` to match the Hocuspocus server major.

## Demo accounts

Alice (owner), Bob (edit), Carol (view) — fixed UUIDs, one-click demo login preserved.
