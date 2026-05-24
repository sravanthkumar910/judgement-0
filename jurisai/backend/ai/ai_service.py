"""
AI Service for JurisAI
- Semantic search via FAISS + sentence-transformers
- Gemini chat + RAG
- Judgment summarization
"""
import os
import pickle
import logging
import numpy as np
from pathlib import Path
from typing import Optional
import google.generativeai as genai

logger = logging.getLogger("jurisai.ai")

FAISS_INDEX_PATH = Path(os.getenv("FAISS_INDEX_PATH", "./Judgement/Judgement/legal-similarity/legal_index.index"))
FAISS_DOCS_PATH  = Path(os.getenv("FAISS_DOCS_PATH",  "./Judgement/Judgement/legal-similarity/legal_index_docs.pkl"))
GEMINI_API_KEY   = os.getenv("GEMINI_API_KEY", "")


# ─── Lazy singletons ──────────────────────────────────────────────────────────

_embedder   = None
_faiss_index = None
_faiss_docs  = None
_gemini_model = None


def get_embedder():
    global _embedder
    if _embedder is None:
        try:
            from sentence_transformers import SentenceTransformer
            _embedder = SentenceTransformer("sentence-transformers/all-MiniLM-L6-v2")
            logger.info("SentenceTransformer loaded")
        except Exception as e:
            logger.warning(f"Could not load SentenceTransformer: {e}")
    return _embedder


def get_faiss():
    global _faiss_index, _faiss_docs
    if _faiss_index is None:
        try:
            import faiss
            if FAISS_INDEX_PATH.exists():
                _faiss_index = faiss.read_index(str(FAISS_INDEX_PATH))
                logger.info(f"FAISS index loaded ({_faiss_index.ntotal} vectors)")
            if FAISS_DOCS_PATH.exists():
                with open(FAISS_DOCS_PATH, "rb") as f:
                    _faiss_docs = pickle.load(f)
                logger.info(f"FAISS docs loaded ({len(_faiss_docs)} entries)")
        except Exception as e:
            logger.warning(f"FAISS load failed: {e}")
    return _faiss_index, _faiss_docs


def get_gemini():
    global _gemini_model
    if _gemini_model is None and GEMINI_API_KEY:
        try:
            genai.configure(api_key=GEMINI_API_KEY)
            _gemini_model = genai.GenerativeModel("gemini-1.5-flash")
            logger.info("Gemini model initialized")
        except Exception as e:
            logger.warning(f"Gemini init failed: {e}")
    return _gemini_model


# ─── Semantic search ──────────────────────────────────────────────────────────

def semantic_search(query: str, top_k: int = 10) -> list[dict]:
    """
    Embed query → search FAISS → return top_k results with scores.
    Falls back to empty list if FAISS unavailable.
    """
    embedder = get_embedder()
    index, docs = get_faiss()

    if embedder is None or index is None or docs is None:
        logger.warning("Semantic search unavailable (no embedder/index)")
        return []

    try:
        vec = embedder.encode([query], convert_to_numpy=True).astype("float32")
        distances, indices = index.search(vec, top_k)

        results = []
        for dist, idx in zip(distances[0], indices[0]):
            if idx < 0 or idx >= len(docs):
                continue
            doc = docs[idx]
            # Normalise FAISS L2 distance to 0–1 similarity
            score = float(max(0.0, 1.0 - dist / 10.0))
            results.append({
                "filename": doc.get("filename", ""),
                "case_name": doc.get("case_name", ""),
                "text_chunk": doc.get("text", "")[:500],
                "score": round(score, 4),
            })
        return results
    except Exception as e:
        logger.error(f"Semantic search error: {e}")
        return []


def embed_text(text: str) -> Optional[list[float]]:
    """Return embedding vector for a text chunk"""
    embedder = get_embedder()
    if embedder is None:
        return None
    try:
        vec = embedder.encode([text[:1000]])[0]
        return vec.tolist()
    except Exception:
        return None


# ─── Gemini integration ───────────────────────────────────────────────────────

SYSTEM_PROMPT = """You are JurisAI, an expert Indian legal research assistant.
You help lawyers, law students, and researchers understand court judgments,
legal provisions, and case law from the Supreme Court of India.

Rules:
- Cite the case name and year when referencing a judgment.
- Use precise legal terminology.
- When uncertain, say so rather than hallucinate.
- Keep answers concise but complete.
- Reference the Indian Penal Code, Constitution of India, and relevant statutes.
"""


def chat_with_context(
    user_message: str,
    context_cases: list[dict],
    history: list[dict]
) -> str:
    """
    RAG chat: build context from retrieved cases, call Gemini.
    Falls back to a rule-based answer if Gemini unavailable.
    """
    model = get_gemini()

    # Build context string from cases
    context_str = ""
    for i, c in enumerate(context_cases[:3], 1):
        context_str += (
            f"\n--- Case {i}: {c.get('case_name', '')} ({c.get('year', '')}) ---\n"
            f"Court: {c.get('court', '')}\n"
            f"Topic: {c.get('topic', '')}\n"
            f"Summary: {c.get('summary', '')}\n"
            f"Sections: {', '.join(c.get('sections', []))}\n"
        )

    if not context_str:
        context_str = "No specific case context provided."

    prompt = (
        f"{SYSTEM_PROMPT}\n\n"
        f"RELEVANT CASES FROM DATABASE:\n{context_str}\n\n"
        f"USER QUESTION: {user_message}"
    )

    if model:
        try:
            # Convert history to Gemini format
            gemini_history = []
            for msg in history[-6:]:
                role = "user" if msg.get("role") == "user" else "model"
                gemini_history.append({"role": role, "parts": [msg.get("content", "")]})

            chat = model.start_chat(history=gemini_history)
            response = chat.send_message(prompt)
            return response.text
        except Exception as e:
            logger.error(f"Gemini chat error: {e}")
            return _fallback_answer(user_message, context_cases)
    else:
        return _fallback_answer(user_message, context_cases)


def summarize_case(case: dict) -> str:
    """Generate or return a summary for a case"""
    model = get_gemini()
    text = case.get("full_text", "")[:3000]
    case_name = case.get("case_name", "Unknown")
    year = case.get("year", "")

    if model and text:
        prompt = (
            f"Summarize this Indian Supreme Court judgment in 3-4 sentences. "
            f"Focus on: the legal issue, the court's decision, and its significance.\n\n"
            f"Case: {case_name} ({year})\n\n"
            f"Text: {text}"
        )
        try:
            return model.generate_content(prompt).text
        except Exception as e:
            logger.warning(f"Gemini summarize failed: {e}")

    # Fallback
    return case.get("summary") or (
        f"{case_name} is a landmark judgment of the Supreme Court of India "
        f"concerning {case.get('topic', 'criminal law')}. "
        f"The court examined provisions including {', '.join(case.get('sections', [])[:2])} "
        f"and delivered a significant ruling on the matter."
    )


def _fallback_answer(question: str, cases: list[dict]) -> str:
    if not cases:
        return (
            "I couldn't find specific cases matching your query in the database. "
            "Please try rephrasing your question or search for specific case names."
        )
    names = [c.get("case_name", "") for c in cases[:2]]
    topics = list({c.get("topic", "") for c in cases})[:2]
    return (
        f"Based on the database, your query relates to {', '.join(topics)}. "
        f"Relevant cases include: {' and '.join(names)}. "
        f"To get deeper AI-powered analysis, please configure your GEMINI_API_KEY in .env."
    )
