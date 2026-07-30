from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict
import json

class Settings(BaseSettings):
    ASYNC_DB_URL: str
    SYNC_DB_URL: str
    JWT_SECRET_KEY: str = "My-default-secret-key"

    ADMIN_FIRSTNAME: str 
    ADMIN_LASTNAME: str 
    ADMIN_PASSWORD: str 
    ADMIN_USERNAME: str 
    ADMIN_PHONE: str 
    ADMIN_EMAIL: str 
    GDRIVE_CREADS : str = "{}"

    model_config = SettingsConfigDict(
        env_file=".env", env_file_encoding="utf-8"
    )





@lru_cache
def get_settings() -> Settings:
    return Settings()  # type: ignore[call-arg]
