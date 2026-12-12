# Papertrail | Full Stack Product Engineer Assessment

## 1. Project Overview

**Papertrail** is a collaborative document editor that allows users to create, edit, organize, and share documents with other users. It supports rich-text editing, access control, and real-time collaboration.

The focus was to build a functional document workflow with a separate real-time collaboration layer.

## 2. Project Links

- **Live Application:** [INSERT VERCEL DEPLOYMENT URL]
- **Google Drive Folder:** [INSERT GOOGLE DRIVE FOLDER LINK]
- **Source Code:** https://github.com/Muzafar-sm/Paper-trail

The Google Drive folder contains the project walkthrough video, screenshots, architecture documentation, and AI workflow notes.

## 3. Test Accounts

The application includes seeded demo accounts for reviewing authentication and document-sharing flows.

| User | Role | Purpose |
|---|---|---|
| Alice | Owner | Create documents and manage sharing |
| Bob | Editor | Edit shared documents |
| Carol | Viewer | View shared documents |

**Access:** Use the demo login option on the sign-in page to access the seeded accounts.

If demo login is unavailable, use the following credentials:

- Alice: [INSERT VERIFIED CREDENTIALS]
- Bob: [INSERT VERIFIED CREDENTIALS]
- Carol: [INSERT VERIFIED CREDENTIALS]

Please use separate browser sessions when testing real-time collaboration.

## 4. Features Implemented

- User authentication with signup and login.
- Document creation and management.
- Rich-text editing using Tiptap.
- Automatic document saving.
- Document sharing with owner, editor, and viewer permissions.
- Access revocation.
- Real-time collaborative editing using Yjs and Hocuspocus.
- Live collaborator presence and named cursors.
- PostgreSQL-backed application data.

## 5. Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React, TypeScript, Vite |
| Rich-text Editor | Tiptap |
| Backend | Python, FastAPI |
| ORM | SQLAlchemy |
| Database | PostgreSQL, Supabase |
| Real-time Collaboration | Yjs, Hocuspocus |
| Authentication | JWT, bcrypt |
| Frontend Deployment | Vercel |
| Backend & Collaboration Deployment | Render |

## 6. Architecture Overview

The application is split into three main services:

1. **Frontend:** Handles the user interface, authentication flow, document dashboard, and editor.
2. **Backend:** Handles authentication, document CRUD operations, sharing, and permissions through REST APIs.
3. **Collaboration Service:** Uses Yjs and Hocuspocus over WebSockets for real-time document synchronization and collaborator presence.

Supabase PostgreSQL provides persistent storage for application data and collaboration data, according to the configured persistence layer.

## 7. How to Run Locally

### Prerequisites

- Node.js (compatible LTS version)
- Python 3.11
- PostgreSQL (or a compatible Supabase database)
- npm

### Backend

```bash
cd backend

python -m venv .venv

# Windows
.venv\Scripts\activate

# macOS/Linux
source .venv/bin/activate

pip install -r requirements.txt
```

Configure the backend environment variables in `backend/.env` using the provided environment template.

Start the API:

```bash
uvicorn main:app --reload --port 8000
```

### Frontend

```bash
cd frontend

npm install
```

Configure the frontend environment variables in `frontend/.env` with the local backend and collaboration URLs.

Start the development server:

```bash
npm run dev
```

### Collaboration Service

Navigate to the collaboration service directory:

```bash
cd [COLLABORATION_DIRECTORY]
npm install
```

Configure the required environment variables using the provided environment template, then start the service using the production or development script defined in `package.json`.

```bash
npm run dev
```

The local services should be configured to communicate using:

- Frontend: `http://localhost:5173`
- FastAPI: `http://localhost:8000`
- Hocuspocus: `ws://localhost:1234` (if using the default local WebSocket port)

Refer to the repository README for the exact environment variables and startup commands.

## 8. Current Status and Known Limitations

### Working

- Authentication and seeded demo access.
- Document creation, editing, and management.
- Rich-text formatting.
- Automatic saving.
- Document sharing and access roles.
- Real-time collaboration architecture using Yjs and Hocuspocus.
- Collaborator presence and named cursors.
- Separate frontend, backend, and collaboration deployments.

### Incomplete / Areas for Further Hardening

- Version history and document restoration.
- Comments and threaded discussions.
- Advanced document management and permission controls.
- Additional production-level testing around concurrent editing, reconnection, and persistence edge cases.

### What I Would Build Next With Another 2–4 Hours

1. Add document version history with the ability to restore previous versions.
2. Implement comments and threaded discussions.
3. Expand automated end-to-end tests for concurrent editing, reconnection, persistence, and permission revocation.
4. Improve error handling and production observability across the three services.

## 9. Testing

The project was tested with backend automated tests, frontend production builds, and browser-based collaboration testing.

The backend test suite passed 29 tests, and the frontend production build completed successfully during development. A Playwright test also verified the two-browser collaboration connection and presence flow.

These results should not be interpreted as complete verification of every production edge case.

## 10. Walkthrough

The Google Drive folder includes a recorded walkthrough demonstrating the main application flow, document editing, sharing, and real-time collaboration.

Thank you for reviewing Papertrail.