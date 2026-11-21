import uuid
import pytest
from httpx import AsyncClient
from sqlalchemy import select, text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.resolver import apply_ai_evaluation_to_project, resolve_project
from app.models.project import Project
from app.models.reference import Reference
from app.models.site_settings import SiteSettings
from app.models.sync_run import SyncRun
from app.services.seed import seed_database


@pytest.mark.asyncio
async def test_database_schema_creation(test_engine):
    """Proves that all tables exist and can execute basic queries."""
    async with test_engine.connect() as conn:
        res = await conn.execute(text("SELECT 1"))
        assert res.scalar() == 1

        # Check table queries with quoted identifiers (references is a reserved SQL keyword in SQLite)
        for table in ["site_settings", "projects", "references", "sync_runs"]:
            r = await conn.execute(text(f'SELECT COUNT(*) FROM "{table}"'))
            assert r.scalar() is not None


@pytest.mark.asyncio
async def test_idempotent_seed_execution(db_session: AsyncSession):
    """Proves that seed_database can run multiple times idempotently without integrity errors."""
    counts1 = await seed_database(db_session)
    assert counts1["settings"] == 1
    assert counts1["projects"] == 7
    assert counts1["references"] == 3

    # Run seed second time to verify idempotency
    counts2 = await seed_database(db_session)
    assert counts2["settings"] == 1
    assert counts2["projects"] == 7
    assert counts2["references"] == 3

    # Verify database counts
    res_settings = await db_session.execute(select(SiteSettings))
    assert len(res_settings.scalars().all()) == 1

    res_projects = await db_session.execute(select(Project))
    assert len(res_projects.scalars().all()) == 7

    res_references = await db_session.execute(select(Reference))
    assert len(res_references.scalars().all()) == 3


@pytest.mark.asyncio
async def test_seed_content_pt_br_and_models(seeded_session: AsyncSession):
    """Proves that seed content is rich, realistic, and correctly localized in PT-BR."""
    # 1. SiteSettings
    settings = await seeded_session.get(SiteSettings, 1)
    assert settings is not None
    assert settings.owner_name == "Lucas Vasconcelos"
    assert "Engenharia de Software Estratégica" in settings.business_headline
    assert "Arquitetura Distribuída" in settings.technical_headline
    assert "Juiz de Arquitetura" in settings.judge_config["system_prompt"]
    assert settings.judge_config["min_score_approval"] == 7.0

    # 2. Approved Projects (4 approved: 1 Manual Enterprise + 3 Open Source)
    stmt_app = select(Project).where(Project.status == "APPROVED")
    res_app = await seeded_session.execute(stmt_app)
    approved_projects = res_app.scalars().all()
    assert len(approved_projects) == 4

    manual_cases = [p for p in approved_projects if p.source == "MANUAL"]
    assert len(manual_cases) == 1
    manual_case = manual_cases[0]
    assert manual_case.slug == "legacy-bank-core-migration"
    assert manual_case.is_locked is True
    assert "flowchart TD" in manual_case.ai_mermaid_diagram

    # 3. Rejected Projects for CRUD Cemetery (3 rejected)
    stmt_rej = select(Project).where(Project.status == "REJECTED")
    res_rej = await seeded_session.execute(stmt_rej)
    rejected_projects = res_rej.scalars().all()
    assert len(rejected_projects) == 3

    for p in rejected_projects:
        assert p.ai_score < 7.0
        assert p.ai_rejection_roast is not None
        assert len(p.ai_rejection_roast) > 20
        assert p.ai_technical_justification is not None

    # 4. References (2 Published, 1 Pending)
    stmt_ref_pub = select(Reference).where(Reference.status == "PUBLISHED")
    res_pub = await seeded_session.execute(stmt_ref_pub)
    assert len(res_pub.scalars().all()) == 2

    stmt_ref_pen = select(Reference).where(Reference.status == "PENDING")
    res_pen = await seeded_session.execute(stmt_ref_pen)
    assert len(res_pen.scalars().all()) == 1


def test_core_resolver_human_overrides_precedence():
    """
    Proves that resolve_project applies human_overrides over base/AI values
    without mutating the raw database model or ai_* columns.
    """
    proj = Project(
        id=uuid.uuid4(),
        slug="test-resolver-project",
        source="GITHUB_AI",
        stars=100,
        forks=20,
        primary_language="Python",
        status="APPROVED",
        is_locked=False,
        is_featured=False,
        display_order=5,
        title="Base AI Title",
        ai_score=8.5,
        ai_status="APPROVED",
        ai_technical_justification="Base AI Justification",
        ai_rejection_roast=None,
        ai_detected_stack=["Python", "FastAPI"],
        ai_business_copy={"pitch": "Base AI Pitch"},
        ai_technical_copy={"architecture_summary": "Base AI Arch"},
        ai_mermaid_diagram="flowchart LR\n  A --> B",
        human_overrides={
            "title": "Human Curated Title",
            "status": "APPROVED",
            "business_copy": {"pitch": "Human Crafted Pitch"},
            "technical_copy": {"architecture_summary": "Human Crafted Arch"},
            "detected_stack": ["Python", "FastAPI", "Docker", "Kafka"],
            "mermaid_diagram": "flowchart TD\n  Client --> Gateway",
            "is_featured": True,
            "display_order": 1,
        },
    )

    resolved = resolve_project(proj)

    # Overrides took precedence in the resolved view
    assert resolved.title == "Human Curated Title"
    assert resolved.business_copy == {"pitch": "Human Crafted Pitch"}
    assert resolved.technical_copy == {"architecture_summary": "Human Crafted Arch"}
    assert resolved.detected_stack == ["Python", "FastAPI", "Docker", "Kafka"]
    assert resolved.mermaid_diagram == "flowchart TD\n  Client --> Gateway"
    assert resolved.is_featured is True
    assert resolved.display_order == 1
    assert resolved.has_overrides is True

    # Raw database model ai_* fields remain UNTOUCHED
    assert proj.title == "Base AI Title"
    assert proj.ai_business_copy == {"pitch": "Base AI Pitch"}
    assert proj.ai_technical_copy == {"architecture_summary": "Base AI Arch"}
    assert proj.ai_detected_stack == ["Python", "FastAPI"]
    assert proj.ai_mermaid_diagram == "flowchart LR\n  A --> B"
    assert proj.is_featured is False
    assert proj.display_order == 5


def test_core_resolver_empty_overrides_fallback():
    """Proves that when human_overrides is empty, resolver cleanly falls back to base/AI fields."""
    proj = Project(
        id=uuid.uuid4(),
        slug="no-overrides",
        source="GITHUB_AI",
        stars=10,
        forks=2,
        primary_language="Python",
        status="APPROVED",
        is_locked=False,
        is_featured=False,
        display_order=3,
        title="Original Title",
        ai_score=7.5,
        ai_status="APPROVED",
        ai_technical_justification="Solid implementation",
        ai_detected_stack=["Python"],
        ai_business_copy={"pitch": "Pitch"},
        ai_technical_copy={"architecture_summary": "Arch"},
        ai_mermaid_diagram="graph TD; A-->B",
        human_overrides={},
    )

    resolved = resolve_project(proj)
    assert resolved.title == "Original Title"
    assert resolved.status == "APPROVED"
    assert resolved.business_copy == {"pitch": "Pitch"}
    assert resolved.technical_copy == {"architecture_summary": "Arch"}
    assert resolved.detected_stack == ["Python"]
    assert resolved.mermaid_diagram == "graph TD; A-->B"
    assert resolved.is_featured is False
    assert resolved.display_order == 3
    assert resolved.has_overrides is False


def test_core_resolver_lock_invariant_when_locked():
    """
    Proves that when is_locked is True:
    - ONLY telemetry (stars, forks, last_commit_sha) is updated.
    - Status, texts, AI fields, and human_overrides are untouched.
    """
    proj = Project(
        id=uuid.uuid4(),
        slug="enterprise-locked",
        source="MANUAL",
        stars=10,
        forks=2,
        last_commit_sha="oldsha123",
        status="APPROVED",
        is_locked=True,
        title="Enterprise Locked System",
        ai_score=9.5,
        ai_status="APPROVED",
        ai_technical_justification="Do not alter",
        ai_rejection_roast=None,
        ai_detected_stack=["Java"],
        human_overrides={"title": "Custom Enterprise Name"},
    )

    repo_meta = {
        "stars": 45,
        "forks": 12,
        "last_commit_sha": "newsha456",
    }
    eval_result = {
        "score": 3.0,
        "status": "REJECTED",
        "technical_justification": "AI wants to reject",
        "rejection_roast": "Roast attempt",
        "detected_stack": ["Unknown"],
    }

    apply_ai_evaluation_to_project(proj, eval_result, repo_meta)

    # Telemetry was updated
    assert proj.stars == 45
    assert proj.forks == 12
    assert proj.last_commit_sha == "newsha456"

    # AI evaluation was BLOCKED because is_locked is True
    assert proj.status == "APPROVED"
    assert proj.ai_score == 9.5
    assert proj.ai_status == "APPROVED"
    assert proj.ai_technical_justification == "Do not alter"
    assert proj.ai_rejection_roast is None
    assert proj.ai_detected_stack == ["Java"]
    assert proj.human_overrides == {"title": "Custom Enterprise Name"}


def test_core_resolver_lock_invariant_when_unlocked():
    """
    Proves that when is_locked is False:
    - AI fields are updated from eval_result.
    - Telemetry is updated from repo_meta.
    - human_overrides are 100% preserved.
    """
    proj = Project(
        id=uuid.uuid4(),
        slug="open-source-unlocked",
        source="GITHUB_AI",
        stars=5,
        forks=0,
        last_commit_sha="old111",
        status="PENDING",
        is_locked=False,
        title="Initial Open Source",
        ai_score=None,
        ai_status=None,
        human_overrides={"title": "Special Custom Title"},
    )

    repo_meta = {
        "stars": 88,
        "forks": 15,
        "last_commit_sha": "new222",
        "primary_language": "Rust",
    }
    eval_result = {
        "score": 8.7,
        "status": "APPROVED",
        "technical_justification": "Robust zero-cost abstractions",
        "detected_stack": ["Rust", "Tokio"],
        "business_copy": {"pitch": "Ultra fast backend"},
        "technical_copy": {"architecture_summary": "Actor model"},
        "mermaid_diagram": "flowchart TD\n  A --> B",
    }

    apply_ai_evaluation_to_project(proj, eval_result, repo_meta)

    # Telemetry updated
    assert proj.stars == 88
    assert proj.forks == 15
    assert proj.last_commit_sha == "new222"
    assert proj.primary_language == "Rust"

    # AI fields updated
    assert proj.ai_score == 8.7
    assert proj.ai_status == "APPROVED"
    assert proj.status == "APPROVED"
    assert proj.ai_technical_justification == "Robust zero-cost abstractions"
    assert proj.ai_detected_stack == ["Rust", "Tokio"]
    assert proj.ai_business_copy == {"pitch": "Ultra fast backend"}
    assert proj.ai_mermaid_diagram == "flowchart TD\n  A --> B"

    # Invariant: human_overrides preserved 100%
    assert proj.human_overrides == {"title": "Special Custom Title"}


@pytest.mark.asyncio
async def test_reference_on_delete_set_null(db_session: AsyncSession):
    """Proves foreign key ON DELETE SET NULL behavior between Project and Reference."""
    # Create project
    proj = Project(
        id=uuid.uuid4(),
        slug="fk-test-project",
        source="MANUAL",
        title="FK Test Project",
        status="APPROVED",
        human_overrides={},
    )
    db_session.add(proj)
    await db_session.flush()

    # Create reference linked to project
    ref = Reference(
        id=uuid.uuid4(),
        oauth_provider="github",
        oauth_user_id="gh_fk_user",
        author_name="Alice Tester",
        relationship_type="Peer",
        content="This reference validates FK behavior when project is deleted.",
        project_id=proj.id,
        status="PUBLISHED",
    )
    db_session.add(ref)
    await db_session.commit()

    # Delete project
    await db_session.delete(proj)
    await db_session.commit()

    # Fetch reference and verify project_id is None
    ref_refreshed = await db_session.get(Reference, ref.id)
    assert ref_refreshed is not None
    assert ref_refreshed.project_id is None


@pytest.mark.asyncio
async def test_health_endpoint(client: AsyncClient):
    """Proves that GET /health returns 200 with ok status and database connectivity."""
    response = await client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "ok"
    assert data["database"] == "connected"
    assert "timestamp" in data


@pytest.mark.asyncio
async def test_public_site_settings_endpoint(client: AsyncClient):
    """Proves that GET /api/public/site-settings returns 200 with PT-BR personas."""
    response = await client.get("/api/public/site-settings")
    assert response.status_code == 200
    data = response.json()
    assert data["owner_name"] == "Lucas Vasconcelos"
    assert "Engenharia de Software Estratégica" in data["business_headline"]
    assert "Arquitetura Distribuída" in data["technical_headline"]
    # Internal secret keys must not be leaked in public endpoint
    assert "judge_config" not in data


@pytest.mark.asyncio
async def test_public_projects_endpoint(client: AsyncClient):
    """Proves that GET /api/public/projects returns resolved approved projects."""
    response = await client.get("/api/public/projects")
    assert response.status_code == 200
    projects = response.json()
    assert len(projects) == 4
    for p in projects:
        assert p["status"] == "APPROVED"
        assert p["title"] is not None
        assert isinstance(p["detected_stack"], list)
        assert len(p["detected_stack"]) > 0


@pytest.mark.asyncio
async def test_public_projects_cemetery_endpoint(client: AsyncClient):
    """Proves that GET /api/public/projects/cemetery returns 3 rejected projects with roasts."""
    response = await client.get("/api/public/projects/cemetery")
    assert response.status_code == 200
    cemetery = response.json()
    assert len(cemetery) == 3
    for p in cemetery:
        assert p["status"] == "REJECTED"
        assert p["rejection_roast"] is not None
        assert p["technical_justification"] is not None


@pytest.mark.asyncio
async def test_public_project_by_slug_endpoint(client: AsyncClient):
    """Proves that GET /api/public/projects/{slug} returns 200 for existing and 404 for missing."""
    # Existing slug
    resp = await client.get("/api/public/projects/aurora-event-engine")
    assert resp.status_code == 200
    data = resp.json()
    assert data["slug"] == "aurora-event-engine"
    assert "flowchart TD" in data["mermaid_diagram"]

    # Missing slug
    resp_404 = await client.get("/api/public/projects/inexistent-slug-xyz")
    assert resp_404.status_code == 404
