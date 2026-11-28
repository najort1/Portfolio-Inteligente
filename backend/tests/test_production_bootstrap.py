"""
Integration tests for the fresh-database production bootstrap slice.

Covered contract:
- The demo dataset is auto-seeded ONLY in explicit development/test environments; a genuine
  production lifespan leaves a fresh database empty (no sample projects, references or owner).
- GET /api/public/site-settings keeps returning 404 on a fresh production database.
- Under the existing `require_admin` guard only, GET /api/admin/site-settings returns a valid
  transient neutral object so the panel loads, without persisting anything.
- The first PUT validates/trims `owner_name` and `owner_title` only (public contact e-mail is
  NOT mandatory), seeds neutral empty text defaults plus the real project judge config, and
  returns a client error instead of a database not-null failure.
- Existing partial-update semantics are preserved for later PUTs.
- Two concurrent first PUTs are safe: no unhandled unique/not-null failure, no duplicate row.
- The real production OAuth path marks the `oauth_state` and exchanged `portfolio_session`
  cookies Secure while keeping HttpOnly/SameSite=Lax and the numeric-GitHub-id owner boundary.

All provider interactions are mocked; no real credentials or outbound calls are used.
"""

import asyncio
import re
from typing import Any, AsyncGenerator, Dict, List, Optional

import pytest
import pytest_asyncio
from httpx import ASGITransport, AsyncClient
from sqlalchemy import func, select, text
from sqlalchemy.ext.asyncio import (
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)

import app.main as main_module
from app.api import auth as auth_module
from app.api.deps import get_db
from app.config import settings
from app.core.security import create_access_token
from app.db.base import Base
from app.main import app as fastapi_app
from app.models.project import Project
from app.models.reference import Reference
from app.models.site_settings import SiteSettings, default_judge_config
from app.services.seed import SITE_SETTINGS_SEED

SITE_SETTINGS_ID = 1


# ---------------------------------------------------------------------------
# Disposable SQLite fixtures (never touch ./portfolio_dev.db or ./test_run.db)
# ---------------------------------------------------------------------------
@pytest_asyncio.fixture
async def disposable_engine(tmp_path) -> AsyncGenerator[Any, None]:
    db_file = tmp_path / "fresh_production.db"
    engine = create_async_engine(
        f"sqlite+aiosqlite:///{db_file.as_posix()}",
        connect_args={"check_same_thread": False, "timeout": 30},
        future=True,
    )
    try:
        yield engine
    finally:
        await engine.dispose()


@pytest_asyncio.fixture
async def disposable_factory(disposable_engine) -> AsyncGenerator[Any, None]:
    yield async_sessionmaker(
        bind=disposable_engine, expire_on_commit=False, class_=AsyncSession
    )


async def _create_schema(engine) -> None:
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)


async def _count_rows(factory, model) -> int:
    async with factory() as session:
        res = await session.execute(select(func.count()).select_from(model))
        return int(res.scalar() or 0)


async def _run_lifespan(engine, factory, environment: str, monkeypatch) -> None:
    """Runs the genuine FastAPI lifespan against a disposable database.

    `app.main` resolves `engine` / `async_session_factory` from its module globals, so these
    patches are enough to point the real startup path at the disposable SQLite file.
    """
    monkeypatch.setattr(settings, "ENVIRONMENT", environment)
    monkeypatch.setattr(settings, "ENABLE_SCHEDULER", False)
    monkeypatch.setattr(main_module, "engine", engine)
    monkeypatch.setattr(main_module, "async_session_factory", factory)

    async with main_module.lifespan(fastapi_app):
        pass


@pytest_asyncio.fixture
async def production_client(disposable_engine, disposable_factory) -> AsyncGenerator[AsyncClient, None]:
    """Client bound to a disposable schema-first SQLite DB, still without any seeded row."""
    await _create_schema(disposable_engine)

    async def override_get_db() -> AsyncGenerator[AsyncSession, None]:
        async with disposable_factory() as session:
            yield session

    fastapi_app.dependency_overrides[get_db] = override_get_db
    transport = ASGITransport(app=fastapi_app)
    try:
        async with AsyncClient(transport=transport, base_url="http://testserver") as ac:
            yield ac
    finally:
        fastapi_app.dependency_overrides.clear()


def _owner_headers(user_id: Optional[int] = None, provider: str = "github") -> Dict[str, str]:
    uid = str(settings.ADMIN_GITHUB_ID if user_id is None else user_id)
    token = create_access_token(
        {
            "sub": uid,
            "id": uid,
            "role": "admin",
            "username": "owner",
            "oauth_provider": provider,
            "oauth_user_id": uid,
            "author_name": "Owner",
        }
    )
    return {"Authorization": f"Bearer {token}"}


def _non_owner_headers() -> Dict[str, str]:
    uid = str(settings.ADMIN_GITHUB_ID + 4242)
    token = create_access_token(
        {
            "sub": uid,
            "id": uid,
            "role": "admin",
            "username": "intruder",
            "oauth_provider": "github",
            "oauth_user_id": uid,
            "author_name": "Intruder",
        }
    )
    return {"Authorization": f"Bearer {token}"}


def _set_cookie_headers(response) -> List[str]:
    return response.headers.get_list("set-cookie")


def _cookie_named(response, name: str) -> str:
    for header in _set_cookie_headers(response):
        if header.split("=", 1)[0].strip().lower() == name.lower():
            return header
    raise AssertionError(f"cookie {name!r} not found in {_set_cookie_headers(response)}")


def _assert_cookie_flags(header: str, *, secure: bool) -> None:
    lowered = header.lower()
    assert "httponly" in lowered, header
    assert "samesite=lax" in lowered, header
    if secure:
        assert re.search(r"(^|;\s*)secure(;|$)", lowered), header
    else:
        assert not re.search(r"(^|;\s*)secure(;|$)", lowered), header


def _cookie_pair(header: str) -> str:
    """Builds the `name=value` pair for a manual request Cookie header.

    Secure cookies are intentionally not replayed through the httpx jar over the plain-HTTP
    test base URL (that mirrors real browser behaviour), so the state cookie is re-attached
    explicitly to exercise the callback path.
    """
    return header.split(";", 1)[0].strip()


# ---------------------------------------------------------------------------
# R1/R2 — startup hard prohibition of the demo seed outside explicit dev/test
# ---------------------------------------------------------------------------
@pytest.mark.asyncio
async def test_production_lifespan_never_seeds_demo_data(
    disposable_engine, disposable_factory, monkeypatch
):
    """A genuine production lifespan must leave the new database completely empty."""
    await _run_lifespan(disposable_engine, disposable_factory, "production", monkeypatch)

    assert await _count_rows(disposable_factory, SiteSettings) == 0
    assert await _count_rows(disposable_factory, Project) == 0
    assert await _count_rows(disposable_factory, Reference) == 0

    async with disposable_engine.connect() as conn:
        tables = await conn.execute(
            text("SELECT name FROM sqlite_master WHERE type='table'")
        )
        names = {row[0] for row in tables}
    assert {"site_settings", "projects", "references", "sync_runs"}.issubset(names)


@pytest.mark.asyncio
@pytest.mark.parametrize("environment", ["Development", "TEST", "dev"])
async def test_development_lifespan_still_seeds_demo_data(
    disposable_engine, disposable_factory, monkeypatch, environment
):
    """Explicit dev/test environments keep the previous automatic demo seed behaviour."""
    await _run_lifespan(disposable_engine, disposable_factory, environment, monkeypatch)

    assert await _count_rows(disposable_factory, SiteSettings) == 1
    assert await _count_rows(disposable_factory, Project) == 7
    assert await _count_rows(disposable_factory, Reference) == 3

    async with disposable_factory() as session:
        row = await session.get(SiteSettings, SITE_SETTINGS_ID)
        assert row is not None
        assert row.owner_name == SITE_SETTINGS_SEED["owner_name"]


@pytest.mark.asyncio
async def test_unknown_or_empty_environment_fails_closed(
    disposable_engine, disposable_factory, monkeypatch
):
    """Unset/unknown environments count as non-dev and must not seed sample data."""
    for environment in ("", "staging", "prod"):
        await _run_lifespan(disposable_engine, disposable_factory, environment, monkeypatch)

    assert await _count_rows(disposable_factory, SiteSettings) == 0
    assert await _count_rows(disposable_factory, Project) == 0


@pytest.mark.asyncio
async def test_production_fresh_public_site_settings_stays_404(
    production_client: AsyncClient, disposable_factory
):
    """Until a legitimate owner creates the singleton, the public endpoint must 404."""
    resp = await production_client.get("/api/public/site-settings")
    assert resp.status_code == 404
    assert "not found" in resp.json()["detail"].lower()

    # Public read paths expose no fabricated content either.
    projects = await production_client.get("/api/public/projects")
    assert projects.status_code == 200
    assert projects.json() == []
    references = await production_client.get("/api/public/references")
    assert references.status_code == 200
    assert references.json() == []

    assert await _count_rows(disposable_factory, SiteSettings) == 0


# ---------------------------------------------------------------------------
# R3 — admin panel loads on an empty database without persisting anything
# ---------------------------------------------------------------------------
@pytest.mark.asyncio
async def test_admin_get_neutral_singleton_without_persisting(
    production_client: AsyncClient, disposable_factory, monkeypatch
):
    monkeypatch.setattr(settings, "ENVIRONMENT", "production")

    resp = await production_client.get(
        "/api/admin/site-settings", headers=_owner_headers()
    )
    assert resp.status_code == 200

    data = resp.json()
    # Neutral, valid and complete: the panel form can load every field.
    for required in (
        "owner_name",
        "owner_title",
        "business_headline",
        "business_bio",
        "business_summary",
        "technical_headline",
        "technical_bio",
        "technical_summary",
    ):
        assert data[required] == "", f"{required} must be neutral/empty, got {data[required]!r}"

    # No invented identity or contact data: optional fields stay absent/null.
    for optional in (
        "avatar_url",
        "github_url",
        "linkedin_url",
        "email",
        "about_title",
        "about_body",
        "location",
        "availability_note",
        "cv_url",
        "seo_description",
        "seo_og_image",
        "seo_keywords",
    ):
        assert data[optional] is None, f"{optional} must stay absent, got {data[optional]!r}"

    assert data["id"] == SITE_SETTINGS_ID
    assert data["stack_groups"] == []
    assert data["translations"] == {}
    assert isinstance(data["updated_at"], str)

    # Real judge configuration, not invented per-request content.
    expected_judge = default_judge_config()
    assert data["judge_config"] == expected_judge
    assert data["judge_config"]["min_score_approval"] == expected_judge["min_score_approval"]
    assert data["judge_config"]["system_prompt"] == expected_judge["system_prompt"]

    # Transient only: nothing was written by the GET.
    assert await _count_rows(disposable_factory, SiteSettings) == 0


@pytest.mark.asyncio
async def test_admin_settings_keep_existing_authorization_guards(
    production_client: AsyncClient, disposable_factory, monkeypatch
):
    """The neutral GET adds no new auth path: only the verified owner passes `require_admin`."""
    monkeypatch.setattr(settings, "ENVIRONMENT", "production")

    anonymous = await production_client.get("/api/admin/site-settings")
    assert anonymous.status_code == 401

    non_owner = await production_client.get(
        "/api/admin/site-settings", headers=_non_owner_headers()
    )
    assert non_owner.status_code == 403
    assert "restricted" in non_owner.json()["detail"].lower()

    non_github = await production_client.get(
        "/api/admin/site-settings", headers=_owner_headers(provider="linkedin")
    )
    assert non_github.status_code == 403

    # Not-owner and anonymous attempts never create the singleton.
    assert await _count_rows(disposable_factory, SiteSettings) == 0


# ---------------------------------------------------------------------------
# R4/R5 — first PUT onboarding: validation, neutral defaults, judge config
# ---------------------------------------------------------------------------
@pytest.mark.asyncio
async def test_first_put_onboards_owner_without_email(
    production_client: AsyncClient, disposable_factory, monkeypatch
):
    monkeypatch.setattr(settings, "ENVIRONMENT", "production")

    payload = {"owner_name": "  Ada Engineer  ", "owner_title": "  Staff SRE  "}
    resp = await production_client.put(
        "/api/admin/site-settings", json=payload, headers=_owner_headers()
    )
    assert resp.status_code == 200

    data = resp.json()
    # Validation + trimming of the two required identity fields.
    assert data["owner_name"] == "Ada Engineer"
    assert data["owner_title"] == "Staff SRE"
    # Public contact e-mail is NOT mandatory and stays absent (privacy).
    assert data["email"] is None
    # Non-required text fields remain neutral instead of invented demo copy.
    assert data["business_headline"] == ""
    assert data["business_bio"] == ""
    assert data["technical_summary"] == ""
    assert data["stack_groups"] == []
    assert data["translations"] == {}
    assert data["judge_config"] == default_judge_config()

    assert await _count_rows(disposable_factory, SiteSettings) == 1
    assert await _count_rows(disposable_factory, Project) == 0
    assert await _count_rows(disposable_factory, Reference) == 0


@pytest.mark.asyncio
async def test_public_settings_after_onboarding_contain_only_owner_data(
    production_client: AsyncClient, disposable_factory, monkeypatch
):
    """After legitimate owner creation the public site reads the saved values, no demo data."""
    monkeypatch.setattr(settings, "ENVIRONMENT", "production")

    created = await production_client.put(
        "/api/admin/site-settings",
        json={
            "owner_name": "Ada Engineer",
            "owner_title": "Staff SRE",
            "business_headline": "Reliability engineering",
            "business_bio": "Keeps production calm.",
            "business_summary": "SLOs and error budgets.",
            "technical_headline": "Distributed systems",
            "technical_bio": "Go, Postgres, Kubernetes.",
            "technical_summary": "Observability first.",
        },
        headers=_owner_headers(),
    )
    assert created.status_code == 200

    public = await production_client.get("/api/public/site-settings")
    assert public.status_code == 200
    body = public.json()
    assert body["owner_name"] == "Ada Engineer"
    assert body["owner_title"] == "Staff SRE"
    assert body["email"] is None
    assert body["business_headline"] == "Reliability engineering"
    assert body["technical_summary"] == "Observability first."

    # Leaked demo identity/dataset must never appear.
    serialized = str(body)
    assert SITE_SETTINGS_SEED["owner_name"] not in serialized
    assert SITE_SETTINGS_SEED["email"] not in serialized
    assert (await production_client.get("/api/public/projects")).json() == []
    assert (await production_client.get("/api/public/references")).json() == []
    assert (await production_client.get("/api/public/cemetery")).json() == []

    assert await _count_rows(disposable_factory, Project) == 0
    assert await _count_rows(disposable_factory, Reference) == 0


@pytest.mark.asyncio
@pytest.mark.parametrize(
    "payload",
    [
        {"owner_name": "Ada Engineer"},
        {"owner_title": "Staff SRE"},
        {"owner_name": "", "owner_title": "Staff SRE"},
        {"owner_name": "   ", "owner_title": "Staff SRE"},
        {"owner_name": "Ada Engineer", "owner_title": "\n\t "},
    ],
)
async def test_first_put_rejects_incomplete_owner_identity(
    production_client: AsyncClient, disposable_factory, monkeypatch, payload
):
    """Both identity fields are required (trimmed/non-empty) and nothing is persisted on error."""
    monkeypatch.setattr(settings, "ENVIRONMENT", "production")

    resp = await production_client.put(
        "/api/admin/site-settings", json=payload, headers=_owner_headers()
    )
    assert resp.status_code == 422, resp.text
    assert "owner_" in resp.json()["detail"]
    assert await _count_rows(disposable_factory, SiteSettings) == 0


@pytest.mark.asyncio
@pytest.mark.parametrize(
    "field",
    ["business_headline", "business_bio", "business_summary", "technical_bio"],
)
async def test_first_put_null_required_text_is_client_error_not_500(
    production_client: AsyncClient, disposable_factory, monkeypatch, field
):
    """A null for a NOT NULL column must be rejected as 422 instead of a DB integrity 500."""
    monkeypatch.setattr(settings, "ENVIRONMENT", "production")

    resp = await production_client.put(
        "/api/admin/site-settings",
        json={"owner_name": "Ada Engineer", "owner_title": "Staff SRE", field: None},
        headers=_owner_headers(),
    )
    assert resp.status_code == 422, resp.text
    assert field in resp.json()["detail"]
    assert await _count_rows(disposable_factory, SiteSettings) == 0


@pytest.mark.asyncio
async def test_non_owner_first_put_is_rejected_and_not_persisted(
    production_client: AsyncClient, disposable_factory, monkeypatch
):
    """A non-owner cannot create the singleton, so no onboarding data leaks into the DB."""
    monkeypatch.setattr(settings, "ENVIRONMENT", "production")

    payload = {"owner_name": "Intruder", "owner_title": "Admin"}
    assert (
        await production_client.put("/api/admin/site-settings", json=payload)
    ).status_code == 401
    assert (
        await production_client.put(
            "/api/admin/site-settings", json=payload, headers=_non_owner_headers()
        )
    ).status_code == 403

    assert await _count_rows(disposable_factory, SiteSettings) == 0
    assert (
        await production_client.get("/api/public/site-settings")
    ).status_code == 404


# ---------------------------------------------------------------------------
# R6 — existing partial-update semantics are preserved
# ---------------------------------------------------------------------------
@pytest.mark.asyncio
async def test_partial_update_semantics_preserved_after_onboarding(
    production_client: AsyncClient, disposable_factory, monkeypatch
):
    monkeypatch.setattr(settings, "ENVIRONMENT", "production")
    headers = _owner_headers()

    first = await production_client.put(
        "/api/admin/site-settings",
        json={"owner_name": "Ada Engineer", "owner_title": "Staff SRE"},
        headers=headers,
    )
    assert first.status_code == 200

    # Partial update touching one non-identity field only.
    second = await production_client.put(
        "/api/admin/site-settings",
        json={"business_headline": "Reliability engineering"},
        headers=headers,
    )
    assert second.status_code == 200
    body = second.json()
    assert body["business_headline"] == "Reliability engineering"
    assert body["owner_name"] == "Ada Engineer"
    assert body["owner_title"] == "Staff SRE"

    # Explicit null clearing of an optional field still works and is not treated as required.
    cleared = await production_client.put(
        "/api/admin/site-settings",
        json={"email": None, "location": None},
        headers=headers,
    )
    assert cleared.status_code == 200
    assert cleared.json()["email"] is None
    assert cleared.json()["owner_name"] == "Ada Engineer"

    # judge_config keeps its existing merge semantics.
    merged = await production_client.put(
        "/api/admin/site-settings",
        json={"judge_config": {"min_score_approval": 8.5}},
        headers=headers,
    )
    assert merged.status_code == 200
    config = merged.json()["judge_config"]
    assert config["min_score_approval"] == 8.5
    assert config["system_prompt"] == default_judge_config()["system_prompt"]
    assert config["max_tokens_per_repo"] == default_judge_config()["max_tokens_per_repo"]

    # A later PUT that re-sends a trimmed identity keeps normalizing it.
    retrim = await production_client.put(
        "/api/admin/site-settings",
        json={"owner_title": "  Principal SRE  "},
        headers=headers,
    )
    assert retrim.status_code == 200
    assert retrim.json()["owner_title"] == "Principal SRE"
    assert retrim.json()["owner_name"] == "Ada Engineer"


@pytest.mark.asyncio
async def test_later_put_keeps_previously_permitted_empty_identity(
    production_client: AsyncClient, disposable_factory, monkeypatch
):
    """Non-onboarding PUTs keep the old permissiveness for already-created settings.

    The non-empty requirement belongs to first onboarding only; afterwards the previous
    partial-update contract is preserved (an explicitly blank string is still accepted),
    while an explicit null for a NOT NULL column stays a client error.
    """
    monkeypatch.setattr(settings, "ENVIRONMENT", "production")
    headers = _owner_headers()

    assert (
        await production_client.put(
            "/api/admin/site-settings",
            json={"owner_name": "Ada Engineer", "owner_title": "Staff SRE"},
            headers=headers,
        )
    ).status_code == 200

    blanked = await production_client.put(
        "/api/admin/site-settings", json={"owner_name": ""}, headers=headers
    )
    assert blanked.status_code == 200
    assert blanked.json()["owner_name"] == ""
    assert blanked.json()["owner_title"] == "Staff SRE"

    nulled = await production_client.put(
        "/api/admin/site-settings", json={"owner_name": None}, headers=headers
    )
    assert nulled.status_code == 422


@pytest.mark.asyncio
async def test_seeded_database_keeps_previous_behaviour(
    production_client: AsyncClient, disposable_factory, monkeypatch
):
    """Existing (dev-seeded) databases are untouched by the bootstrap path."""
    monkeypatch.setattr(settings, "ENVIRONMENT", "production")
    async with disposable_factory() as session:
        session.add(
            SiteSettings(
                **SITE_SETTINGS_SEED,
            )
        )
        await session.commit()

    resp = await production_client.get(
        "/api/admin/site-settings", headers=_owner_headers()
    )
    assert resp.status_code == 200
    assert resp.json()["owner_name"] == SITE_SETTINGS_SEED["owner_name"]

    await production_client.put(
        "/api/admin/site-settings",
        json={"owner_title": "Principal Engineer"},
        headers=_owner_headers(),
    )
    assert await _count_rows(disposable_factory, SiteSettings) == 1


# ---------------------------------------------------------------------------
# R7 — concurrent first PUT must not raise an unhandled uniqueness/not-null failure
# ---------------------------------------------------------------------------
@pytest.mark.parametrize("dialect_name", ["sqlite", "postgresql"])
def test_bootstrap_insert_uses_narrow_conflict_clause(dialect_name):
    """Both supported backends must emit `ON CONFLICT (id) DO NOTHING` for the singleton.

    This is the narrow, migration-free concurrency measure: a lost race becomes a no-op
    insert instead of an unhandled UNIQUE violation, and no proxy/database feature is added.
    """
    from sqlalchemy.dialects import postgresql, sqlite

    from app.api.admin import _bootstrap_insert_statement, _bootstrap_site_settings_values

    dialect = sqlite.dialect() if dialect_name == "sqlite" else postgresql.dialect()
    values = _bootstrap_site_settings_values(
        {"owner_name": "Ada Engineer", "owner_title": "Staff SRE"}
    )
    compiled = str(
        _bootstrap_insert_statement(dict(values), dialect_name).compile(dialect=dialect)
    )

    normalized = " ".join(compiled.split())
    assert "INSERT INTO site_settings" in normalized
    assert "ON CONFLICT (id) DO NOTHING" in normalized
    # Unset optional columns must stay absent, not be written as NULL placeholders.
    assert "email" not in normalized
    assert "avatar_url" not in normalized


@pytest.mark.asyncio
async def test_concurrent_first_put_creates_single_row(
    production_client: AsyncClient, disposable_factory, monkeypatch
):
    """Two simultaneous onboarding PUTs: both succeed, exactly one row, no mixed/empty state."""
    monkeypatch.setattr(settings, "ENVIRONMENT", "production")

    payloads = [
        {
            "owner_name": "Ada Engineer",
            "owner_title": "Staff SRE",
            "business_headline": "Reliability engineering",
        },
        {
            "owner_name": "Grace Hopper",
            "owner_title": "Principal Engineer",
            "business_headline": "Compiler engineering",
        },
    ]
    headers = _owner_headers()

    responses = await asyncio.gather(
        *[
            production_client.put("/api/admin/site-settings", json=payload, headers=headers)
            for payload in payloads
        ]
    )

    for resp in responses:
        assert resp.status_code == 200, resp.text

    assert await _count_rows(disposable_factory, SiteSettings) == 1

    async with disposable_factory() as session:
        row = await session.get(SiteSettings, SITE_SETTINGS_ID)
        assert row is not None
        assert row.owner_name in {"Ada Engineer", "Grace Hopper"}
        # The winning payload is applied atomically: identity and headline stay paired.
        pair = {
            "Ada Engineer": ("Staff SRE", "Reliability engineering"),
            "Grace Hopper": ("Principal Engineer", "Compiler engineering"),
        }[row.owner_name]
        assert (row.owner_title, row.business_headline) == pair
        # NOT NULL columns never end up NULL, and no demo data replaced the neutral defaults.
        assert row.technical_bio == ""
        assert row.judge_config == default_judge_config()
        assert row.email is None

    # Each concurrent caller observed a valid, fully-populated admin object.
    for resp in responses:
        body = resp.json()
        assert body["owner_name"] in {"Ada Engineer", "Grace Hopper"}
        assert body["judge_config"]["system_prompt"]


@pytest.mark.asyncio
async def test_concurrent_bootstrap_defaults_never_clobber_owner_data(    production_client: AsyncClient, disposable_factory, monkeypatch
):
    """A losing concurrent onboarding must not blank fields it never explicitly sent.

    The neutral bootstrap defaults (empty strings) belong to the INSERT only. After a lost
    race the request re-applies just its own explicit fields, so `business_bio` written by
    the winner survives even when the other request omits it.
    """
    monkeypatch.setattr(settings, "ENVIRONMENT", "production")
    headers = _owner_headers()

    with_bio = {
        "owner_name": "Ada Engineer",
        "owner_title": "Staff SRE",
        "business_bio": "Keeps production calm.",
    }
    without_bio = {"owner_name": "Grace Hopper", "owner_title": "Principal Engineer"}

    responses = await asyncio.gather(
        production_client.put("/api/admin/site-settings", json=with_bio, headers=headers),
        production_client.put("/api/admin/site-settings", json=without_bio, headers=headers),
    )
    for resp in responses:
        assert resp.status_code == 200, resp.text

    assert await _count_rows(disposable_factory, SiteSettings) == 1
    async with disposable_factory() as session:
        row = await session.get(SiteSettings, SITE_SETTINGS_ID)
        assert row is not None
        assert row.business_bio == "Keeps production calm."
        assert row.technical_bio == ""
        assert row.email is None


@pytest.mark.asyncio
async def test_bootstrap_insert_loses_race_without_error_or_overwrite(
    disposable_engine, disposable_factory
):
    """Deterministic proof of the concurrency measure, independent of request scheduling.

    Both sessions observe an empty table (the exact interleaving of two concurrent first
    PUTs), then both attempt the bootstrap INSERT. The loser must not raise an unhandled
    integrity error and must not overwrite the row the winner committed.
    """
    from app.api.admin import _bootstrap_insert_statement, _bootstrap_site_settings_values

    await _create_schema(disposable_engine)

    winner_values = _bootstrap_site_settings_values(
        {
            "owner_name": "Ada Engineer",
            "owner_title": "Staff SRE",
            "business_headline": "Reliability engineering",
        }
    )
    loser_values = _bootstrap_site_settings_values(
        {"owner_name": "Grace Hopper", "owner_title": "Principal Engineer"}
    )

    async with disposable_factory() as winner, disposable_factory() as loser:
        # Both reads happen before either insert: the genuine race window.
        assert (await winner.execute(select(SiteSettings))).scalar_one_or_none() is None
        assert (await loser.execute(select(SiteSettings))).scalar_one_or_none() is None

        await winner.execute(
            _bootstrap_insert_statement(dict(winner_values), "sqlite")
        )
        await winner.commit()

        # No IntegrityError, no exception: the losing bootstrap is a no-op.
        await loser.execute(_bootstrap_insert_statement(dict(loser_values), "sqlite"))
        await loser.commit()

    assert await _count_rows(disposable_factory, SiteSettings) == 1
    async with disposable_factory() as session:
        row = await session.get(SiteSettings, SITE_SETTINGS_ID)
        assert row is not None
        # The winner's data is intact; the loser's bootstrap defaults never replaced it.
        assert row.owner_name == "Ada Engineer"
        assert row.owner_title == "Staff SRE"
        assert row.business_headline == "Reliability engineering"
        assert row.business_bio == ""
        assert row.judge_config == default_judge_config()


# ---------------------------------------------------------------------------
# R9 — end-to-end ASGI startup: genuine lifespan + real DB dependency wiring
# ---------------------------------------------------------------------------
@pytest.mark.filterwarnings("ignore::starlette.exceptions.StarletteDeprecationWarning")
def test_whole_production_startup_and_onboarding_over_real_dependency(
    tmp_path, monkeypatch
):
    """Runs the real ASGI lifespan and the real `get_db` dependency on a fresh SQLite file.

    No dependency override is used here: the engine/session factory of `app.db.session` are
    pointed at a disposable file, so the request path hits exactly the production wiring:
    schema creation on startup, no demo seed, 404 for the public site, neutral admin GET,
    owner PUT onboarding without a public e-mail, then public settings served from the DB.
    """
    import sqlite3

    # Imported locally so the library's own deprecation warning stays inside this test,
    # where the marker above can scope it, instead of leaking into collection.
    from fastapi.testclient import TestClient

    import app.db.session as session_module

    db_file = tmp_path / "lifespan_fresh.db"
    engine = create_async_engine(
        f"sqlite+aiosqlite:///{db_file.as_posix()}",
        connect_args={"check_same_thread": False},
        future=True,
    )
    factory = async_sessionmaker(bind=engine, expire_on_commit=False, class_=AsyncSession)

    monkeypatch.setattr(settings, "ENVIRONMENT", "production")
    monkeypatch.setattr(settings, "ENABLE_SCHEDULER", False)
    monkeypatch.setattr(main_module, "engine", engine)
    monkeypatch.setattr(main_module, "async_session_factory", factory)
    monkeypatch.setattr(session_module, "engine", engine)
    monkeypatch.setattr(session_module, "async_session_factory", factory)

    with TestClient(fastapi_app) as sync_client:
        public_before = sync_client.get("/api/public/site-settings")
        assert public_before.status_code == 404

        admin_before = sync_client.get(
            "/api/admin/site-settings", headers=_owner_headers()
        )
        assert admin_before.status_code == 200
        assert admin_before.json()["owner_name"] == ""
        assert admin_before.json()["email"] is None

        onboarded = sync_client.put(
            "/api/admin/site-settings",
            json={
                "owner_name": " Ada Engineer ",
                "owner_title": "Staff SRE",
                "business_headline": "Reliability engineering",
            },
            headers=_owner_headers(),
        )
        assert onboarded.status_code == 200, onboarded.text
        assert onboarded.json()["owner_name"] == "Ada Engineer"
        assert onboarded.json()["email"] is None

        public_after = sync_client.get("/api/public/site-settings")
        assert public_after.status_code == 200
        body = public_after.json()
        assert body["owner_name"] == "Ada Engineer"
        assert body["email"] is None
        assert body["business_headline"] == "Reliability engineering"

        # No demo dataset anywhere in the public surface.
        assert sync_client.get("/api/public/projects").json() == []
        assert sync_client.get("/api/public/references").json() == []
        assert sync_client.get("/api/public/cemetery").json() == []

    # Inspect the file directly with the stdlib driver: one singleton row, zero sample rows.
    with sqlite3.connect(db_file) as conn:
        counts = {
            table: conn.execute(f'SELECT COUNT(*) FROM "{table}"').fetchone()[0]
            for table in ("site_settings", "projects", "references")
        }
    assert counts == {"site_settings": 1, "projects": 0, "references": 0}


# ---------------------------------------------------------------------------
# R8 — production OAuth cookies are Secure, still HttpOnly + SameSite=Lax
# ---------------------------------------------------------------------------
class _FakeProviderResponse:
    def __init__(self, payload: Dict[str, Any]):
        self._payload = payload

    def json(self) -> Dict[str, Any]:
        return self._payload


class _FakeProviderClient:
    """Mocked OAuth provider client: no network, no real credentials."""

    user_payload: Dict[str, Any] = {}

    def __init__(self, *args, **kwargs):
        pass

    async def __aenter__(self):
        return self

    async def __aexit__(self, exc_type, exc, tb):
        return False

    async def post(self, url, headers=None, data=None):
        assert "access_token" in url or "accessToken" in url
        return _FakeProviderResponse({"access_token": "fake-provider-access-token"})

    async def get(self, url, headers=None):
        return _FakeProviderResponse(dict(self.user_payload))


@pytest.fixture
def mocked_provider(monkeypatch) -> None:
    monkeypatch.setattr(auth_module.httpx, "AsyncClient", _FakeProviderClient)


def _owner_user_payload() -> Dict[str, Any]:
    return {
        "id": settings.ADMIN_GITHUB_ID,
        "login": "owner",
        "name": "Verified Owner",
        "avatar_url": "https://avatars.example/owner.png",
        "html_url": "https://github.com/owner",
    }


def _non_owner_user_payload() -> Dict[str, Any]:
    return {
        "id": settings.ADMIN_GITHUB_ID + 777,
        "login": "peer",
        "name": "Peer Engineer",
        "avatar_url": "https://avatars.example/peer.png",
        "html_url": "https://github.com/peer",
    }


@pytest.mark.asyncio
async def test_production_oauth_cookies_are_secure(
    production_client: AsyncClient, monkeypatch, mocked_provider
):
    """Real production OAuth path: state + session cookies are Secure, HttpOnly, SameSite=Lax."""
    monkeypatch.setattr(settings, "ENVIRONMENT", "production")
    monkeypatch.setattr(settings, "ALLOW_DEV_AUTH", False)
    monkeypatch.setattr(settings, "GITHUB_CLIENT_ID", "fake-client-id")
    monkeypatch.setattr(settings, "GITHUB_CLIENT_SECRET", "fake-client-secret")
    _FakeProviderClient.user_payload = _owner_user_payload()

    login = await production_client.get(
        "/api/auth/github/login",
        headers={"Accept": "text/html,application/xhtml+xml"},
        follow_redirects=False,
    )
    assert login.status_code == 302
    assert login.headers["location"].startswith("https://github.com/login/oauth/authorize")
    state_cookie = _cookie_named(login, "oauth_state")
    _assert_cookie_flags(state_cookie, secure=True)
    state = state_cookie.split("=", 1)[1].split(";", 1)[0]

    callback = await production_client.get(
        f"/api/auth/github/callback?code=real_looking_code&state={state}",
        headers={
            "Accept": "text/html,application/xhtml+xml",
            "Cookie": _cookie_pair(state_cookie),
        },
        follow_redirects=False,
    )
    assert callback.status_code == 302, callback.text
    location = callback.headers["location"]
    assert "/admin?auth_code=" in location
    assert "eyJ" not in location
    assert "oauth_token=" not in location

    session_cookie = _cookie_named(callback, "portfolio_session")
    _assert_cookie_flags(session_cookie, secure=True)

    # The exchanged session re-issues the cookie with the same hardened flags.
    auth_code = location.split("auth_code=", 1)[1].split("&", 1)[0]
    exchange = await production_client.post(
        "/api/auth/exchange", json={"code": auth_code}
    )
    assert exchange.status_code == 200
    exchanged_cookie = _cookie_named(exchange, "portfolio_session")
    _assert_cookie_flags(exchanged_cookie, secure=True)
    assert exchange.json()["user"]["role"] == "admin"
    assert exchange.json()["user"]["oauth_user_id"] == str(settings.ADMIN_GITHUB_ID)

    # Owner boundary is unchanged: the exchanged token is the ONLY thing that opens admin.
    token = exchange.json()["access_token"]
    owner_view = await production_client.get(
        "/api/admin/site-settings", headers={"Authorization": f"Bearer {token}"}
    )
    assert owner_view.status_code == 200


@pytest.mark.asyncio
async def test_production_non_owner_session_keeps_guest_boundary(
    production_client: AsyncClient, monkeypatch, mocked_provider
):
    """A real GitHub login for another numeric id stays a guest and never reaches admin."""
    monkeypatch.setattr(settings, "ENVIRONMENT", "production")
    monkeypatch.setattr(settings, "ALLOW_DEV_AUTH", False)
    monkeypatch.setattr(settings, "GITHUB_CLIENT_ID", "fake-client-id")
    monkeypatch.setattr(settings, "GITHUB_CLIENT_SECRET", "fake-client-secret")
    _FakeProviderClient.user_payload = _non_owner_user_payload()

    login = await production_client.get(
        "/api/auth/github/login",
        headers={"Accept": "text/html"},
        follow_redirects=False,
    )
    state_cookie = _cookie_named(login, "oauth_state")
    _assert_cookie_flags(state_cookie, secure=True)
    state = state_cookie.split("=", 1)[1].split(";", 1)[0]

    callback = await production_client.get(
        f"/api/auth/github/callback?code=real_looking_code&state={state}",
        headers={"Accept": "text/html", "Cookie": _cookie_pair(state_cookie)},
        follow_redirects=False,
    )
    assert callback.status_code == 302
    _assert_cookie_flags(_cookie_named(callback, "portfolio_session"), secure=True)

    auth_code = callback.headers["location"].split("auth_code=", 1)[1].split("&", 1)[0]
    exchange = await production_client.post("/api/auth/exchange", json={"code": auth_code})
    assert exchange.status_code == 200
    assert exchange.json()["user"]["role"] == "guest"

    token = exchange.json()["access_token"]
    denied = await production_client.get(
        "/api/admin/site-settings", headers={"Authorization": f"Bearer {token}"}
    )
    assert denied.status_code == 403

    replayed = await production_client.post("/api/auth/exchange", json={"code": auth_code})
    assert replayed.status_code == 403


@pytest.mark.asyncio
async def test_non_production_oauth_cookies_stay_usable_over_http(
    production_client: AsyncClient, monkeypatch
):
    """Development keeps working over plain HTTP: cookies must not be marked Secure."""
    monkeypatch.setattr(settings, "ENVIRONMENT", "development")
    monkeypatch.setattr(settings, "ALLOW_DEV_AUTH", True)

    login = await production_client.get(
        "/api/auth/github/login",
        headers={"Accept": "text/html"},
        follow_redirects=False,
    )
    assert login.status_code == 302
    _assert_cookie_flags(_cookie_named(login, "oauth_state"), secure=False)

    dev_login = await production_client.post(
        "/api/auth/dev-login", json={"username": "owner", "role": "admin"}
    )
    assert dev_login.status_code == 200
    _assert_cookie_flags(_cookie_named(dev_login, "portfolio_session"), secure=False)


@pytest.mark.asyncio
async def test_production_dev_login_and_mock_provider_stay_disabled(
    production_client: AsyncClient, monkeypatch
):
    """Hardening is unchanged: production refuses dev login and the mock provider fallback."""
    monkeypatch.setattr(settings, "ENVIRONMENT", "production")
    monkeypatch.setattr(settings, "ALLOW_DEV_AUTH", True)
    monkeypatch.setattr(settings, "GITHUB_CLIENT_ID", None)
    monkeypatch.setattr(settings, "GITHUB_CLIENT_SECRET", None)

    dev_login = await production_client.post(
        "/api/auth/dev-login", json={"username": "owner", "role": "admin"}
    )
    assert dev_login.status_code == 403

    login = await production_client.get("/api/auth/github/login")
    assert login.status_code == 500
    assert "not configured in production" in login.json()["detail"]
