# JurisAI — AI Legal Research Platform v2.0

> Production-grade transformation of the Judgement repository.
> From a static Flask app with hardcoded data → a full FastAPI + React legal intelligence platform.

---

## What Changed

| Before | After |
|---|---|
| Flask app, 1 route | FastAPI with modular routes |
| 100% hardcoded data in `dashboard_app.py` | SQLite database seeded from real PDFs |
| Static HTML template | React 18 SPA with Recharts analytics |
| No auth | JWT login/register |
| No AI chat | Gemini RAG chat with FAISS context |
| No upload | PDF upload → text extraction → indexing |
| Fake stats | Real analytics from 58 indexed judgments |

---

## Project Structure

```
jurisai/
├── backend/
│   ├── api/routes/
│   │   ├── auth.py          # POST /api/auth/login, /register, GET /me
│   │   ├── cases.py         # GET /api/cases, /cases/stats, /cases/search, POST /cases/semantic-search
│   │   └── ai_chat.py       # POST /api/chat, /upload, GET /api/uploads
│   ├── ai/
│   │   └── ai_service.py    # FAISS semantic search + Gemini RAG
│   ├── auth/
│   │   └── jwt_auth.py      # JWT encode/decode + FastAPI deps
│   ├── database/
│   │   └── models.py        # SQLAlchemy models (Case, User, Bookmark, ChatSession, UploadedFile)
│   ├── services/
│   │   └── ingestion.py     # PDF reader → metadata extractor → DB seeder
│   └── main.py              # FastAPI app + startup (auto-ingest)
│
├── frontend/
│   ├── src/
│   │   ├── pages/           # Dashboard, Search, CaseDetail, AIChat, Analytics, Upload, Login
│   │   ├── components/      # Layout (sidebar + header)
│   │   ├── services/api.js  # Axios API layer
│   │   └── hooks/useAuth.js # Zustand auth store
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
│
├── requirements.txt
├── .env.example
└── README.md
```

---

## Quick Start

### Prerequisites
- Python 3.10+
- Node.js 18+
- The original `Judgement/` folder in the same directory (with PDFs)

---

### 1. Clone & set up environment

```bash
# From the directory containing both Judgement/ and jurisai/
cp jurisai/.env.example jurisai/.env
# Edit .env — add your GEMINI_API_KEY (optional, chat works without it)
```

### 2. Install Python dependencies

```bash
cd jurisai
pip install -r requirements.txt
```

### 3. Start the backend

```bash
# From the jurisai/ directory
uvicorn backend.main:app --reload --port 8000
```

On first startup, the backend will:
1. Create `jurisai.db` (SQLite)
2. Read all 58 PDFs from the judgments folder
3. Extract text + metadata (court, year, sections, topic)
4. Seed the `cases` table
5. Start serving on http://localhost:8000

### 4. Install & start frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend runs at **http://localhost:5173**

---

## API Reference

### Auth
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Create account → returns JWT |
| POST | `/api/auth/login` | Login → returns JWT |
| GET  | `/api/auth/me` | Get current user |

### Cases
| Method | Endpoint | Description |
|---|---|---|
| GET  | `/api/cases` | List cases (pagination + filters) |
| GET  | `/api/cases/{id}` | Case detail with full text |
| GET  | `/api/cases/stats` | Analytics: by_topic, by_year, top_sections |
| GET  | `/api/cases/search?q=...` | Keyword full-text search |
| POST | `/api/cases/semantic-search` | FAISS vector search |
| POST | `/api/cases/{id}/bookmark` | Toggle bookmark (auth required) |
| POST | `/api/cases/{id}/summarize` | AI-generate summary (Gemini) |

### AI Chat
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/chat` | Send message, get RAG response |
| GET  | `/api/chat/{session_id}/history` | Load chat history |
| DELETE | `/api/chat/{session_id}` | Clear session |

### Upload
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/upload` | Upload PDF → extract → index |
| GET  | `/api/uploads` | List uploaded files |

### Interactive docs
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

---

## Features

- **58 real Supreme Court of India judgments** fully indexed
- **Semantic search** via pre-built FAISS index from the original repo
- **AI chat** with RAG — retrieves relevant cases before calling Gemini
- **Real analytics** — year trends, topic distribution, section frequency
- **JWT auth** — register, login, protected bookmarks
- **PDF upload** — upload new judgments, extract text, auto-index
- **Case detail pages** with AI-powered summaries
- **No hardcoded data anywhere** — all served from SQLite via FastAPI

---

## Adding Gemini AI

1. Get a free API key at https://aistudio.google.com/app/apikey
2. Add to `.env`: `GEMINI_API_KEY=your_key_here`
3. Restart backend

Without a key, the AI chat still works using FAISS-retrieved case summaries as fallback.

---

## Production Upgrade Path

```bash
# Switch to PostgreSQL
DATABASE_URL=postgresql://user:pass@host:5432/jurisai

# Build frontend
cd frontend && npm run build
# Then FastAPI serves the React build at /

# Deploy backend
uvicorn backend.main:app --host 0.0.0.0 --port 8000 --workers 4
```
