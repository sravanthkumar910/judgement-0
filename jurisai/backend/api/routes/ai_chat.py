"""
AI Chat routes + File Upload routes
"""
import os
import uuid
import shutil
from pathlib import Path
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy.orm import Session

from backend.database.models import get_db, ChatSession, Case, UploadedFile, User
from backend.auth.jwt_auth import get_current_user
from backend.ai.ai_service import chat_with_context, summarize_case, semantic_search

router = APIRouter(tags=["ai"])

UPLOADS_DIR = Path(os.getenv("UPLOADS_DIR", "./uploads"))
UPLOADS_DIR.mkdir(exist_ok=True)


# ─── Chat ─────────────────────────────────────────────────────────────────────

@router.post("/api/chat")
def chat(
    body: dict,
    db:   Session        = Depends(get_db),
    user: Optional[User] = Depends(get_current_user),
):
    message    = body.get("message", "").strip()
    session_id = body.get("session_id") or str(uuid.uuid4())

    if not message:
        raise HTTPException(400, "message is required")

    # Retrieve or create session
    session = db.query(ChatSession).filter(ChatSession.session_id == session_id).first()
    if not session:
        session = ChatSession(
            session_id = session_id,
            user_id    = user.id if user else None,
            messages   = [],
            context_case_ids = [],
        )
        db.add(session)

    history: list[dict] = session.messages or []

    # Semantic search for context
    semantic_hits = semantic_search(message, top_k=3)
    context_cases = []
    for hit in semantic_hits:
        fname = hit.get("filename", "")
        db_case = db.query(Case).filter(Case.filename == fname).first()
        if db_case:
            context_cases.append({
                "case_name": db_case.case_name,
                "year":      db_case.year,
                "court":     db_case.court,
                "topic":     db_case.topic,
                "summary":   db_case.summary,
                "sections":  db_case.sections or [],
            })

    # Call AI
    answer = chat_with_context(message, context_cases, history)

    # Persist
    history.append({"role": "user",      "content": message})
    history.append({"role": "assistant", "content": answer})
    session.messages = history[-40:]  # keep last 40 turns
    db.commit()

    return {
        "session_id":    session_id,
        "answer":        answer,
        "context_cases": [c["case_name"] for c in context_cases],
        "message_count": len(session.messages),
    }


@router.get("/api/chat/{session_id}/history")
def get_history(
    session_id: str,
    db: Session = Depends(get_db),
):
    session = db.query(ChatSession).filter(ChatSession.session_id == session_id).first()
    if not session:
        return {"messages": [], "session_id": session_id}
    return {"messages": session.messages, "session_id": session_id}


@router.delete("/api/chat/{session_id}")
def clear_session(
    session_id: str,
    db: Session = Depends(get_db),
):
    session = db.query(ChatSession).filter(ChatSession.session_id == session_id).first()
    if session:
        db.delete(session)
        db.commit()
    return {"cleared": True}


# ─── Summarize case ───────────────────────────────────────────────────────────

@router.post("/api/cases/{case_id}/summarize")
def get_summary(
    case_id: int,
    db: Session = Depends(get_db),
):
    c = db.query(Case).filter(Case.id == case_id).first()
    if not c:
        raise HTTPException(404, "Case not found")

    summary = summarize_case({
        "case_name": c.case_name,
        "year":      c.year,
        "court":     c.court,
        "topic":     c.topic,
        "sections":  c.sections,
        "full_text": c.full_text,
        "summary":   c.summary,
    })

    # Cache it
    if c.summary != summary:
        c.summary = summary
        db.commit()

    return {"case_id": case_id, "summary": summary}


# ─── Upload ───────────────────────────────────────────────────────────────────

@router.post("/api/upload")
async def upload_pdf(
    file:    UploadFile       = File(...),
    db:      Session          = Depends(get_db),
    user:    Optional[User]   = Depends(get_current_user),
):
    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(400, "Only PDF files are supported")

    safe_name = f"{uuid.uuid4()}_{file.filename}"
    dest_path = UPLOADS_DIR / safe_name

    try:
        with open(dest_path, "wb") as f:
            shutil.copyfileobj(file.file, f)
        file_size = dest_path.stat().st_size
    except Exception as e:
        raise HTTPException(500, f"File save failed: {e}")

    upload_record = UploadedFile(
        user_id   = user.id if user else None,
        filename  = file.filename,
        file_path = str(dest_path),
        file_size = file_size,
        status    = "processing",
    )
    db.add(upload_record)
    db.commit()
    db.refresh(upload_record)

    # Background: extract text
    try:
        import pdfplumber
        text = ""
        with pdfplumber.open(dest_path) as pdf:
            for page in pdf.pages[:20]:
                t = page.extract_text()
                if t:
                    text += t + "\n"
        upload_record.extracted_text = text[:20000]
        upload_record.status = "indexed"
        db.commit()
    except Exception as e:
        upload_record.status = "failed"
        db.commit()

    return {
        "id":       upload_record.id,
        "filename": file.filename,
        "size":     file_size,
        "status":   upload_record.status,
    }


@router.get("/api/uploads")
def list_uploads(
    db:   Session        = Depends(get_db),
    user: Optional[User] = Depends(get_current_user),
):
    q = db.query(UploadedFile)
    if user:
        q = q.filter(UploadedFile.user_id == user.id)
    uploads = q.order_by(UploadedFile.id.desc()).limit(20).all()
    return [
        {
            "id":       u.id,
            "filename": u.filename,
            "size":     u.file_size,
            "status":   u.status,
        }
        for u in uploads
    ]
