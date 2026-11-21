"""Independent, risk-based QA proofs for the Product Owner acceptance/rejection criteria.

Oracles are derived from the requirement contract (R2, R4, R8, R9, R10), not from the
current implementation's output. Each test names the invariant it protects.
"""
import uuid

import pytest
from httpx import AsyncClient
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.core.security import create_access_token
from app.main import app as fastapi_app
from app.models.project import Project
from app.models.reference import Reference
from app.models.sync_run import SyncRun
from app.services.curator import run_curation_sync
from app.services.github_client import GitHubClient
from app.services.judge.mock import MockJudgeProvider


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------
def auth_headers(user_id: str, provider: str = "github", role: str = "admin") -> dict:
    """Signs a real JWT. `role` is deliberately attacker-controlled in some tests."""
    token = create_access_token(
        {
            "sub": user_id,
            "id": user_id,
            "role": role,
            "username": "qa-user",
            "oauth_provider": provider,
            "oauth_user_id": user_id,
            "author_name": "QA Real Identity",
        }
    )
    return {"Authorization": f"Bearer {token}"}


def admin_headers() -> dict:
    return auth_headers(str(settings.ADMIN_GITHUB_ID))


class CountingJudge(MockJudgeProvider):
    """Boundary spy: counts real LLM/provider invocations (token-economy oracle)."""

    def __init__(self):
        self.calls = 0
        self.evaluated = []

    async def evaluate_repository(self, repo_context, judge_config):
        self.calls += 1
        self.evaluated.append(repo_context.get("name"))
        return await super().evaluate_repository(repo_context, judge_config)


def repo_payload(
    name: str,
    sha: str,
    repo_id: int = 424242,
    stars: int = 10,
    description: str = "Distributed event-driven engine with kafka and outbox pipeline.",
) -> dict:
    return {
        "id": repo_id,
        "name": name,
        "full_name": f"qa-owner/{name}",
        "html_url": f"https://github.com/qa-owner/{name}",
        "description": description,
        "fork": False,
        "archived": False,
        "stargazers_count": stars,
        "forks_count": 3,
        "language": "Python",
        "last_commit_sha": sha,
        "default_branch": "main",
    }


class StaticRepoClient(GitHubClient):
    """Offline, deterministic repository list. No file content (no network)."""

    def __init__(self, repos):
        super().__init__(token=None)
        self._repos = repos

    async def list_user_repositories(self, username: str):
        return list(self._repos)

    async def get_repository_file_content(self, owner, repo, file_path, ref="main"):
        return None


def make_project(**kwargs) -> Project:
    defaults = dict(
        id=uuid.uuid4(),
        source="GITHUB_AI",
        status="APPROVED",
        is_locked=False,
        is_featured=False,
        display_order=0,
        stars=1,
        forks=0,
        ai_detected_stack=["Python"],
        human_overrides={},
    )
    defaults.update(kwargs)
    return Project(**defaults)


async def run_sync(session, repos, *, dry_run=False, force=False, judge=None):
    judge = judge or CountingJudge()
    run = await run_curation_sync(
        session=session,
        trigger_type="CLI_SYNC",
        dry_run=dry_run,
        force=force,
        judge_provider=judge,
        github_client=StaticRepoClient(repos),
    )
    return run, judge


# ---------------------------------------------------------------------------
# R4 — Non-destructive merge: human overrides vs. AI re-evaluation on SHA change
# ---------------------------------------------------------------------------
@pytest.mark.asyncio
async def test_qa_r4_unlocked_reevaluation_preserves_overrides_and_effective_view(
    seeded_session: AsyncSession, client: AsyncClient
):
    """Because a new commit re-triggers AI evaluation on an unlocked project, this proves the
    raw ai_* columns are refreshed while human_overrides and the effective resolved fields survive.
    """
    slug = "qa-merge-probe"
    human_overrides = {
        "title": "Human Curated Title (Do Not Clobber)",
        "status": "HIDDEN",
        "business_copy": {"pitch": "Human pitch", "target_audience": "Human audience"},
        "is_featured": True,
    }
    project = make_project(
        slug=slug,
        github_repo_id=515151,
        title="Original AI Title",
        status="APPROVED",
        last_commit_sha="old_sha_111",
        ai_score=6.5,
        ai_status="REJECTED",
        ai_business_copy={"pitch": "Old AI pitch"},
        human_overrides=dict(human_overrides),
    )
    seeded_session.add(project)
    await seeded_session.commit()
    project_id = project.id

    run, judge = await run_sync(
        seeded_session, [repo_payload(slug, "new_sha_222", repo_id=515151, stars=777)]
    )

    assert run.status == "SUCCESS"
    assert judge.calls == 1, "Changed SHA must trigger exactly one re-evaluation"

    await seeded_session.refresh(project)
    # Raw AI output WAS refreshed by the re-evaluation.
    assert project.last_commit_sha == "new_sha_222"
    assert project.stars == 777
    assert project.ai_score != 6.5
    assert project.ai_status == "APPROVED"
    assert project.ai_business_copy != {"pitch": "Old AI pitch"}
    # Human override column is byte-for-byte intact.
    assert project.human_overrides == human_overrides

    # Effective (resolved) view still honors the human edits, via admin projection.
    resp = await client.get(f"/api/admin/projects/{project_id}", headers=admin_headers())
    assert resp.status_code == 200
    data = resp.json()
    assert data["title"] == "Human Curated Title (Do Not Clobber)"
    assert data["status"] == "HIDDEN"
    assert data["is_featured"] is True
    assert data["business_copy"]["pitch"] == "Human pitch"
    assert data["human_overrides"] == human_overrides

    # Rejection criterion: the hidden-by-human project must not reappear publicly after sync.
    public_slugs = [p["slug"] for p in (await client.get("/api/public/projects")).json()]
    assert slug not in public_slugs
    assert (await client.get(f"/api/public/projects/{slug}")).status_code == 404


# ---------------------------------------------------------------------------
# R4 — Lock protection across repeated sync runs, SHA changes and force=True
# ---------------------------------------------------------------------------
@pytest.mark.asyncio
@pytest.mark.parametrize("force", [False, True])
async def test_qa_r4_locked_project_survives_repeated_syncs(
    seeded_session: AsyncSession, force: bool
):
    """Because force=True and changed SHAs are explicit bypass switches for re-evaluation,
    this proves neither of them can ever bypass the is_locked content freeze.
    """
    slug = "qa-locked-probe"
    overrides = {"title": "Locked Human Title", "status": "APPROVED"}
    project = make_project(
        slug=slug,
        github_repo_id=616161,
        title="Locked Base Title",
        last_commit_sha="locked_old_sha",
        ai_score=9.0,
        ai_status="APPROVED",
        ai_technical_justification="Original locked justification",
        ai_business_copy={"pitch": "Locked AI pitch"},
        ai_detected_stack=["Java"],
        is_locked=True,
        human_overrides=dict(overrides),
    )
    seeded_session.add(project)
    await seeded_session.commit()

    judge = CountingJudge()
    for iteration, sha in enumerate(["locked_new_sha_a", "locked_new_sha_b"], start=1):
        run, _ = await run_sync(
            seeded_session,
            [repo_payload(slug, sha, repo_id=616161, stars=100 + iteration)],
            force=force,
            judge=judge,
        )
        assert run.status == "SUCCESS"
        assert run.repos_analyzed_llm == 0
        await seeded_session.refresh(project)
        assert project.last_commit_sha == sha  # telemetry may move
        assert project.stars == 100 + iteration
        # Content invariants hold after EVERY run.
        assert project.ai_score == 9.0
        assert project.ai_status == "APPROVED"
        assert project.status == "APPROVED"
        assert project.ai_technical_justification == "Original locked justification"
        assert project.ai_business_copy == {"pitch": "Locked AI pitch"}
        assert project.ai_detected_stack == ["Java"]
        assert project.title == "Locked Base Title"
        assert project.human_overrides == overrides

    assert judge.calls == 0, "Locked projects must consume zero LLM tokens across all runs"


# ---------------------------------------------------------------------------
# R2 — Unchanged SHA skip (0 LLM calls) and dry-run zero DB writes
# ---------------------------------------------------------------------------
@pytest.mark.asyncio
async def test_qa_r2_second_sync_with_unchanged_sha_makes_zero_llm_calls(
    db_session: AsyncSession,
):
    """Because every unnecessary LLM call costs tokens, this proves a second sync over an
    unchanged repository set performs no provider invocation and records the skip.
    """
    repos = [
        repo_payload("qa-sha-engine", "stable_sha_abc", repo_id=717171),
        repo_payload("qa-sha-stream", "stable_sha_def", repo_id=717172),
    ]
    first_run, judge = await run_sync(db_session, repos)
    assert first_run.status == "SUCCESS"
    assert judge.calls == 2
    assert first_run.repos_analyzed_llm == 2

    second_run, _ = await run_sync(db_session, repos, judge=judge)
    assert second_run.status == "SUCCESS"
    assert judge.calls == 2, "Unchanged SHAs must not trigger any new LLM call"
    assert second_run.repos_analyzed_llm == 0
    assert second_run.repos_skipped == 2
    assert any("Unchanged commit SHA" in log for log in second_run.details["logs"])

    # force=True is the documented escape hatch and must re-evaluate.
    third_run, _ = await run_sync(db_session, repos, force=True, judge=judge)
    assert third_run.repos_analyzed_llm == 2
    assert judge.calls == 4


@pytest.mark.asyncio
async def test_qa_r2_dry_run_persists_nothing(db_session: AsyncSession, test_engine):
    """Because --dry-run is the safe preview switch, this proves no project and no sync_run row
    is committed, even though the pipeline really evaluates repositories.
    """
    async def counts():
        async with test_engine.connect() as conn:
            projects = (await conn.execute(select(func.count()).select_from(Project))).scalar()
            runs = (await conn.execute(select(func.count()).select_from(SyncRun))).scalar()
        return projects, runs

    before = await counts()
    run, judge = await run_sync(
        db_session, [repo_payload("qa-dry-run-engine", "dry_sha_1", repo_id=818181)], dry_run=True
    )
    assert run.status == "SUCCESS"
    assert run.trigger_type == "CLI_DRY_RUN"
    assert judge.calls == 1, "Dry-run must still evaluate to be a useful preview"
    assert await counts() == before, "Dry-run committed rows to the database"


# ---------------------------------------------------------------------------
# R10 — Admin authorization matrix across EVERY /api/admin/* route
# ---------------------------------------------------------------------------
def _admin_routes():
    # FastAPI >= 0.165 exposes lazily-included routers; flatten them to concrete APIRoutes.
    candidates = []
    for route in fastapi_app.routes:
        original = getattr(route, "original_router", None)
        candidates.extend(getattr(original, "routes", []) if original is not None else [route])

    routes = []
    for route in candidates:
        path = getattr(route, "path", "") or ""
        if not path.startswith("/api/admin/"):
            continue
        path = path.replace("{project_id}", str(uuid.uuid4())).replace(
            "{reference_id}", str(uuid.uuid4())
        )
        for method in sorted(getattr(route, "methods", set()) - {"HEAD", "OPTIONS"}):
            routes.append((method, path))
    assert routes, "No admin routes discovered — the test would be vacuous"
    return routes


@pytest.mark.asyncio
@pytest.mark.parametrize("method,path", _admin_routes())
async def test_qa_r10_admin_routes_reject_anonymous(client: AsyncClient, method, path):
    """Anonymous callers must receive 401 on every admin route (not 404/200/500)."""
    response = await client.request(method, path)
    assert response.status_code == 401, f"{method} {path} -> {response.status_code}"


@pytest.mark.asyncio
@pytest.mark.parametrize("method,path", _admin_routes())
async def test_qa_r10_admin_routes_reject_non_owner_even_with_forged_admin_claim(
    client: AsyncClient, method, path
):
    """Because authorization is keyed on the numeric GitHub id (not the role claim), this proves a
    token that claims role=admin but belongs to another GitHub id still gets 403 everywhere.
    """
    headers = auth_headers(str(settings.ADMIN_GITHUB_ID + 1), role="admin")
    response = await client.request(method, path, headers=headers)
    assert response.status_code == 403, f"{method} {path} -> {response.status_code}"


@pytest.mark.asyncio
async def test_qa_r10_admin_denied_for_non_github_provider_and_garbage_token(client: AsyncClient):
    """A non-GitHub identity cannot satisfy the numeric GitHub-id check, and an invalid JWT is anonymous."""
    spoofed = auth_headers(str(settings.ADMIN_GITHUB_ID), provider="linkedin")
    resp = await client.get("/api/admin/site-settings", headers=spoofed)
    assert resp.status_code == 403

    resp_bad = await client.get(
        "/api/admin/site-settings", headers={"Authorization": "Bearer not-a-real-jwt"}
    )
    assert resp_bad.status_code == 401


@pytest.mark.asyncio
async def test_qa_r10_internal_endpoints_require_worker_secret(client: AsyncClient):
    """Both internal endpoints must return 403 without a valid X-Worker-Secret, and work with it."""
    for path in ("/api/internal/sync?dry_run=true", "/api/internal/revalidate"):
        assert (await client.post(path)).status_code == 403
        assert (
            await client.post(path, headers={"X-Worker-Secret": "wrong-secret"})
        ).status_code == 403

    ok = await client.post(
        "/api/internal/revalidate", headers={"X-Worker-Secret": settings.WORKER_SECRET}
    )
    assert ok.status_code == 200
    assert ok.json()["status"] == "revalidated"


# ---------------------------------------------------------------------------
# R9 — Reference moderation lifecycle (pending -> published/rejected)
# ---------------------------------------------------------------------------
@pytest.mark.asyncio
async def test_qa_r9_reference_moderation_lifecycle_and_privacy(
    client: AsyncClient, seeded_session: AsyncSession
):
    """Because unmoderated testimonials would be public defamation/XSS surface, this proves the full
    PENDING -> invisible -> 409 on duplicate -> admin publish -> visible -> rejected -> invisible flow.
    """
    guest = auth_headers("777001", role="guest")
    payload = {
        "relationship_type": "Tech Lead",
        "content": "QA lifecycle reference with enough characters to be valid.",
        "author_name": "Spoofed Name Must Be Ignored",
    }

    created = await client.post("/api/public/references", json=payload, headers=guest)
    assert created.status_code == 201
    body = created.json()
    reference_id = body["id"]
    assert body["author_name"] == "QA Real Identity", "Identity must come from the token"
    assert "status" not in body and "oauth_user_id" not in body

    stored = await seeded_session.get(Reference, uuid.UUID(reference_id))
    assert stored.status == "PENDING"

    public_ids = [r["id"] for r in (await client.get("/api/public/references")).json()]
    assert reference_id not in public_ids, "PENDING reference leaked publicly"

    duplicate = await client.post("/api/public/references", json=payload, headers=guest)
    assert duplicate.status_code == 409

    # A different account is still allowed to submit (uniqueness is per account, not global).
    other = await client.post(
        "/api/public/references", json=payload, headers=auth_headers("777002", role="guest")
    )
    assert other.status_code == 201

    # Guest cannot self-moderate.
    assert (
        await client.patch(
            f"/api/admin/references/{reference_id}", json={"status": "PUBLISHED"}, headers=guest
        )
    ).status_code == 403

    published = await client.patch(
        f"/api/admin/references/{reference_id}",
        json={"status": "PUBLISHED"},
        headers=admin_headers(),
    )
    assert published.status_code == 200
    assert published.json()["status"] == "PUBLISHED"
    public_ids = [r["id"] for r in (await client.get("/api/public/references")).json()]
    assert reference_id in public_ids, "Published reference did not become visible"

    rejected = await client.patch(
        f"/api/admin/references/{reference_id}",
        json={"status": "REJECTED"},
        headers=admin_headers(),
    )
    assert rejected.status_code == 200
    public_ids = [r["id"] for r in (await client.get("/api/public/references")).json()]
    assert reference_id not in public_ids, "Rejected reference is still publicly visible"

    # Invalid moderation status is rejected rather than silently persisted.
    invalid = await client.patch(
        f"/api/admin/references/{reference_id}",
        json={"status": "PUBLISHED_NOW"},
        headers=admin_headers(),
    )
    assert invalid.status_code == 400


@pytest.mark.asyncio
async def test_qa_r9_reference_xss_payload_is_neutralized(client: AsyncClient):
    """Stored testimonial content must not retain executable markup after submission."""
    hostile = auth_headers("777003", role="guest")
    response = await client.post(
        "/api/public/references",
        json={
            "relationship_type": "<img src=x onerror=alert(1)>Peer",
            "content": "<script>alert('xss')</script>Great engineer javascript:alert(1) to work with.",
        },
        headers=hostile,
    )
    assert response.status_code == 201
    data = response.json()
    assert "<script>" not in data["content"]
    assert "javascript:" not in data["content"]
    assert "<img" not in data["relationship_type"]


# ---------------------------------------------------------------------------
# R1/R8 — No HIDDEN / DRAFT / PENDING leakage on any public project surface
# ---------------------------------------------------------------------------
@pytest.mark.asyncio
async def test_qa_public_surfaces_never_leak_non_approved_projects(
    client: AsyncClient, seeded_session: AsyncSession
):
    """Because HIDDEN/DRAFT/PENDING projects (including ones hidden via human_overrides) are
    private work-in-progress, this proves they are absent from list, detail, cemetery and graph.
    """
    private_slugs = {
        "HIDDEN": "qa-hidden-project",
        "DRAFT": "qa-draft-project",
        "PENDING": "qa-pending-project",
    }
    for status_value, slug in private_slugs.items():
        seeded_session.add(
            make_project(
                slug=slug,
                title=f"Secret {status_value} Title",
                status=status_value,
                ai_detected_stack=[f"SecretTech{status_value}"],
                ai_rejection_roast=f"Secret roast {status_value}",
                ai_technical_justification=f"Secret justification {status_value}",
            )
        )
    # Human override flips an AI-approved project to HIDDEN: the resolved status is what matters.
    overridden_slug = "qa-override-hidden-project"
    seeded_session.add(
        make_project(
            slug=overridden_slug,
            title="Secret Override Title",
            status="APPROVED",
            ai_detected_stack=["SecretTechOverride"],
            human_overrides={"status": "HIDDEN"},
        )
    )
    await seeded_session.commit()
    all_private = set(private_slugs.values()) | {overridden_slug}

    listed = (await client.get("/api/public/projects")).json()
    assert all(p["status"] == "APPROVED" for p in listed)
    assert not all_private & {p["slug"] for p in listed}

    for slug in all_private:
        detail = await client.get(f"/api/public/projects/{slug}")
        assert detail.status_code == 404, f"{slug} leaked via detail endpoint"

    for cemetery_path in ("/api/public/cemetery", "/api/public/projects/cemetery"):
        cemetery = (await client.get(cemetery_path)).json()
        assert all(c["status"] == "REJECTED" for c in cemetery)
        assert not all_private & {c["slug"] for c in cemetery}

    graph = (await client.get("/api/public/graph")).json()
    node_ids = {n["id"] for n in graph["nodes"]}
    node_names = {n["name"] for n in graph["nodes"]}
    assert not {f"proj-{slug}" for slug in all_private} & node_ids
    assert not {"tech-secrettechhidden", "tech-secrettechdraft", "tech-secrettechpending",
                "tech-secrettechoverride"} & node_ids
    assert not {f"Secret {s} Title" for s in private_slugs} & node_names
    assert not ({l["source"] for l in graph["links"]} | {l["target"] for l in graph["links"]}) & {
        f"proj-{slug}" for slug in all_private
    }
