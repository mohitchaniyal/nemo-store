import asyncio
import base64
import io
import json
from typing import BinaryIO

from google.oauth2 import service_account
from googleapiclient.discovery import build
from googleapiclient.http import (
    MediaFileUpload,
    MediaIoBaseDownload,
    MediaIoBaseUpload,
)


class GoogleDriveService:
    SCOPES = ["https://www.googleapis.com/auth/drive"]

    def __init__(self, credentials: str):
        creds_dict = json.loads(credentials)
        credentials_obj = service_account.Credentials.from_service_account_info(
            creds_dict,
            scopes=self.SCOPES,
        )

        self.service = build(
            "drive",
            "v3",
            credentials=credentials_obj,
            cache_discovery=False,
        )

    # ---------------------------------------------------------
    # Upload Local File
    # ---------------------------------------------------------

    async def upload_file(
        self,
        local_path: str,
        filename: str,
        folder_id: str,
        mime_type: str | None = None,
    ) -> dict:
        metadata = {
            "name": filename,
            "parents": [folder_id],
        }

        media = MediaFileUpload(
            local_path,
            mimetype=mime_type,
            resumable=True,
        )

        request = self.service.files().create(
            body=metadata,
            media_body=media,
            fields="id,name,size,mimeType",
        )
        return await asyncio.to_thread(request.execute)

    # ---------------------------------------------------------
    # Upload Bytes
    # ---------------------------------------------------------

    async def upload_bytes(
        self,
        data: bytes,
        filename: str,
        folder_id: str,
        mime_type: str,
    ) -> dict:
        media = MediaIoBaseUpload(
            io.BytesIO(data),
            mimetype=mime_type,
            resumable=True,
        )

        metadata = {
            "name": filename,
            "parents": [folder_id],
        }

        request = self.service.files().create(
            body=metadata,
            media_body=media,
            fields="id,name,size,mimeType",
        )
        return await asyncio.to_thread(request.execute)

    # ---------------------------------------------------------
    # Upload File Object
    # ---------------------------------------------------------

    async def upload_stream(
        self,
        stream: BinaryIO,
        filename: str,
        folder_id: str,
        mime_type: str,
    ) -> dict:
        media = MediaIoBaseUpload(
            stream,
            mimetype=mime_type,
            resumable=True,
        )

        metadata = {
            "name": filename,
            "parents": [folder_id],
        }

        request = self.service.files().create(
            body=metadata,
            media_body=media,
            fields="id,name,size,mimeType",
        )
        return await asyncio.to_thread(request.execute)

    # ---------------------------------------------------------
    # Download
    # ---------------------------------------------------------

    async def download(self, file_id: str) -> bytes:
        request = self.service.files().get_media(fileId=file_id)
        fh = io.BytesIO()
        downloader = MediaIoBaseDownload(fh, request)

        def _download_sync():
            done = False
            while not done:
                _, done = downloader.next_chunk()
            return fh.getvalue()

        return await asyncio.to_thread(_download_sync)

    # ---------------------------------------------------------
    # Delete
    # ---------------------------------------------------------

    async def delete(self, file_id: str):
        request = self.service.files().delete(fileId=file_id)
        await asyncio.to_thread(request.execute)

    # ---------------------------------------------------------
    # Metadata
    # ---------------------------------------------------------

    async def get(self, file_id: str) -> dict:
        request = self.service.files().get(
            fileId=file_id,
            fields="id,name,size,mimeType,createdTime",
        )
        return await asyncio.to_thread(request.execute)

    # ---------------------------------------------------------
    # List
    # ---------------------------------------------------------

    async def list_files(
        self,
        folder_id: str,
        page_size: int = 100,
    ):
        q = f"'{folder_id}' in parents and trashed=false"
        request = self.service.files().list(
            q=q,
            pageSize=page_size,
            fields="files(id,name,size,mimeType)",
        )
        response = await asyncio.to_thread(request.execute)
        return response.get("files", [])

    # ---------------------------------------------------------
    # Folder
    # ---------------------------------------------------------

    # async def create_folder(
    #     self,
    #     name: str,
    #     parent_id: str | None = None,
    # ) -> str:
    #     metadata = {
    #         "name": name,
    #         "mimeType": "application/vnd.google-apps.folder",
    #     }

    #     if parent_id:
    #         metadata["parents"] = list(parent_id)

    #     request = self.service.files().create(body=metadata, fields="id")
    #     folder = await asyncio.to_thread(request.execute)
    #     return folder["id"]

    # ---------------------------------------------------------
    # Public Access
    # ---------------------------------------------------------

    async def make_public(self, file_id: str):
        request = self.service.permissions().create(
            fileId=file_id,
            body={
                "role": "reader",
                "type": "anyone",
            },
        )
        await asyncio.to_thread(request.execute)

    # ---------------------------------------------------------
    # URLs
    # ---------------------------------------------------------

    @staticmethod
    def public_url(file_id: str):
        return f"https://drive.google.com/uc?id={file_id}"

    @staticmethod
    def thumbnail_url(file_id: str, width: int = 1200):
        return (
            f"https://drive.google.com/thumbnail"
            f"?id={file_id}&sz=w{width}"
        )

    # ---------------------------------------------------------
    # Rename
    # ---------------------------------------------------------

    async def rename(self, file_id: str, new_name: str):
        request = self.service.files().update(
            fileId=file_id,
            body={"name": new_name},
        )
        return await asyncio.to_thread(request.execute)

    # ---------------------------------------------------------
    # Move
    # ---------------------------------------------------------

    async def move(self, file_id: str, new_folder_id: str):
        def _move_sync():
            file = (
                self.service.files()
                .get(fileId=file_id, fields="parents")
                .execute()
            )
            previous = ",".join(file.get("parents", []))
            
            return (
                self.service.files()
                .update(
                    fileId=file_id,
                    addParents=new_folder_id,
                    removeParents=previous,
                    fields="id,parents",
                )
                .execute()
            )
            
        return await asyncio.to_thread(_move_sync)