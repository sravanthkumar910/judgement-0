"""
Cases API: list, detail, search, semantic search, bookmarks
"""
import math
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_, func

from backend.database.models import get_db, Case, Bookmark, SearchLog, User
from backend.auth.jwt_auth import get_current_user
from backend.ai.ai_service import semantic_search

router = APIRouter(prefix="/api/cases", tags=["cases"])


# ─── Helpers ──────────────────────────────────────────────────────────────────

def case_to_dict(c: Case, include_text: bool = False) -> dict:
    d = {
        "id":        c.id,
        "filename":  c.filename,
        "case_name": c.case_name,
        "court":     c.court,
        "date":      c.date,
        "year":      c.year,
        "citation":  c.citation,
        "sections":  c.sections or [],
        "articles":  c.articles or [],
        "summary":   c.summary,
        "topic":     c.topic,
        "status":    c.status,
        "bench":     c.bench,
        "embedded":  c.embedded,
        "created_at": c.created_at.isoformat() if c.created_at else None,
    }
    if include_text:
        d["full_text"] = c.full_text
    return d


# ─── Routes ───────────────────────────────────────────────────────────────────

@router.get("")
def list_cases(
    page:    int            = Query(1, ge=1),
    size:    int            = Query(20, ge=1, le=100),
    court:   Optional[str]  = None,
    topic:   Optional[str]  = None,
    status:  Optional[str]  = None,
    year_from: Optional[int] = None,
    year_to:   Optional[int] = None,
    db: Session = Depends(get_db),
):
    q = db.query(Case)
    if court:
        q = q.filter(Case.court.ilike(f"%{court}%"))
    if topic:
        q = q.filter(Case.topic.ilike(f"%{topic}%"))
    if status:
        q = q.filter(Case.status == status)
    if year_from:
        q = q.filter(Case.year >= year_from)
    if year_to:
        q = q.filter(Case.year <= year_to)

    total = q.count()
    cases = q.order_by(Case.year.desc()).offset((page - 1) * size).limit(size).all()

    return {
        "total":      total,
        "page":       page,
        "size":       size,
        "total_pages": math.ceil(total / size),
        "cases":      [case_to_dict(c) for c in cases],
    }


@router.get("/stats")
def case_stats(db: Session = Depends(get_db)):
    total = db.query(Case).count()
    by_topic = (
        db.query(Case.topic, func.count(Case.id))
        .group_by(Case.topic)
        .order_by(func.count(Case.id).desc())
        .all()
    )
    by_year = (
        db.query(Case.year, func.count(Case.id))
        .filter(Case.year.isnot(None))
        .group_by(Case.year)
        .order_by(Case.year)
        .all()
    )
    by_status = (
        db.query(Case.status, func.count(Case.id))
        .group_by(Case.status)
        .all()
    )
    section_counts: dict[str, int] = {}
    for c in db.query(Case).all():
        for s in (c.sections or []):
            section_counts[s] = section_counts.get(s, 0) + 1

    top_sections = sorted(section_counts.items(), key=lambda x: x[1], reverse=True)[:10]

    return {
        "total_cases":  total,
        "by_topic":     [{"topic": t, "count": n} for t, n in by_topic],
        "by_year":      [{"year": y, "count": n} for y, n in by_year],
        "by_status":    [{"status": s, "count": n} for s, n in by_status],
        "top_sections": [{"section": s, "count": n} for s, n in top_sections],
    }


@router.get("/search")
def keyword_search(
    q:    str            = Query(..., min_length=1),
    page: int            = Query(1, ge=1),
    size: int            = Query(20, ge=1, le=50),
    db:   Session        = Depends(get_db),
    user: Optional[User] = Depends(get_current_user),
):
    query = db.query(Case).filter(
        or_(
            Case.case_name.ilike(f"%{q}%"),
            Case.full_text.ilike(f"%{q}%"),
            Case.summary.ilike(f"%{q}%"),
            Case.topic.ilike(f"%{q}%"),
        )
    )
    total = query.count()
    cases = query.offset((page - 1) * size).limit(size).all()

    # Log search
    if user:
        log = SearchLog(user_id=user.id, query=q, search_type="keyword", results_count=total)
        db.add(log)
        db.commit()

    return {
        "query":  q,
        "total":  total,
        "page":   page,
        "cases":  [case_to_dict(c) for c in cases],
    }


@router.post("/semantic-search")
def semantic_search_endpoint(
    body: dict,
    db:   Session        = Depends(get_db),
    user: Optional[User] = Depends(get_current_user),
):
    query = body.get("query", "")
    top_k = min(int(body.get("top_k", 10)), 20)

    if not query:
        raise HTTPException(400, "query is required")

    # FAISS semantic search
    faiss_results = semantic_search(query, top_k=top_k)

    # Enrich with DB data
    enriched = []
    for r in faiss_results:
        fname = r.get("filename", "")
        db_case = db.query(Case).filter(Case.filename == fname).first()
        if db_case:
            d = case_to_dict(db_case)
            d["score"] = r["score"]
            d["text_chunk"] = r.get("text_chunk", "")
        else:
            d = {
                "filename":  fname,
                "case_name": r.get("case_name", fname),
                "score":     r["score"],
                "text_chunk": r.get("text_chunk", ""),
            }
        enriched.append(d)

    # Log
    if user:
        log = SearchLog(user_id=user.id, query=query, search_type="semantic", results_count=len(enriched))
        db.add(log)
        db.commit()

    return {"query": query, "results": enriched, "total": len(enriched)}


@router.get("/{case_id}")
def get_case(
    case_id: int,
    db: Session = Depends(get_db),
):
    c = db.query(Case).filter(Case.id == case_id).first()
    if not c:
        raise HTTPException(404, "Case not found")
    return case_to_dict(c, include_text=True)


@router.post("/{case_id}/bookmark")
def toggle_bookmark(
    case_id: int,
    body:    dict    = {},
    db:      Session = Depends(get_db),
    user:    User    = Depends(get_current_user),
):
    if not user:
        raise HTTPException(401, "Login required")
    c = db.query(Case).filter(Case.id == case_id).first()
    if not c:
        raise HTTPException(404, "Case not found")

    existing = db.query(Bookmark).filter_by(user_id=user.id, case_id=case_id).first()
    if existing:
        db.delete(existing)
        db.commit()
        return {"bookmarked": False}
    else:
        bm = Bookmark(user_id=user.id, case_id=case_id, note=body.get("note", ""))
        db.add(bm)
        db.commit()
        return {"bookmarked": True}
