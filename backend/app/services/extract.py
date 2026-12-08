"""Pull plain text out of uploaded files."""
from pathlib import Path

from pypdf import PdfReader

MAX_CHARS = 20000


def extract_text(path: Path, mime: str) -> str:
    try:
        if mime == "application/pdf" or path.suffix.lower() == ".pdf":
            reader = PdfReader(str(path))
            text = "\n".join((p.extract_text() or "") for p in reader.pages[:30])
        elif mime.startswith("text/") or path.suffix.lower() in {".txt", ".md", ".markdown"}:
            text = path.read_text(errors="ignore")
        else:
            return ""
    except Exception:
        return ""
    return text.strip()[:MAX_CHARS]
