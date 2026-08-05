"""Create and restore full data dumps (SQLite DB + static uploads)."""

from __future__ import annotations

import io
import logging
import shutil
import sqlite3
import tempfile
import zipfile
from datetime import datetime, timezone
from pathlib import Path

from ecommerce.core.db_backup import resolve_db_path
from ecommerce.core.static_files import STATIC_DIR, ensure_static_dirs

logger = logging.getLogger(__name__)

DB_ARCNAME = "app.db"
STATIC_PREFIX = "static/"
MAX_DUMP_BYTES = 500 * 1024 * 1024  # 500 MB


async def dispose_db_engines() -> None:
    """Release SQLite file locks so the DB file can be replaced."""
    from ecommerce.core import database as db

    try:
        engine = db.get_async_engine()
        await engine.dispose()
    except Exception:
        logger.exception("Failed to dispose async engine")

    try:
        sync_engine = db.get_sync_engine()
        sync_engine.dispose()
    except Exception:
        logger.exception("Failed to dispose sync engine")

    db.get_async_engine.cache_clear()
    db.get_sync_engine.cache_clear()
    db.get_async_sessionmaker.cache_clear()


def _sqlite_backup_bytes(db_path: Path) -> bytes:
    """Consistent SQLite snapshot via the backup API."""
    if not db_path.exists():
        raise FileNotFoundError(f"Database file not found at {db_path}")

    with tempfile.NamedTemporaryFile(suffix=".db", delete=False) as tmp:
        tmp_path = Path(tmp.name)

    try:
        src = sqlite3.connect(f"file:{db_path.as_posix()}?mode=ro", uri=True)
        try:
            dest = sqlite3.connect(tmp_path.as_posix())
            try:
                src.backup(dest)
            finally:
                dest.close()
        finally:
            src.close()
        return tmp_path.read_bytes()
    finally:
        tmp_path.unlink(missing_ok=True)


def build_dump_zip() -> tuple[io.BytesIO, str]:
    """Build a zip containing app.db + static/ tree. Returns (buffer, filename)."""
    ensure_static_dirs()
    db_path = resolve_db_path()
    db_bytes = _sqlite_backup_bytes(db_path)

    stamp = datetime.now(timezone.utc).strftime("%Y%m%d-%H%M%S")
    zip_name = f"ecommerce-dump-{stamp}.zip"

    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        zf.writestr(DB_ARCNAME, db_bytes)

        static_root = STATIC_DIR.resolve()
        for file_path in static_root.rglob("*"):
            if not file_path.is_file():
                continue
            if file_path.name == ".gitkeep":
                continue
            rel = file_path.relative_to(static_root).as_posix()
            zf.write(file_path, f"{STATIC_PREFIX}{rel}")

    buffer.seek(0)
    return buffer, zip_name


def _safe_extract_member(zf: zipfile.ZipFile, member: zipfile.ZipInfo, dest: Path) -> Path:
    """Extract one zip member under dest, rejecting path traversal."""
    name = member.filename.replace("\\", "/")
    if name.endswith("/"):
        target = (dest / name).resolve()
        target.mkdir(parents=True, exist_ok=True)
        return target

    # Normalize and block absolute / parent paths
    parts = [p for p in name.split("/") if p not in ("", ".")]
    if any(p == ".." for p in parts) or Path(name).is_absolute():
        raise ValueError(f"Unsafe path in dump: {member.filename}")

    target = (dest / Path(*parts)).resolve()
    if not str(target).startswith(str(dest.resolve())):
        raise ValueError(f"Unsafe path in dump: {member.filename}")

    target.parent.mkdir(parents=True, exist_ok=True)
    with zf.open(member) as src, open(target, "wb") as out:
        shutil.copyfileobj(src, out)
    return target


def _clear_static_dir(static_root: Path) -> None:
    if not static_root.exists():
        static_root.mkdir(parents=True, exist_ok=True)
        return
    for child in static_root.iterdir():
        if child.is_file() or child.is_symlink():
            child.unlink(missing_ok=True)
        elif child.is_dir():
            shutil.rmtree(child)


def _replace_db_file(source_db: Path, dest_db: Path) -> None:
    dest_db.parent.mkdir(parents=True, exist_ok=True)
    # Remove WAL/SHM sidecars so the restored DB is clean
    for suffix in ("-wal", "-shm", "-journal"):
        sidecar = Path(str(dest_db) + suffix)
        sidecar.unlink(missing_ok=True)
    shutil.copy2(source_db, dest_db)


def restore_from_dump_bytes(data: bytes) -> dict:
    """
    Replace app.db and static/ from a dump zip.
    Caller must dispose DB engines before this runs.
    """
    if not data:
        raise ValueError("Empty dump file")
    if len(data) > MAX_DUMP_BYTES:
        raise ValueError(f"Dump too large (max {MAX_DUMP_BYTES // (1024 * 1024)} MB)")

    ensure_static_dirs()
    static_root = STATIC_DIR.resolve()
    db_path = resolve_db_path()

    with tempfile.TemporaryDirectory(prefix="ecommerce-dump-") as tmp:
        tmp_dir = Path(tmp)
        extract_dir = tmp_dir / "extract"
        extract_dir.mkdir()

        try:
            with zipfile.ZipFile(io.BytesIO(data), "r") as zf:
                if zf.testzip() is not None:
                    raise ValueError("Corrupt zip file")
                names = [n.replace("\\", "/") for n in zf.namelist()]
                if DB_ARCNAME not in names and f"./{DB_ARCNAME}" not in names:
                    # Also accept nested app.db at top-level only
                    db_candidates = [
                        n for n in names if n.rstrip("/").endswith("/app.db") or n == "app.db"
                    ]
                    if not db_candidates:
                        raise ValueError("Dump must contain app.db")
                has_static = any(
                    n == "static" or n.startswith(STATIC_PREFIX) for n in names
                )
                if not has_static:
                    raise ValueError("Dump must contain a static/ folder")

                for info in zf.infolist():
                    _safe_extract_member(zf, info, extract_dir)
        except zipfile.BadZipFile as exc:
            raise ValueError("Invalid zip file") from exc

        # Locate app.db
        db_candidate = extract_dir / DB_ARCNAME
        if not db_candidate.is_file():
            matches = list(extract_dir.rglob("app.db"))
            if not matches:
                raise ValueError("Dump must contain app.db")
            # Prefer shallowest match
            db_candidate = min(matches, key=lambda p: len(p.parts))

        static_candidate = extract_dir / "static"
        if not static_candidate.is_dir():
            raise ValueError("Dump must contain a static/ folder")

        _replace_db_file(db_candidate, db_path)
        _clear_static_dir(static_root)
        for item in static_candidate.iterdir():
            dest = static_root / item.name
            if item.is_dir():
                shutil.copytree(item, dest)
            else:
                shutil.copy2(item, dest)

        (static_root / ".gitkeep").touch(exist_ok=True)

        static_files = sum(1 for p in static_root.rglob("*") if p.is_file() and p.name != ".gitkeep")
        return {
            "detail": "Data loaded successfully",
            "db_path": str(db_path),
            "static_files": static_files,
        }
