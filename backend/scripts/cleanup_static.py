"""Reorganize static uploads into typed folders and delete orphans.

Folders:
  /static/products/
  /static/categories/
  /static/banners/
  /static/payments/         (checkout QR / barcode)
  /static/payment-proofs/   (customer payment screenshots)

Usage (from backend/):
  uv run python scripts/cleanup_static.py           # dry-run (default)
  uv run python scripts/cleanup_static.py --apply   # move + update DB + delete orphans
  uv run python scripts/cleanup_static.py --apply --keep-orphans  # reorganize only
"""

from __future__ import annotations

import argparse
import os
import shutil
import sys
from collections import defaultdict
from dataclasses import dataclass
from pathlib import Path

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "src"))

from sqlmodel import Session, select

from ecommerce.apps.catalog.models import Banners, Categories, ProductImages
from ecommerce.apps.commerce.models import Order, PaymentSettings
from ecommerce.core.database import get_sync_engine
from ecommerce.core.static_files import (
    STATIC_DIR,
    disk_path_from_public,
    ensure_static_dirs,
    public_static_path,
    relative_under_static,
)


SKIP_NAMES = {".gitkeep", ".DS_Store", "Thumbs.db"}


@dataclass
class LinkedFile:
    kind: str
    public_path: str
    table: str
    row_id: int
    field: str


def _norm_public(path: str) -> str:
    if not path:
        return ""
    p = path.replace("\\", "/").strip()
    if p.startswith("http://") or p.startswith("https://"):
        from urllib.parse import urlparse

        p = urlparse(p).path
    if not p.startswith("/"):
        p = "/" + p
    if not p.startswith("/static/"):
        # allow bare relative like products/x.jpg
        if p.startswith("/"):
            p = "/static" + p
        else:
            p = "/static/" + p
    return p


def collect_linked(session: Session) -> list[LinkedFile]:
    linked: list[LinkedFile] = []

    for row in session.exec(select(ProductImages)).all():
        if row.image_path:
            linked.append(
                LinkedFile("products", _norm_public(row.image_path), "productimages", row.id, "image_path")
            )

    for row in session.exec(select(Categories)).all():
        if row.image_path:
            linked.append(
                LinkedFile("categories", _norm_public(row.image_path), "categories", row.id, "image_path")
            )

    for row in session.exec(select(Banners)).all():
        if row.image_path:
            linked.append(
                LinkedFile("banners", _norm_public(row.image_path), "banners", row.id, "image_path")
            )

    for row in session.exec(select(PaymentSettings)).all():
        if row.barcode_image_path:
            linked.append(
                LinkedFile(
                    "payments",
                    _norm_public(row.barcode_image_path),
                    "payment_settings",
                    row.id,
                    "barcode_image_path",
                )
            )

    for row in session.exec(select(Order)).all():
        if row.payment_proof_path:
            linked.append(
                LinkedFile(
                    "payment-proofs",
                    _norm_public(row.payment_proof_path),
                    "orders",
                    row.id,
                    "payment_proof_path",
                )
            )

    return linked


def iter_static_files() -> list[Path]:
    ensure_static_dirs()
    files: list[Path] = []
    for path in STATIC_DIR.rglob("*"):
        if not path.is_file():
            continue
        if path.name in SKIP_NAMES:
            continue
        files.append(path.resolve())
    return files


def unique_dest(dest_dir: Path, filename: str) -> Path:
    candidate = dest_dir / filename
    if not candidate.exists():
        return candidate
    stem = Path(filename).stem
    ext = Path(filename).suffix
    i = 1
    while True:
        candidate = dest_dir / f"{stem}-{i}{ext}"
        if not candidate.exists():
            return candidate
        i += 1


def update_db_path(session: Session, item: LinkedFile, new_public: str) -> None:
    if item.table == "productimages":
        row = session.get(ProductImages, item.row_id)
        if row:
            row.image_path = new_public
            session.add(row)
    elif item.table == "categories":
        row = session.get(Categories, item.row_id)
        if row:
            row.image_path = new_public
            session.add(row)
    elif item.table == "banners":
        row = session.get(Banners, item.row_id)
        if row:
            row.image_path = new_public
            session.add(row)
    elif item.table == "payment_settings":
        row = session.get(PaymentSettings, item.row_id)
        if row:
            row.barcode_image_path = new_public
            session.add(row)
    elif item.table == "orders":
        row = session.get(Order, item.row_id)
        if row:
            row.payment_proof_path = new_public
            session.add(row)


def run(*, apply: bool, keep_orphans: bool) -> int:
    ensure_static_dirs()
    engine = get_sync_engine()

    with Session(engine) as session:
        linked = collect_linked(session)
        print(f"DB references: {len(linked)}")

        by_kind: dict[str, int] = defaultdict(int)
        for item in linked:
            by_kind[item.kind] += 1
        for kind, count in sorted(by_kind.items()):
            print(f"  {kind}: {count}")

        referenced_disk: set[Path] = set()
        moves: list[tuple[LinkedFile, Path, Path, str]] = []
        missing: list[LinkedFile] = []

        for item in linked:
            src = disk_path_from_public(item.public_path)
            if src is None or not src.is_file():
                missing.append(item)
                continue

            referenced_disk.add(src.resolve())
            dest_dir = (STATIC_DIR / item.kind).resolve()
            dest_dir.mkdir(parents=True, exist_ok=True)

            # Already in the correct folder?
            try:
                rel = src.resolve().relative_to(STATIC_DIR.resolve()).as_posix()
            except ValueError:
                rel = ""
            if rel.startswith(f"{item.kind}/"):
                # Normalize public path if needed
                desired = public_static_path(rel)
                if desired != item.public_path:
                    moves.append((item, src, src, desired))
                continue

            dest = unique_dest(dest_dir, src.name)
            new_public = public_static_path(f"{item.kind}/{dest.name}")
            moves.append((item, src, dest, new_public))

        all_files = iter_static_files()
        orphans = [p for p in all_files if p.resolve() not in referenced_disk]

        print(f"\nTo move / re-path: {len(moves)}")
        for item, src, dest, new_public in moves[:20]:
            action = "repath" if src == dest else f"{src.name} -> {item.kind}/{dest.name}"
            print(f"  [{item.table}#{item.row_id}] {action} => {new_public}")
        if len(moves) > 20:
            print(f"  ... and {len(moves) - 20} more")

        print(f"\nMissing on disk (still in DB): {len(missing)}")
        for item in missing[:10]:
            print(f"  [{item.table}#{item.row_id}] {item.public_path}")
        if len(missing) > 10:
            print(f"  ... and {len(missing) - 10} more")

        print(f"\nOrphan files (not in DB): {len(orphans)}")
        for path in orphans[:20]:
            try:
                rel = relative_under_static(path)
            except ValueError:
                rel = str(path)
            print(f"  {rel}")
        if len(orphans) > 20:
            print(f"  ... and {len(orphans) - 20} more")

        if not apply:
            print("\nDry-run only. Re-run with --apply to make changes.")
            return 0

        # Apply moves + DB updates
        for item, src, dest, new_public in moves:
            if src != dest:
                dest.parent.mkdir(parents=True, exist_ok=True)
                shutil.move(str(src), str(dest))
                referenced_disk.discard(src.resolve())
                referenced_disk.add(dest.resolve())
            if new_public != item.public_path:
                update_db_path(session, item, new_public)

        session.commit()
        print(f"\nUpdated DB paths / moved files: {len(moves)}")

        if not keep_orphans:
            deleted = 0
            # Recompute orphans after moves
            still_linked = set()
            for item in collect_linked(session):
                p = disk_path_from_public(item.public_path)
                if p and p.is_file():
                    still_linked.add(p.resolve())
            for path in iter_static_files():
                if path.resolve() in still_linked:
                    continue
                path.unlink(missing_ok=True)
                deleted += 1
            print(f"Deleted orphan files: {deleted}")
        else:
            print("Kept orphan files (--keep-orphans)")

        # Remove empty dirs under static (except typed roots)
        for dirpath in sorted(STATIC_DIR.rglob("*"), reverse=True):
            if dirpath.is_dir() and not any(dirpath.iterdir()):
                if dirpath.resolve() != STATIC_DIR.resolve():
                    try:
                        dirpath.rmdir()
                    except OSError:
                        pass

        print("Done.")
        return 0


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--apply",
        action="store_true",
        help="Apply moves, update DB paths, and delete orphans",
    )
    parser.add_argument(
        "--keep-orphans",
        action="store_true",
        help="Do not delete files that are not referenced in the DB",
    )
    args = parser.parse_args()
    raise SystemExit(run(apply=args.apply, keep_orphans=args.keep_orphans))


if __name__ == "__main__":
    main()
