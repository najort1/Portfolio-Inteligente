import os
from typing import AsyncGenerator
import pytest_asyncio
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import (
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)

from app.config import settings

# Force test environment in pytest session
settings.ENVIRONMENT = "test"

from app.db.base import Base
from app.db.session import get_db
from app.main import app as fastapi_app
from app.models.project import Project
from app.models.reference import Reference
import app.models  # noqa: F401
from app.services.seed import seed_database

TEST_DB_FILE = "./test_run.db"
TEST_DATABASE_URL = f"sqlite+aiosqlite:///{TEST_DB_FILE}"


@pytest_asyncio.fixture(scope="session")
async def test_engine():
    # Remove any existing test db file
    if os.path.exists(TEST_DB_FILE):
        try:
            os.remove(TEST_DB_FILE)
        except OSError:
            pass

    engine = create_async_engine(
        TEST_DATABASE_URL,
        connect_args={"check_same_thread": False},
        future=True,
    )

    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    yield engine

    await engine.dispose()
    if os.path.exists(TEST_DB_FILE):
        try:
            os.remove(TEST_DB_FILE)
        except OSError:
            pass


@pytest_asyncio.fixture
async def db_session(test_engine) -> AsyncGenerator[AsyncSession, None]:
    async with test_engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
        await conn.run_sync(Base.metadata.create_all)

    session_factory = async_sessionmaker(
        bind=test_engine,
        expire_on_commit=False,
        class_=AsyncSession,
    )
    async with session_factory() as session:
        yield session


@pytest_asyncio.fixture
async def seeded_session(test_engine) -> AsyncGenerator[AsyncSession, None]:
    async with test_engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
        await conn.run_sync(Base.metadata.create_all)

    session_factory = async_sessionmaker(
        bind=test_engine,
        expire_on_commit=False,
        class_=AsyncSession,
    )
    async with session_factory() as session:
        await seed_database(session)
        yield session


@pytest_asyncio.fixture
async def content_samples(seeded_session: AsyncSession) -> None:
    seeded_session.add(Project(
        slug="fixture-rejected-project",
        title="Test project",
        status="REJECTED",
        ai_score=4.0,
        ai_status="REJECTED",
        ai_technical_justification="Example technical justification for a rejected project.",
        ai_rejection_roast="Example roast for a rejected project.",
    ))
    for status in ("PUBLISHED", "PENDING"):
        seeded_session.add(Reference(
            oauth_provider="github",
            oauth_user_id=f"fixture-{status.lower()}",
            author_name="Example reviewer",
            relationship_type="Peer",
            content="Reference moderation fixture.",
            status=status,
        ))
    await seeded_session.commit()


@pytest_asyncio.fixture
async def client(seeded_session: AsyncSession) -> AsyncGenerator[AsyncClient, None]:
    async def override_get_db() -> AsyncGenerator[AsyncSession, None]:
        yield seeded_session

    fastapi_app.dependency_overrides[get_db] = override_get_db
    transport = ASGITransport(app=fastapi_app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        yield ac
    fastapi_app.dependency_overrides.clear()
