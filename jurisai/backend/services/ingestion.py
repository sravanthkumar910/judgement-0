"""
Data Ingestion Pipeline for JurisAI
Reads real PDF judgments, extracts metadata + text, seeds the database
"""
import os
import re
import pickle
import logging
from datetime import datetime, timezone
from pathlib import Path
from typing import Optional

import pdfplumber

from backend.database.models import db, init_db

logger = logging.getLogger("jurisai.ingest")

JUDGMENTS_DIR = Path(os.getenv("JUDGMENTS_DIR", "./Judgement/Judgement/legal-similarity/judgments"))
PKL_PATH      = Path(os.getenv("PKL_PATH", "./Judgement/Judgement/legal-similarity/judgments_data.pkl"))
UPLOADS_DIR   = Path(os.getenv("UPLOADS_DIR", "./uploads"))


# ─── Metadata extraction ──────────────────────────────────────────────────────

COURT_PATTERNS = [
    (r"supreme court of india", "Supreme Court of India"),
    (r"high court of", "High Court"),
    (r"supreme court", "Supreme Court of India"),
    (r"king emperor|privy council", "Privy Council"),
]

SECTION_PATTERN = re.compile(
    r"\b(sections?|s\.|ss\.|u/s)\s*(\d+[A-Z]?(?:\s*(?:[,&]|and)\s*\d+[A-Z]?)*)\s*(?:of\s+(?:the\s+)?)?([a-z\s]{2,40}(?:act|code|constitution|ipc|crpc|cpc|ita|ndps|pocso|pmla))?",
    re.IGNORECASE
)

ARTICLE_PATTERN = re.compile(
    r"\b(articles?|art\.)\s*(\d+[A-Z]?(?:\s*(?:[,&]|and)\s*\d+[A-Z]?)*)",
    re.IGNORECASE
)

IPC_SECTIONS = {
    "302": "S. 302 IPC (Murder)",
    "307": "S. 307 IPC (Attempt to murder)",
    "304": "S. 304 IPC (Culpable homicide)",
    "304b": "S. 304B IPC (Dowry death)",
    "306": "S. 306 IPC (Abetment of suicide)",
    "498a": "S. 498A IPC (Cruelty by husband)",
    "376": "S. 376 IPC (Rape)",
    "377": "S. 377 IPC (Unnatural offences)",
    "420": "S. 420 IPC (Cheating)",
    "120b": "S. 120B IPC (Criminal conspiracy)",
    "34": "S. 34 IPC (Common intention)",
    "149": "S. 149 IPC (Unlawful assembly)",
    "300": "S. 300 IPC (Definition of murder)",
    "323": "S. 323 IPC (Voluntarily causing hurt)",
    "324": "S. 324 IPC (Hurt by dangerous weapons)",
    "326": "S. 326 IPC (Grievous hurt by dangerous weapons)",
    "341": "S. 341 IPC (Wrongful restraint)",
    "342": "S. 342 IPC (Wrongful confinement)",
    "354": "S. 354 IPC (Assault on woman/Modesty)",
    "363": "S. 363 IPC (Kidnapping)",
    "379": "S. 379 IPC (Theft)",
    "380": "S. 380 IPC (Theft in dwelling house)",
    "392": "S. 392 IPC (Robbery)",
    "395": "S. 395 IPC (Dacoity)",
    "406": "S. 406 IPC (Criminal breach of trust)",
    "411": "S. 411 IPC (Receiving stolen property)",
    "447": "S. 447 IPC (Criminal trespass)",
    "448": "S. 448 IPC (House-trespass)",
    "452": "S. 452 IPC (House-trespass after preparation)",
    "504": "S. 504 IPC (Intentional insult)",
    "506": "S. 506 IPC (Criminal intimidation)",
    "511": "S. 511 IPC (Attempt to commit offences)",
    "147": "S. 147 IPC (Rioting)",
    "148": "S. 148 IPC (Rioting with weapon)",
}

ACT_MAPPING = {
    "indian penal code": "IPC",
    "ipc": "IPC",
    "code of criminal procedure": "CrPC",
    "crpc": "CrPC",
    "code of civil procedure": "CPC",
    "cpc": "CPC",
    "evidence act": "Evidence Act",
    "constitution": "Constitution",
    "narcotic": "NDPS",
    "ndps": "NDPS",
    "pocso": "POCSO",
    "arms act": "Arms Act",
    "negotiable instruments": "NI Act",
    "ni act": "NI Act",
    "prevention of money laundering": "PMLA",
}

TOPIC_KEYWORDS = {
    "Criminal Law": ["murder", "culpable homicide", "ipc", "criminal", "accused", "conviction", "bail"],
    "Constitutional Law": ["article 21", "fundamental rights", "constitution", "writ", "article 226"],
    "Criminal Procedure": ["crpc", "bail", "arrest", "search", "seizure", "cognizance"],
    "Evidence Law": ["evidence", "confession", "witness", "examination", "proof"],
    "Death Penalty": ["death sentence", "capital punishment", "rarest of rare", "hanging"],
    "Sedition / Public Order": ["sedition", "public order", "unlawful assembly", "riot"],
    "Gender & Personal Liberty": ["women", "gender", "transgender", "personal liberty"],
}


def parse_filename(filename: str) -> dict:
    """Extract case name, parties and date from filename like
    Bachan_Singh_vs_State_Of_Punjab_on_9_May_1980.PDF
    """
    stem = Path(filename).stem
    # Strip UUID prefix from uploaded files (36 chars + underscore)
    stem = re.sub(r'^[a-f0-9-]{36}_', '', stem)
    # Clean trailing ' (1)' suffixes
    stem = re.sub(r'\s*\(\d+\)\s*$', '', stem).strip()

    date_match = re.search(r'_on_(\d+)_([A-Za-z]+)_(\d{4})$', stem)
    date_str, year = "", None
    if date_match:
        day, month, yr = date_match.groups()
        date_str = f"{day} {month} {yr}"
        year = int(yr)
        case_part = stem[:date_match.start()]
    else:
        case_part = stem

    # Split parties at _vs_ (case insensitive)
    parts = re.split(r'_[Vv][Ss]_', case_part, maxsplit=1)
    petitioner = parts[0].replace("_", " ").strip().title() if parts else ""
    respondent = parts[1].replace("_", " ").strip().title() if len(parts) > 1 else ""
    case_name = f"{petitioner} vs {respondent}" if respondent else petitioner

    return {
        "case_name": case_name,
        "petitioner": petitioner,
        "respondent": respondent,
        "date": date_str,
        "year": year,
    }


def extract_text(pdf_path: Path, max_chars: int = 50000) -> str:
    text = ""
    try:
        with pdfplumber.open(pdf_path) as pdf:
            for page in pdf.pages:
                t = page.extract_text()
                if t:
                    text += t + "\n"
                    if len(text) >= max_chars:
                        break
    except Exception as e:
        logger.warning(f"PDF extract failed for {pdf_path.name}: {e}")
    return text[:max_chars]


def detect_court(text: str) -> str:
    lower = text[:3000].lower()
    for pattern, name in COURT_PATTERNS:
        if re.search(pattern, lower):
            return name
    return "Supreme Court of India"


def extract_sections(text: str) -> list[str]:
    found = set()
    snippet = text[:20000]
    
    for m in SECTION_PATTERN.finditer(snippet):
        nums_part = m.group(2)
        act_part = m.group(3).strip().lower() if m.group(3) else ""
        
        normalized_act = ""
        for pattern, replacement in ACT_MAPPING.items():
            if pattern in act_part:
                normalized_act = replacement
                break
        
        # Split numbers if list: "302, 304 and 34"
        nums = re.split(r'[,&]|\band\b', nums_part)
        for n in nums:
            n = n.strip().upper()
            if not n: continue
            
            label = ""
            # Use IPC descriptive labels if it seems to be IPC or no act is specified but number is known
            if normalized_act == "IPC" or (not normalized_act and n.lower() in IPC_SECTIONS):
                label = IPC_SECTIONS.get(n.lower(), f"S. {n} IPC")
            elif normalized_act:
                label = f"S. {n} {normalized_act}"
            else:
                label = f"S. {n}"
                
            if label and len(label) < 40:
                found.add(label)
                
    return sorted(found)[:8]


def extract_articles(text: str) -> list[str]:
    found = set()
    for m in ARTICLE_PATTERN.finditer(text[:20000]):
        nums = re.split(r'[,&]|\band\b', m.group(2))
        for n in nums:
            n = n.strip().upper()
            if n:
                found.add(f"Art. {n}")
    return sorted(found)[:5]


def detect_topic(text: str) -> str:
    lower = text[:10000].lower()
    scores = {}
    for topic, keywords in TOPIC_KEYWORDS.items():
        scores[topic] = sum(1 for kw in keywords if kw in lower)
    return max(scores, key=scores.get) if scores else "Criminal Law"


def detect_status(text: str) -> str:
    lower = text[:5000].lower()
    if "overruled" in lower:
        return "Overruled"
    if "leading" in lower or "landmark" in lower:
        return "Leading"
    return "Precedent"


def build_summary(case_name: str, topic: str, sections: list[str], year: Optional[int]) -> str:
    secs = ", ".join(sections[:3]) if sections else "various provisions"
    yr = str(year) if year else "unknown year"
    return (
        f"This {yr} judgment in {case_name} deals with {topic.lower()} issues, "
        f"primarily concerning {secs}. "
        f"The Supreme Court of India examined the legal principles and delivered "
        f"its verdict on the charges framed under the applicable statutes."
    )


# ─── Main ingestion ───────────────────────────────────────────────────────────

def load_pickle_index() -> dict:
    """Load pre-built judgments_data.pkl if available"""
    if not PKL_PATH.exists():
        return {}
    try:
        with open(PKL_PATH, "rb") as f:
            data = pickle.load(f)
        # data is list of dicts or similar
        if isinstance(data, list):
            return {d.get("filename", ""): d for d in data if isinstance(d, dict)}
        elif isinstance(data, dict):
            return data
    except Exception as e:
        logger.warning(f"Could not load pickle: {e}")
    return {}


def ingest_all(force: bool = False) -> int:
    """
    Scan judgments and uploads directories, extract text/metadata, seed Case table.
    Returns number of cases inserted.
    """
    pkl_data = load_pickle_index()
    inserted = 0

    pdf_files = []
    for d in [JUDGMENTS_DIR, UPLOADS_DIR]:
        if d.exists():
            pdf_files.extend(list(d.glob("*.PDF")) + list(d.glob("*.pdf")))
        else:
            logger.warning(f"Scan directory not found: {d}")

    logger.info(f"Found {len(pdf_files)} PDF files to process")

    for pdf_path in sorted(pdf_files):
        filename = pdf_path.name

        # Skip if already in DB
        if not force:
            existing = db.cases.find_one({"filename": filename})
            if existing:
                continue

        meta = parse_filename(filename)
        text = extract_text(pdf_path)

        # Try to supplement from pickle
        pkl_entry = pkl_data.get(filename, {})

        court    = pkl_entry.get("court") or detect_court(text)
        sections = pkl_entry.get("sections") or extract_sections(text)
        articles = pkl_entry.get("articles") or extract_articles(text)
        topic    = pkl_entry.get("topic") or detect_topic(text)
        status   = detect_status(text)
        bench    = pkl_entry.get("bench", "")

        # Citation heuristic: Year + short code
        yr = meta["year"] or 2000
        idx = inserted + 1
        citation = f"({yr}) {idx} SCC {100 + idx}"

        summary = build_summary(meta["case_name"], topic, sections, meta["year"])

        case_doc = {
            "filename":  filename,
            "case_name": meta["case_name"],
            "court":     court,
            "date":      meta["date"],
            "year":      meta["year"],
            "citation":  citation,
            "sections":  sections,
            "articles":  articles,
            "full_text": text[:30000],
            "summary":   summary,
            "topic":     topic,
            "status":    status,
            "bench":     bench,
            "pdf_path":  str(pdf_path.resolve()),
            "created_at": datetime.now(timezone.utc)
        }
        
        db.cases.insert_one(case_doc)
        inserted += 1

    logger.info(f"Ingestion complete. {inserted} new cases inserted.")
    return inserted


def run_ingest():
    init_db()
    n = ingest_all()
    print(f"✅ Ingested {n} cases into MongoDB")


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    run_ingest()
