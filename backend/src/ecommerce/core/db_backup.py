"""Helpers for serving the local SQLite database file."""

from __future__ import annotations

from pathlib import Path
from urllib.parse import unquote

from ecommerce.core.config import get_settings


def resolve_db_path() -> Path:
    """Resolve the local SQLite file path from SYNC_DB_URL."""
    settings = get_settings()
    url = settings.SYNC_DB_URL

    if url.startswith("sqlite"):
        # Forms:
        #   sqlite:///./app.db          → relative
        #   sqlite:////absolute/path    → absolute (unix)
        #   sqlite:///C:/absolute/path  → absolute (windows)
        raw = url.split("sqlite:///", 1)[-1] if "sqlite:///" in url else ""
        raw = unquote(raw).strip()
        if not raw:
            return (Path.cwd() / "app.db").resolve()

        path = Path(raw)
        if path.is_absolute():
            return path.resolve()
        cleaned = raw.lstrip("/").removeprefix("./")
        return (Path.cwd() / cleaned).resolve()

    return (Path.cwd() / "app.db").resolve()
