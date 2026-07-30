from collections.abc import AsyncGenerator, Generator
from functools import lru_cache

from sqlalchemy import Engine
from sqlalchemy.ext.asyncio import (
    AsyncEngine,
    # AsyncSession,
    async_sessionmaker,
    create_async_engine,
)
from sqlmodel import Session, create_engine
from sqlmodel.ext.asyncio.session import AsyncSession

from .config import get_settings


@lru_cache
def get_sync_engine() -> Engine:
    return create_engine(get_settings().SYNC_DB_URL)


def get_sync_session() -> Generator[Session]:
    with Session(get_sync_engine()) as session:
        yield session


@lru_cache
def get_async_engine() -> AsyncEngine:
    return create_async_engine(
        get_settings().ASYNC_DB_URL,
        echo=False,
        pool_pre_ping=True,
    )


@lru_cache
def get_async_sessionmaker() -> async_sessionmaker[AsyncSession]:
    return async_sessionmaker(
        bind=get_async_engine(),
        class_=AsyncSession,
        expire_on_commit=False,
    )


async def get_async_session() -> AsyncGenerator[AsyncSession]:
    async with get_async_sessionmaker()() as session:
        yield session
