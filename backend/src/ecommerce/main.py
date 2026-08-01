import io
import logging
import zipfile
from datetime import datetime, timezone
from pathlib import Path

from fastapi import Depends, FastAPI, File, HTTPException, Request, UploadFile, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, StreamingResponse
from fastapi.staticfiles import StaticFiles

from ecommerce.apps.account.routes import account_router
from ecommerce.apps.catalog.routes import catalog_router
from ecommerce.apps.commerce.routes import commerce_router
from ecommerce.common.enums import Role
from ecommerce.core.db_backup import resolve_db_path
from ecommerce.core.dependencies import GetCurrentUserDep
from ecommerce.core.static_files import (
    ALLOWED_EXTENSIONS,
    MAX_UPLOAD_BYTES,
    UPLOADS_DIR,
    ensure_static_dirs,
    public_static_path,
    sanitize_filename,
)

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)s [%(name)s] %(message)s",
)

STATIC_ROOT = ensure_static_dirs()
# React production build (vite outDir)
FRONTEND_DIR = Path(__file__).resolve().parent / "frontend_dist"

app = FastAPI(
    title="Ecommerce API",
    description="Ecommerce API for Everyone",
    version="0.0.1",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Uploaded images / media
app.mount(
    "/static",
    StaticFiles(directory=str(STATIC_ROOT)),
    name="static",
)

app.include_router(account_router, prefix="/api")
app.include_router(catalog_router, prefix="/api")
app.include_router(commerce_router, prefix="/api")


def require_admin(current_user: GetCurrentUserDep):
    if current_user.role != Role.Admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin access required",
        )
    return current_user


@app.get("/health", status_code=status.HTTP_200_OK)
def health():
    return {"status": "Healthy"}


@app.post(
    "/api/admin/upload-image",
    dependencies=[Depends(require_admin)],
)
async def upload_image(request: Request, file: UploadFile = File(...)):
    """Save an image under static/uploads and return its public path."""
    ensure_static_dirs()

    original = file.filename or "upload.bin"
    ext = Path(original).suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported file type. Allowed: {', '.join(sorted(ALLOWED_EXTENSIONS))}",
        )

    data = await file.read()
    if not data:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail="Empty file"
        )
    if len(data) > MAX_UPLOAD_BYTES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File too large (max 10 MB)",
        )

    filename = sanitize_filename(original)
    dest = UPLOADS_DIR / filename
    dest.write_bytes(data)

    path = public_static_path(f"uploads/{filename}")
    base = str(request.base_url).rstrip("/")
    return {
        "path": path,
        "url": f"{base}{path}",
        "filename": filename,
    }


@app.get("/api/admin/download-db", dependencies=[Depends(require_admin)])
async def download_db():
    """Download a copy of the SQLite database (admin only)."""
    db_path = resolve_db_path()
    if not db_path.exists():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Database file not found at {db_path}",
        )

    stamp = datetime.now(timezone.utc).strftime("%Y%m%d-%H%M%S")
    filename = f"app-backup-{stamp}.db"

    return FileResponse(
        path=db_path,
        media_type="application/x-sqlite3",
        filename=filename,
    )


@app.get("/api/admin/download-static", dependencies=[Depends(require_admin)])
async def download_static_archive():
    """Download a zip of all static files (image backup)."""
    ensure_static_dirs()
    stamp = datetime.now(timezone.utc).strftime("%Y%m%d-%H%M%S")
    zip_name = f"static-backup-{stamp}.zip"

    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        for file_path in STATIC_ROOT.rglob("*"):
            if not file_path.is_file():
                continue
            if file_path.name == ".gitkeep":
                continue
            arcname = file_path.relative_to(STATIC_ROOT).as_posix()
            zf.write(file_path, arcname)

    buffer.seek(0)
    return StreamingResponse(
        buffer,
        media_type="application/zip",
        headers={
            "Content-Disposition": f'attachment; filename="{zip_name}"',
        },
    )


# ---------------------------------------------------------------------------
# React SPA (production build) — must be registered LAST
# ---------------------------------------------------------------------------

_SPA_SKIP_PREFIXES = (
    "api/",
    "static/",
    "docs",
    "redoc",
    "openapi.json",
    "health",
)


def _frontend_ready() -> bool:
    return FRONTEND_DIR.is_dir() and (FRONTEND_DIR / "index.html").is_file()


if _frontend_ready():
    assets_dir = FRONTEND_DIR / "assets"
    if assets_dir.is_dir():
        app.mount(
            "/assets",
            StaticFiles(directory=str(assets_dir)),
            name="frontend-assets",
        )

    @app.get("/")
    async def spa_index():
        return FileResponse(FRONTEND_DIR / "index.html")

    @app.get("/{full_path:path}")
    async def spa_fallback(full_path: str):
        """Serve built files or fall back to index.html for client-side routes."""
        normalized = full_path.lstrip("/")
        if normalized.startswith(_SPA_SKIP_PREFIXES) or normalized in _SPA_SKIP_PREFIXES:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND)

        candidate = (FRONTEND_DIR / normalized).resolve()
        # Prevent path traversal
        try:
            candidate.relative_to(FRONTEND_DIR.resolve())
        except ValueError:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND)

        if candidate.is_file():
            return FileResponse(candidate)

        return FileResponse(FRONTEND_DIR / "index.html")
else:
    logging.getLogger("ecommerce").warning(
        "React build not found at %s — run `npm run build` in frontend/. "
        "API routes still work; `/` will not serve the storefront.",
        FRONTEND_DIR,
    )
