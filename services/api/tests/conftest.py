"""Pytest fixtures for Sattva Core API tests (isolated in-memory SQLite)."""

from __future__ import annotations

import os
from collections.abc import AsyncGenerator

import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

# Ensure test settings never touch production DBs
os.environ["SATTVA_ENV"] = "development"
os.environ["SATTVA_DATABASE_URL"] = "sqlite+aiosqlite:///:memory:"
os.environ["SATTVA_AUTO_SEED_DEV_DATA"] = "false"

from app.infrastructure.db.models import Base
from app.infrastructure.db.seed import seed_corpus
from app.infrastructure.db.session import get_db
from app.main import create_app


@pytest.fixture
async def client() -> AsyncGenerator[AsyncClient, None]:
    engine = create_async_engine("sqlite+aiosqlite:///:memory:", echo=False)
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    factory = async_sessionmaker(bind=engine, class_=AsyncSession, expire_on_commit=False)
    async with factory() as seed_session:
        await seed_corpus(seed_session)

    app = create_app()

    async def override_get_db() -> AsyncGenerator[AsyncSession, None]:
        async with factory() as session:
            yield session

    app.dependency_overrides[get_db] = override_get_db

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        yield ac

    await engine.dispose()
