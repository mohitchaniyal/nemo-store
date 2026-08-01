#!/usr/bin/env python3
"""Build the React app into backend/src/ecommerce/frontend_dist for FastAPI to serve."""

from __future__ import annotations

import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
FRONTEND = ROOT / "frontend"
OUT = ROOT / "backend" / "src" / "ecommerce" / "frontend_dist"


def main() -> int:
    if not (FRONTEND / "package.json").exists():
        print(f"Frontend not found at {FRONTEND}", file=sys.stderr)
        return 1

    print(f"Building frontend → {OUT}")
    result = subprocess.run(
        ["npm", "run", "build"],
        cwd=FRONTEND,
        shell=sys.platform == "win32",
    )
    if result.returncode != 0:
        return result.returncode

    index = OUT / "index.html"
    if not index.exists():
        print(f"Build finished but {index} is missing", file=sys.stderr)
        return 1

    print("Done. Start FastAPI (from backend/) to serve API + storefront:")
    print("  uv run fastapi run src/ecommerce/main.py --host 0.0.0.0 --port 8000")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
