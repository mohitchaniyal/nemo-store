"""Static file storage helpers (typed upload folders)."""

from __future__ import annotations

import re
import uuid
from pathlib import Path

# Relative to process CWD when running uvicorn from backend/
STATIC_DIR = Path("src/ecommerce/static")
UPLOADS_DIR = STATIC_DIR / "uploads"

# Canonical folders under /static/
UPLOAD_KINDS = {
    "products": "products",
    "categories": "categories",
    "banners": "banners",
    "payments": "payments",  # QR / barcode for checkout
    "payment-proofs": "payment-proofs",  # customer payment screenshots
    "uploads": "uploads",  # legacy flat folder
}

ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".gif", ".webp", ".svg", ".bmp", ".avif"}
MAX_UPLOAD_BYTES = 10 * 1024 * 1024  # 10 MB


def ensure_static_dirs() -> Path:
    STATIC_DIR.mkdir(parents=True, exist_ok=True)
    for folder in UPLOAD_KINDS.values():
        (STATIC_DIR / folder).mkdir(parents=True, exist_ok=True)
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


def normalize_kind(kind: str | None) -> str:
    key = (kind or "uploads").strip().lower().replace("_", "-")
    if key not in UPLOAD_KINDS:
        raise ValueError(
            f"Invalid upload kind '{kind}'. Allowed: {', '.join(sorted(UPLOAD_KINDS))}"
        )
    return key


def kind_dir(kind: str) -> Path:
    return STATIC_DIR / UPLOAD_KINDS[normalize_kind(kind)]


def public_static_path(relative_under_static: str) -> str:
    """Return URL path served by FastAPI StaticFiles, e.g. /static/products/x.jpg"""
    rel = relative_under_static.replace("\\", "/").lstrip("/")
    if rel.startswith("static/"):
        return f"/{rel}"
    return f"/static/{rel}"


def disk_path_from_public(public_path: str) -> Path | None:
    """Map /static/products/foo.jpg -> STATIC_DIR/products/foo.jpg"""
    if not public_path:
        return None
    rel = public_path.replace("\\", "/").strip()
    if rel.startswith("http://") or rel.startswith("https://"):
        # Keep only path portion if a full URL was stored
        from urllib.parse import urlparse

        rel = urlparse(rel).path
    rel = rel.lstrip("/")
    if rel.startswith("static/"):
        rel = rel[len("static/") :]
    if not rel or ".." in rel.split("/"):
        return None
    return (STATIC_DIR / rel).resolve()


def relative_under_static(path: Path) -> str:
    resolved = path.resolve()
    root = STATIC_DIR.resolve()
    return resolved.relative_to(root).as_posix()
