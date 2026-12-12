# AI Workflow

How AI assistance was used for this assessment build.

## Approach

1. **Architecture first** — Lock models, API contracts, access rules, and a 4-hour priority checklist before coding.
2. **Feature-by-feature** — Scaffold → models/seed/deps → API + pytest → frontend MVP → deploy polish.
3. **Constraints as prompts** — Explicitly ban overengineering, require backend access checks, demo accounts only, Tiptap JSON, TXT/MD import.

## Checkpoints

| Checkpoint | Human decision |
|------------|----------------|
| Collaboration model | Sharing + permissions, not realtime Yjs |
| Auth | `X-User-Id` + seeded demo users |
| DB | `DATABASE_URL` (Supabase Postgres); SQLite for local/tests |
| Cut list | No Docker, no pagination, no export |

## What AI did

- Scaffolded monorepo (Vite React TS + FastAPI)
- Implemented SQLAlchemy models, seed data, access helpers
- Implemented REST routers and import conversion
- Wrote Pytest access-matrix coverage
- Built React UI: switcher, list, Tiptap editor, share, import
- Authored README / ARCHITECTURE / SUBMISSION docs

## What stayed human-owned

- Product scope and time tradeoffs
- Acceptance of “sharing ≠ live collab”
- Final review of security (access on every document endpoint)
- Deploy target choice (env-based, platform-agnostic)

## Prompt patterns that worked

- “Minimal architecture, no unnecessary abstractions”
- “Enforce access in backend, not just UI”
- “Prioritized checklist; do not implement everything in one pass”
- “Meaningful automated tests for the access matrix”