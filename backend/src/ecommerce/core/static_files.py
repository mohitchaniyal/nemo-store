"""Static file storage helpers (uploads + archive)."""

from __future__ import annotations

import re
import uuid
from pathlib import Path

# Relative to process CWD when running uvicorn from backend/
STATIC_DIR = Path("src/ecommerce/static")
UPLOADS_DIR = STATIC_DIR / "uploads"

ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".gif", ".webp", ".svg", ".bmp", ".avif"}
MAX_UPLOAD_BYTES = 10 * 1024 * 1024  # 10 MB


def ensure_static_dirs() -> Path:
    UPLOADS_DIR.mkdir(parents=True, exist_ok=True)
    # Keep mount happy even if empty
    (STATIC_DIR / ".gitkeep").touch(exist_ok=True)
    return STATIC_DIR


def sanitize_filename(name: str) -> str:
    base = Path(name).name
    stem = Path(base).stem
    ext = Path(base).suffix.lower()
    stem = re.sub(r"[^a-zA-Z0-9_-]+", "-", stem).strip("-")[:60] or "file"
    if ext not in ALLOWED_EXTENSIONS:
        ext = ".bin"
    return f"{stem}-{uuid.uuid4().hex[:10]}{ext}"


def public_static_path(relative_under_static: str) -> str:
    """Return URL path served by FastAPI StaticFiles, e.g. /static/uploads/x.jpg"""
    rel = relative_under_static.replace("\\", "/").lstrip("/")
    if rel.startswith("static/"):
        return f"/{rel}"
    return f"/static/{rel}"
