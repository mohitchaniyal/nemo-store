import logging
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import (
    Depends,
    FastAPI,
    File,
    HTTPException,
    Request,
    UploadFile,
    status,
)
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from fastapi.staticfiles import StaticFiles

from ecommerce.apps.account.routes import account_router
from ecommerce.apps.account.services import User
from ecommerce.apps.catalog.routes import catalog_router
from ecommerce.apps.commerce.routes import commerce_router
from ecommerce.common.enums import Role
from ecommerce.core.database import get_async_sessionmaker
from ecommerce.core.dependencies import GetCurrentUserDep
from ecommerce.core.data_dump import (
    MAX_DUMP_BYTES,
    build_dump_zip,
    dispose_db_engines,
    restore_from_dump_bytes,
)
from ecommerce.core.static_files import (
    ALLOWED_EXTENSIONS,
    MAX_UPLOAD_BYTES,
    ensure_static_dirs,
    kind_dir,
    normalize_kind,
    public_static_path,
    sanitize_filename,
)

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)s [%(name)s] %(message)s",
)
logger = logging.getLogger("ecommerce")

STATIC_ROOT = ensure_static_dirs()
# React production build (vite outDir)
FRONTEND_DIR = Path(__file__).resolve().parent / "frontend_dist"


@asynccontextmanager
async def lifespan(_app: FastAPI):
    try:
        async with get_async_sessionmaker()() as session:
            created = await User.ensure_admin_user(session=session)
            if created:
                logger.info("Admin user created (username=%s)", created.username)
            else:
                logger.info("Admin user already exists — skipping create")
    except Exception:
        logger.exception("Failed to ensure admin user on startup")
    yield


app = FastAPI(
    title="Ecommerce API",
    description="Ecommerce API for Everyone",
    version="0.0.1",
    lifespan=lifespan,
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


app.frontend("/", directory=FRONTEND_DIR)


async def _save_uploaded_image(
    request: Request, file: UploadFile, kind: str = "uploads"
) -> dict:
    """Save an image under static/<kind>/ and return its public path."""
    ensure_static_dirs()
    try:
        folder = normalize_kind(kind)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)
        ) from exc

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
    dest_dir = kind_dir(folder)
    dest_dir.mkdir(parents=True, exist_ok=True)
    dest = dest_dir / filename
    dest.write_bytes(data)

    path = public_static_path(f"{folder}/{filename}")
    base = str(request.base_url).rstrip("/")
    return {
        "path": path,
        "url": f"{base}{path}",
        "filename": filename,
        "kind": folder,
    }


@app.post("/api/upload-image")
async def upload_image_authenticated(
    request: Request,
    user: GetCurrentUserDep,
    file: UploadFile = File(...),
    kind: str = "payment-proofs",
):
    """Any logged-in user can upload images (e.g. payment screenshots)."""
    return await _save_uploaded_image(request, file, kind=kind)


@app.post(
    "/api/admin/upload-image",
    dependencies=[Depends(require_admin)],
)
async def upload_image(
    request: Request,
    file: UploadFile = File(...),
    kind: str = "products",
):
    """Save an image under static/<kind>/ and return its public path."""
    return await _save_uploaded_image(request, file, kind=kind)


@app.get("/api/admin/dump-data", dependencies=[Depends(require_admin)])
async def dump_data():
    """Download a zip of app.db + static files (admin only)."""
    try:
        buffer, zip_name = build_dump_zip()
    except FileNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)
        ) from exc
    except Exception as exc:
        logging.getLogger("ecommerce").exception("Dump failed")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to create dump: {exc}",
        ) from exc

    return StreamingResponse(
        buffer,
        media_type="application/zip",
        headers={
            "Content-Disposition": f'attachment; filename="{zip_name}"',
        },
    )


@app.post("/api/admin/load-data", dependencies=[Depends(require_admin)])
async def load_data(file: UploadFile = File(...)):
    """
    Replace app.db and static/ from a dump zip created by dump-data.
    This overwrites the live database and uploaded images.
    """
    original = file.filename or "dump.zip"
    if not original.lower().endswith(".zip"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please upload a .zip dump file",
        )

    data = await file.read()
    if not data:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail="Empty dump file"
        )
    if len(data) > MAX_DUMP_BYTES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Dump too large (max {MAX_DUMP_BYTES // (1024 * 1024)} MB)",
        )

    await dispose_db_engines()

    try:
        result = restore_from_dump_bytes(data)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)
        ) from exc
    except Exception as exc:
        logging.getLogger("ecommerce").exception("Load dump failed")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to load dump: {exc}",
        ) from exc

    return result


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


# def _frontend_ready() -> bool:
#     return FRONTEND_DIR.is_dir() and (FRONTEND_DIR / "index.html").is_file()


# if _frontend_ready():
#     assets_dir = FRONTEND_DIR / "assets"
#     if assets_dir.is_dir():
#         app.mount(
#             "/assets",
#             StaticFiles(directory=str(assets_dir)),
#             name="frontend-assets",
#         )

#     @app.get("/")
#     async def spa_index():
#         return FileResponse(FRONTEND_DIR / "index.html")

#     @app.get("/{full_path:path}")
#     async def spa_fallback(full_path: str):
#         """Serve built files or fall back to index.html for client-side routes."""
#         normalized = full_path.lstrip("/")
#         if normalized.startswith(_SPA_SKIP_PREFIXES) or normalized in _SPA_SKIP_PREFIXES:
#             raise HTTPException(status_code=status.HTTP_404_NOT_FOUND)

#         candidate = (FRONTEND_DIR / normalized).resolve()
#         # Prevent path traversal
#         try:
#             candidate.relative_to(FRONTEND_DIR.resolve())
#         except ValueError:
#             raise HTTPException(status_code=status.HTTP_404_NOT_FOUND)

#         if candidate.is_file():
#             return FileResponse(candidate)

#         return FileResponse(FRONTEND_DIR / "index.html")
# else:
#     logging.getLogger("ecommerce").warning(
#         "React build not found at %s — run `npm run build` in frontend/. "
#         "API routes still work; `/` will not serve the storefront.",
#         FRONTEND_DIR,
#     )
