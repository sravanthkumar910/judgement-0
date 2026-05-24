"""
JurisAI — FastAPI Backend
Run: uvicorn backend.main:app --reload --port 8000
"""
import logging
import os
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pathlib import Path

from backend.database.models import init_db, SessionLocal
from backend.api.routes.auth      import router as auth_router
from backend.api.routes.cases     import router as cases_router
from backend.api.routes.ai_chat   import router as ai_router
from backend.api.routes.analytics import router as analytics_router
from backend.api.routes.user      import router as user_router
from backend.api.routes.extras    import router as extras_router

logging.basicConfig(level=logging.INFO, format="%(name)s | %(levelname)s | %(message)s")
logger = logging.getLogger("jurisai")


@asynccontextmanager
async def lifespan(app: FastAPI):
    # ── Startup ──────────────────────────────────────────────────────────────
    logger.info("Initialising database…")
    init_db()

    # Seed cases from PDF judgments (skips if already present)
    try:
        from backend.services.ingestion import ingest_all, JUDGMENTS_DIR
        db = SessionLocal()
        n = ingest_all(db, JUDGMENTS_DIR)
        db.close()
        if n:
            logger.info(f"Ingested {n} new cases on startup")
        else:
            logger.info("Database already seeded, skipping ingestion")
    except Exception as e:
        logger.warning(f"Startup ingestion failed (non-fatal): {e}")

    yield
    # ── Shutdown ─────────────────────────────────────────────────────────────
    logger.info("Shutting down JurisAI backend")


app = FastAPI(
    title       = "JurisAI — Legal Intelligence API",
    description = "Production-grade Indian legal research platform",
    version     = "2.0.0",
    lifespan    = lifespan,
)

# ── CORS ──────────────────────────────────────────────────────────────────────
FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:5173")
app.add_middleware(
    CORSMiddleware,
    allow_origins     = [FRONTEND_URL, "http://localhost:3000", "http://localhost:5173"],
    allow_credentials = True,
    allow_methods     = ["*"],
    allow_headers     = ["*"],
)

# ── Routers ───────────────────────────────────────────────────────────────────
app.include_router(auth_router)
app.include_router(cases_router)
app.include_router(ai_router)
app.include_router(analytics_router)
app.include_router(user_router)
app.include_router(extras_router)


# ── Health check ──────────────────────────────────────────────────────────────
@app.get("/api/health")
def health():
    return {"status": "ok", "service": "JurisAI"}


# ── Serve React build (production) ────────────────────────────────────────────
DIST_DIR = Path(__file__).parent.parent / "frontend" / "dist"
if DIST_DIR.exists():
    app.mount("/assets", StaticFiles(directory=DIST_DIR / "assets"), name="assets")

    @app.get("/{full_path:path}")
    def serve_spa(full_path: str):
        index = DIST_DIR / "index.html"
        return FileResponse(str(index))
