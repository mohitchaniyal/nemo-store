import asyncio
import os
import sys
from decimal import Decimal

sys.path.append(os.path.join(os.path.dirname(__file__), '..', 'src'))

from ecommerce.core.database import get_async_session
from ecommerce.core.config import get_settings
from ecommerce.core.gdrive import GoogleDriveService

settings = get_settings()

from pathlib import Path


async def write_static_files(
    file: dict,
    path: Path,
    gdrive: GoogleDriveService,
):
    if file["mimeType"] != "application/vnd.google-apps.folder":
        data, extension = await gdrive.download(file["id"], mime_type=file["mimeType"])

        if data is None:
            # Unsupported Workspace type — skip
            return

        # For exported Workspace files (e.g. Sheets → .csv), append the extension
        filename = file["name"] + extension if extension else file["name"]
        file_path = path / filename

        with open(file_path, "wb") as f:
            f.write(data)

        print(f"[gdrive] Saved: {file_path}")
        return

    folder_path = path / file["name"]
    folder_path.mkdir(parents=True, exist_ok=True)

    children = await gdrive.list_files(folder_id=file["id"])

    for child in children:
        await write_static_files(
            child,
            folder_path,
            gdrive,
        )

async def main():
    gdrive = GoogleDriveService(settings.GDRIVE_CREADS)

    root_folder_id = "1Z_cR1-bh42xEGxcjlGfsBjQa-ms8hplh"

    root = {
        "id": root_folder_id,
        "name": "",
        "mimeType": "application/vnd.google-apps.folder",
    }

    await write_static_files(
        file=root,
        path=Path("src/ecommerce/static"),
        gdrive=gdrive,
    )
if __name__ == "__main__":

    asyncio.run(main())