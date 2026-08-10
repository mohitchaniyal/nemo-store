from functools import lru_cache
import json

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    ASYNC_DB_URL: str
    SYNC_DB_URL: str
    JWT_SECRET_KEY: str = "My-default-secret-key"
    # GOOGLE_APP_PASSWORD: str
    SMTP_HOST: str
    SMTP_PORT: int
    SMTP_USERNAME: str
    SMTP_PASSWORD: str
    APP_BASE_URL: str = "http://localhost:8000"
    OAUTH2_CREDENTIALS: dict
    ADMIN_FIRSTNAME: str
    ADMIN_LASTNAME: str
    ADMIN_PASSWORD: str
    ADMIN_USERNAME: str
    ADMIN_PHONE: str
    ADMIN_EMAIL: str
    GDRIVE_CREADS: str = "{}"

    model_config = SettingsConfigDict(
        env_file=".env", env_file_encoding="utf-8"
    )

    @field_validator("OAUTH2_CREDENTIALS", mode="before")
    @classmethod
    def parse_oauth2_credentials(cls, value: object) -> dict:
        if isinstance(value, dict):
            return value
        if isinstance(value, str):
            return json.loads(value)
        raise TypeError("OAUTH2_CREDENTIALS must be a JSON object")

    @property
    def google_oauth_web(self) -> dict:
        web = self.OAUTH2_CREDENTIALS.get("web")
        if not isinstance(web, dict):
            raise ValueError("OAUTH2_CREDENTIALS.web is missing or invalid")
        return web

    @property
    def google_client_id(self) -> str:
        client_id = self.google_oauth_web.get("client_id")
        if not client_id:
            raise ValueError("Google OAuth client_id is missing")
        return str(client_id)


@lru_cache
def get_settings() -> Settings:
    return Settings()  # type: ignore[call-arg]
