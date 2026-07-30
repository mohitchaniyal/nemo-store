import os
from collections.abc import AsyncGenerator, Generator

import pytest
import pytest_asyncio
from fastapi.testclient import TestClient
from sqlalchemy.ext.asyncio import (
    async_sessionmaker,
    create_async_engine,
)
from sqlmodel import Session, SQLModel, create_engine
from sqlmodel.ext.asyncio.session import AsyncSession
from sqlmodel.pool import StaticPool

from ecommerce.core.config import get_settings
from ecommerce.core.database import get_async_engine, get_async_session
from ecommerce.main import app

os.environ.setdefault(
    "JWT_SECRET_KEY",
    "test-secret-key-for-pytest-only-32-bytes",
)


@pytest.fixture(name="sync_session")
def sync_session_fixture() -> Generator[Session]:
    engine = create_engine(
        "sqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    SQLModel.metadata.create_all(engine)
    with Session(engine) as session:
        yield session

    engine.dispose()


@pytest_asyncio.fixture(name="async_session")
async def async_session_fixture() -> AsyncGenerator[AsyncSession]:
    engine = create_async_engine(
        "sqlite+aiosqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )

    async with engine.begin() as conn:
        await conn.run_sync(SQLModel.metadata.create_all)

    session_maker = async_sessionmaker(
        engine,
        class_=AsyncSession,
        expire_on_commit=False,
    )

    async with session_maker() as session:
        yield session

    await engine.dispose()


@pytest_asyncio.fixture(name="client")
async def client_fixture(
    async_session: AsyncSession,
) -> AsyncGenerator[TestClient]:
    async def get_async_session_override():
        yield async_session

    app.dependency_overrides[get_async_session] = get_async_session_override
    client = TestClient(app)
    yield client
    app.dependency_overrides.clear()
    get_settings.cache_clear()
    get_async_engine.cache_clear()
