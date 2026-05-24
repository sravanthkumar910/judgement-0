"""
Analytics API routes
"""
from fastapi import APIRouter, Depends
from sqlalchemy import func, desc
from sqlalchemy.orm import Session
from collections import defaultdict

from backend.database.models import get_db, Case, SearchLog, UploadedFile

router = APIRouter(prefix="/api/analytics", tags=["analytics"])


@router.get("")
def full_analytics(db: Session = Depends(get_db)):
    total_cases = db.query(Case).count()

    # Court breakdown
    by_court = (
        db.query(Case.court, func.count(Case.id).label("count"))
        .group_by(Case.court)
        .order_by(desc("count"))
        .all()
    )

    # Year trend
    by_year = (
        db.query(Case.year, func.count(Case.id).label("count"))
        .filter(Case.year.isnot(None))
        .group_by(Case.year)
        .order_by(Case.year)
        .all()
    )

    # Topic breakdown
    by_topic = (
        db.query(Case.topic, func.count(Case.id).label("count"))
        .group_by(Case.topic)
        .order_by(desc("count"))
        .all()
    )

    # Status breakdown
    by_status = (
        db.query(Case.status, func.count(Case.id).label("count"))
        .group_by(Case.status)
        .all()
    )

    # Top sections (aggregate from JSON array column)
    section_counts: dict[str, int] = defaultdict(int)
    for c in db.query(Case.sections).all():
        for s in (c.sections or []):
            section_counts[s] += 1
    top_sections = sorted(section_counts.items(), key=lambda x: x[1], reverse=True)[:12]

    # Top searched queries (last 30 days)
    top_queries = (
        db.query(SearchLog.query, func.count(SearchLog.id).label("count"))
        .group_by(SearchLog.query)
        .order_by(desc("count"))
        .limit(10)
        .all()
    )

    # Search volume by type
    search_by_type = (
        db.query(SearchLog.search_type, func.count(SearchLog.id).label("count"))
        .group_by(SearchLog.search_type)
        .all()
    )

    # Upload stats
    total_uploads = db.query(UploadedFile).count()
    indexed_uploads = db.query(UploadedFile).filter(UploadedFile.status == "indexed").count()

    return {
        "summary": {
            "total_cases":      total_cases,
            "total_uploads":    total_uploads,
            "indexed_uploads":  indexed_uploads,
            "total_searches":   db.query(SearchLog).count(),
        },
        "by_court":     [{"court": c, "count": n}  for c, n in by_court],
        "by_year":      [{"year": y, "count": n}   for y, n in by_year],
        "by_topic":     [{"topic": t, "count": n}  for t, n in by_topic],
        "by_status":    [{"status": s, "count": n} for s, n in by_status],
        "top_sections": [{"section": s, "count": n} for s, n in top_sections],
        "top_queries":  [{"query": q, "count": n}  for q, n in top_queries],
        "search_by_type": [{"type": t, "count": n} for t, n in search_by_type],
    }
