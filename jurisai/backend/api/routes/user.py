"""
User routes: bookmarks, search history, profile
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import desc

from backend.database.models import get_db, Bookmark, SearchLog, Case, User
from backend.auth.jwt_auth import require_user

router = APIRouter(prefix="/api/user", tags=["user"])


@router.get("/bookmarks")
def get_bookmarks(
    db:   Session = Depends(get_db),
    user: User    = Depends(require_user),
):
    bms = (
        db.query(Bookmark)
        .filter(Bookmark.user_id == user.id)
        .order_by(desc(Bookmark.created_at))
        .all()
    )
    results = []
    for bm in bms:
        c = db.query(Case).filter(Case.id == bm.case_id).first()
        if c:
            results.append({
                "bookmark_id": bm.id,
                "note":        bm.note,
                "saved_at":    bm.created_at.isoformat() if bm.created_at else None,
                "case": {
                    "id":        c.id,
                    "case_name": c.case_name,
                    "court":     c.court,
                    "year":      c.year,
                    "topic":     c.topic,
                    "status":    c.status,
                    "citation":  c.citation,
                }
            })
    return results


@router.delete("/bookmarks/{bookmark_id}")
def delete_bookmark(
    bookmark_id: int,
    db:   Session = Depends(get_db),
    user: User    = Depends(require_user),
):
    bm = db.query(Bookmark).filter(Bookmark.id == bookmark_id, Bookmark.user_id == user.id).first()
    if not bm:
        raise HTTPException(404, "Bookmark not found")
    db.delete(bm)
    db.commit()
    return {"deleted": True}


@router.get("/search-history")
def search_history(
    db:   Session = Depends(get_db),
    user: User    = Depends(require_user),
):
    logs = (
        db.query(SearchLog)
        .filter(SearchLog.user_id == user.id)
        .order_by(desc(SearchLog.created_at))
        .limit(50)
        .all()
    )
    return [
        {
            "id":           l.id,
            "query":        l.query,
            "type":         l.search_type,
            "results":      l.results_count,
            "searched_at":  l.created_at.isoformat() if l.created_at else None,
        }
        for l in logs
    ]


@router.delete("/search-history")
def clear_history(
    db:   Session = Depends(get_db),
    user: User    = Depends(require_user),
):
    db.query(SearchLog).filter(SearchLog.user_id == user.id).delete()
    db.commit()
    return {"cleared": True}


@router.get("/profile")
def get_profile(
    db:   Session = Depends(get_db),
    user: User    = Depends(require_user),
):
    bookmark_count = db.query(Bookmark).filter(Bookmark.user_id == user.id).count()
    search_count   = db.query(SearchLog).filter(SearchLog.user_id == user.id).count()
    return {
        "id":         user.id,
        "username":   user.username,
        "email":      user.email,
        "full_name":  user.full_name,
        "role":       user.role,
        "joined":     user.created_at.isoformat() if user.created_at else None,
        "stats": {
            "bookmarks": bookmark_count,
            "searches":  search_count,
        }
    }
