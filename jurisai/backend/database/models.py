"""
Database models for JurisAI
SQLite with SQLAlchemy ORM — ready for PostgreSQL swap
"""
from sqlalchemy import (
    Column, Integer, String, Text, DateTime, Float, Boolean,
    ForeignKey, JSON, create_engine
)
from sqlalchemy.orm import DeclarativeBase, relationship, sessionmaker
from datetime import datetime, timezone
import os


DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./jurisai.db")

engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False} if "sqlite" in DATABASE_URL else {}
)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


class Base(DeclarativeBase):
    pass


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# ─── Core Tables ──────────────────────────────────────────────────────────────

class Case(Base):
    __tablename__ = "cases"

    id            = Column(Integer, primary_key=True, index=True)
    filename      = Column(String(512), unique=True, nullable=False)
    case_name     = Column(String(512), index=True)
    court         = Column(String(256), index=True)
    date          = Column(String(64))
    year          = Column(Integer, index=True)
    citation      = Column(String(256))
    sections      = Column(JSON, default=list)   # ["S. 302 IPC", ...]
    articles      = Column(JSON, default=list)
    full_text     = Column(Text)
    summary       = Column(Text)
    topic         = Column(String(256))
    status        = Column(String(64), default="Active")   # Active/Overruled/Leading
    bench         = Column(String(512))
    pdf_path      = Column(String(512))
    embedded      = Column(Boolean, default=False)
    created_at    = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    bookmarks     = relationship("Bookmark", back_populates="case", cascade="all, delete")
    search_hits   = relationship("SearchLog", back_populates="case", cascade="all, delete")


class User(Base):
    __tablename__ = "users"

    id            = Column(Integer, primary_key=True, index=True)
    username      = Column(String(128), unique=True, index=True)
    email         = Column(String(256), unique=True, index=True)
    hashed_pw     = Column(String(256))
    full_name     = Column(String(256))
    role          = Column(String(64), default="user")
    is_active     = Column(Boolean, default=True)
    created_at    = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    bookmarks     = relationship("Bookmark", back_populates="user", cascade="all, delete")
    searches      = relationship("SearchLog", back_populates="user", cascade="all, delete")
    chat_sessions = relationship("ChatSession", back_populates="user", cascade="all, delete")


class Bookmark(Base):
    __tablename__ = "bookmarks"

    id         = Column(Integer, primary_key=True, index=True)
    user_id    = Column(Integer, ForeignKey("users.id"))
    case_id    = Column(Integer, ForeignKey("cases.id"))
    note       = Column(Text)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    user = relationship("User", back_populates="bookmarks")
    case = relationship("Case", back_populates="bookmarks")


class SearchLog(Base):
    __tablename__ = "search_logs"

    id         = Column(Integer, primary_key=True, index=True)
    user_id    = Column(Integer, ForeignKey("users.id"), nullable=True)
    case_id    = Column(Integer, ForeignKey("cases.id"), nullable=True)
    query      = Column(Text)
    search_type = Column(String(64))   # keyword / semantic
    score      = Column(Float, nullable=True)
    results_count = Column(Integer, default=0)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    user = relationship("User", back_populates="searches")
    case = relationship("Case", back_populates="search_hits")


class ChatSession(Base):
    __tablename__ = "chat_sessions"

    id         = Column(Integer, primary_key=True, index=True)
    user_id    = Column(Integer, ForeignKey("users.id"), nullable=True)
    session_id = Column(String(128), unique=True, index=True)
    messages   = Column(JSON, default=list)   # [{role, content, ts}]
    context_case_ids = Column(JSON, default=list)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc),
                        onupdate=lambda: datetime.now(timezone.utc))

    user = relationship("User", back_populates="chat_sessions")


class UploadedFile(Base):
    __tablename__ = "uploaded_files"

    id         = Column(Integer, primary_key=True, index=True)
    user_id    = Column(Integer, ForeignKey("users.id"), nullable=True)
    filename   = Column(String(512))
    file_path  = Column(String(512))
    file_size  = Column(Integer)
    status     = Column(String(64), default="uploading")   # uploading/processing/indexed/failed
    extracted_text = Column(Text)
    case_id    = Column(Integer, ForeignKey("cases.id"), nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))


def init_db():
    Base.metadata.create_all(bind=engine)
