import uuid
from typing import Any, Dict, List, Optional
import httpx
import pytest
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.models.project import Project
from app.models.site_settings import SiteSettings
from app.models.sync_run import SyncRun
from app.schemas.judge import JudgeEvaluationSchema
from app.services.curator import run_curation_sync, trigger_frontend_revalidation
from app.services.github_client import GitHubClient
from app.services.judge.mock import MockJudgeProvider


@pytest.mark.asyncio
async def test_trigger_frontend_revalidation_offline_safety(monkeypatch):
    """Proves that frontend revalidation fails safely without crashing if frontend is offline."""
    monkeypatch.setattr(settings, "FRONTEND_URL", "http://127.0.0.1:59999")
    monkeypatch.setattr(settings, "FRONTEND_INTERNAL_URL", None)
    success = await trigger_frontend_revalidation(["some-slug"])
    assert success is False


@pytest.mark.asyncio
async def test_curation_pipeline_pre_filtering_and_metrics(seeded_session: AsyncSession):
    """
    Proves that run_curation_sync properly executes pre-filtering:
    - Skips forked and archived repositories.
    - Preserves locked projects without triggering LLM.
    - Records SyncRun metrics and logs.
    """
    judge = MockJudgeProvider()
    client = GitHubClient()

    sync_run = await run_curation_sync(
        session=seeded_session,
        trigger_type="SCHEDULED",
        dry_run=False,
        force=False,
        judge_provider=judge,
        github_client=client,
    )

    assert sync_run.status == "SUCCESS"
    assert sync_run.repos_scanned >= 4
    assert sync_run.repos_skipped >= 2
    assert sync_run.completed_at is not None

    db_run = await seeded_session.get(SyncRun, sync_run.id)
    assert db_run is not None
    assert db_run.status == "SUCCESS"


@pytest.mark.asyncio
async def test_curation_pipeline_dry_run_mode(seeded_session: AsyncSession):
    """
    Proves that dry-run mode evaluates repositories without committing project modifications.
    """
    test_slug = "dry-run-probe-project"
    initial_stars = 7
    probe = Project(
        id=uuid.uuid4(),
        slug=test_slug,
        source="GITHUB_AI",
        stars=initial_stars,
        status="APPROVED",
        is_locked=False,
        title="Probe Project",
        human_overrides={},
    )
    seeded_session.add(probe)
    await seeded_session.commit()

    judge = MockJudgeProvider()

    class MockClient(GitHubClient):
        async def list_user_repositories(self, username: str):
            return [
                {
                    "id": 88881,
                    "name": test_slug,
                    "full_name": f"{username}/{test_slug}",
                    "html_url": f"https://github.com/{username}/{test_slug}",
                    "description": "Probe with new telemetry",
                    "fork": False,
                    "archived": False,
                    "stargazers_count": 999,
                    "forks_count": 50,
                    "language": "Python",
                    "last_commit_sha": "new_sha_999",
                    "default_branch": "main",
                }
            ]

    probe_id = probe.id

    sync_run = await run_curation_sync(
        session=seeded_session,
        trigger_type="CLI_SYNC",
        dry_run=True,
        force=True,
        judge_provider=judge,
        github_client=MockClient(),
    )

    assert sync_run.status == "SUCCESS"
    assert sync_run.trigger_type == "CLI_DRY_RUN"

    refreshed_probe = await seeded_session.get(Project, probe_id)
    assert refreshed_probe.stars == initial_stars

    persisted_run = await seeded_session.get(SyncRun, sync_run.id)
    assert persisted_run is None


@pytest.mark.asyncio
async def test_curation_pipeline_locked_project_invariant(seeded_session: AsyncSession):
    """
    Proves that when a project has is_locked=True:
    - LLM evaluation is completely skipped.
    - Only telemetry is updated.
    - Status, AI fields, and human_overrides are untouched.
    """
    locked_slug = "fixture-locked-project"
    proj = Project(slug=locked_slug, github_repo_id=10101, title="Locked project", status="APPROVED", is_locked=True, ai_score=8.5)
    seeded_session.add(proj)
    original_score = proj.ai_score
    original_status = proj.status
    await seeded_session.commit()

    class TelemetryChangeClient(GitHubClient):
        async def list_user_repositories(self, username: str):
            return [
                {
                    "id": 10101,
                    "name": locked_slug,
                    "full_name": f"{username}/{locked_slug}",
                    "html_url": f"https://github.com/{username}/{locked_slug}",
                    "description": "Changed description",
                    "fork": False,
                    "archived": False,
                    "stargazers_count": 555,
                    "forks_count": 77,
                    "language": "Python",
                    "last_commit_sha": "new_locked_commit_sha",
                    "default_branch": "main",
                }
            ]

    sync_run = await run_curation_sync(
        session=seeded_session,
        trigger_type="MANUAL_ADMIN",
        dry_run=False,
        force=True,
        judge_provider=MockJudgeProvider(),
        github_client=TelemetryChangeClient(),
    )

    assert sync_run.status == "SUCCESS"
    assert sync_run.repos_skipped >= 1

    refreshed = await seeded_session.get(Project, proj.id)
    assert refreshed.stars == 555
    assert refreshed.forks == 77
    assert refreshed.last_commit_sha == "new_locked_commit_sha"
    assert refreshed.ai_score == original_score
    assert refreshed.status == original_status


@pytest.mark.asyncio
async def test_ar_003_curator_resolves_missing_commit_sha_and_skips_subsequent(seeded_session: AsyncSession):
    """
    AR-003 Regression Test:
    Proves that when repo list item lacks last_commit_sha, Curator dynamically resolves it
    via resolve_latest_commit_sha and skips LLM analysis on subsequent run with identical SHA.
    """
    target_slug = "dynamic-sha-repo"

    class DynamicShaClient(GitHubClient):
        def __init__(self):
            super().__init__()
            self.sha_resolved_count = 0

        async def list_user_repositories(self, username: str):
            # Notice last_commit_sha is deliberately None, mimicking GitHub API's /users/{u}/repos
            return [
                {
                    "id": 771122,
                    "name": target_slug,
                    "full_name": f"{username}/{target_slug}",
                    "html_url": f"https://github.com/{username}/{target_slug}",
                    "description": "High performance event mesh with zero copies",
                    "fork": False,
                    "archived": False,
                    "stargazers_count": 120,
                    "forks_count": 15,
                    "language": "Go",
                    "last_commit_sha": None,
                    "default_branch": "main",
                }
            ]

        async def resolve_latest_commit_sha(self, owner: str, repo_name: str, default_branch: str = "main"):
            self.sha_resolved_count += 1
            return "dynamic_resolved_sha_12345"

    dyn_client = DynamicShaClient()
    judge = MockJudgeProvider()

    # First sync: analyzes repo and saves resolved SHA
    sync1 = await run_curation_sync(
        session=seeded_session,
        trigger_type="CLI_SYNC",
        dry_run=False,
        force=False,
        judge_provider=judge,
        github_client=dyn_client,
    )
    assert sync1.repos_analyzed_llm == 1
    assert dyn_client.sha_resolved_count == 1

    # Second sync: resolve_latest_commit_sha yields identical SHA -> skipped with 0 LLM token spend
    sync2 = await run_curation_sync(
        session=seeded_session,
        trigger_type="CLI_SYNC",
        dry_run=False,
        force=False,
        judge_provider=judge,
        github_client=dyn_client,
    )
    assert sync2.repos_skipped == 1
    assert sync2.repos_analyzed_llm == 0


@pytest.mark.asyncio
async def test_ar_004_github_client_raises_runtime_error_on_api_failure(monkeypatch):
    """
    AR-004 Regression Test:
    Proves that GitHubClient fails closed and raises RuntimeError when GitHub API returns non-200,
    rather than silently returning fake mock repos outside test/dev mode.
    """
    monkeypatch.setattr(settings, "ENVIRONMENT", "production")
    monkeypatch.setattr(settings, "ALLOW_DEV_AUTH", False)

    client = GitHubClient(token="invalid_token_test")

    async def mock_get(self, url, *args, **kwargs):
        return httpx.Response(403, json={"message": "API rate limit exceeded"})

    monkeypatch.setattr(httpx.AsyncClient, "get", mock_get)

    with pytest.raises(RuntimeError) as exc_info:
        await client.list_user_repositories("some_prod_user")

    assert "HTTP 403" in str(exc_info.value)


@pytest.mark.asyncio
async def test_ar_011_custom_high_threshold_rejects_repo():
    """
    AR-011 Regression Test:
    Proves that a custom min_score_approval: 9.0 in judge_config causes a repo with score 8.5
    to be rejected instead of approved.
    """
    judge = MockJudgeProvider()
    repo_context = {
        "name": "pulse-metric-stream",
        "description": "IoT telemetry stream pipeline with ring buffers",
        "primary_language": "Go",
        "stars": 30,
        "readme_excerpt": "Stream pipeline architecture.",
    }

    # Standard 7.0 threshold -> approved
    config_std = {"min_score_approval": 7.0}
    res_std = await judge.evaluate_repository(repo_context, config_std)
    assert res_std.score >= 8.0
    assert res_std.approved is True
    assert res_std.status == "APPROVED"

    # Strict 9.5 threshold -> rejected
    config_strict = {"min_score_approval": 9.5}
    res_strict = await judge.evaluate_repository(repo_context, config_strict)
    assert res_strict.approved is False
    assert res_strict.status == "REJECTED"
    assert "9.5" in res_strict.rejection_roast


@pytest.mark.asyncio
async def test_ar_012_curator_per_repo_fault_isolation_results_in_partial(seeded_session: AsyncSession):
    """
    AR-012 Regression Test:
    Proves that when one repository fails during AI evaluation, sibling repositories
    continue processing and the overall SyncRun finishes with status == 'PARTIAL'.
    """
    class PartialFailureJudge(MockJudgeProvider):
        async def evaluate_repository(self, repo_context: Dict[str, Any], judge_config: Dict[str, Any]):
            if "faulty" in repo_context.get("name", ""):
                raise RuntimeError("LLM rate limit / malformed json simulation")
            return await super().evaluate_repository(repo_context, judge_config)

    class MultiRepoClient(GitHubClient):
        async def list_user_repositories(self, username: str):
            return [
                {
                    "id": 91001,
                    "name": "healthy-event-mesh",
                    "full_name": f"{username}/healthy-event-mesh",
                    "html_url": f"https://github.com/{username}/healthy-event-mesh",
                    "description": "Event mesh architecture",
                    "fork": False,
                    "archived": False,
                    "stargazers_count": 200,
                    "forks_count": 30,
                    "language": "Python",
                    "last_commit_sha": "sha_healthy_1",
                    "default_branch": "main",
                },
                {
                    "id": 91002,
                    "name": "faulty-broken-repo",
                    "full_name": f"{username}/faulty-broken-repo",
                    "html_url": f"https://github.com/{username}/faulty-broken-repo",
                    "description": "Repo that triggers LLM exception",
                    "fork": False,
                    "archived": False,
                    "stargazers_count": 10,
                    "forks_count": 1,
                    "language": "Python",
                    "last_commit_sha": "sha_faulty_1",
                    "default_branch": "main",
                },
            ]

    sync_run = await run_curation_sync(
        session=seeded_session,
        trigger_type="MANUAL_ADMIN",
        dry_run=False,
        force=True,
        judge_provider=PartialFailureJudge(),
        github_client=MultiRepoClient(),
    )

    # Status must be PARTIAL because 1 succeeded and 1 failed
    assert sync_run.status == "PARTIAL"
    assert sync_run.repos_analyzed_llm == 2
    assert sync_run.repos_approved == 1
    assert "faulty-broken-repo" in sync_run.error_summary


@pytest.mark.asyncio
async def test_ar_016_locked_project_sha_resolution_and_preservation(seeded_session: AsyncSession):
    """
    AR-016 Regression Test:
    Proves that a locked project (is_locked=True) with a real-shaped repo payload
    (where last_commit_sha is omitted from list_user_repositories):
    1. Triggers resolve_latest_commit_sha to resolve new commit telemetry.
    2. Updates project.last_commit_sha to the newly resolved SHA.
    3. Never calls the LLM (repos_analyzed_llm == 0).
    4. Freezes all text, status, and AI fields.
    """
    locked_slug = "fixture-locked-project"
    proj = Project(slug=locked_slug, github_repo_id=10101, title="Locked project", status="APPROVED", is_locked=True, ai_score=8.5)
    seeded_session.add(proj)
    proj.last_commit_sha = "old_real_sha_111"
    original_score = proj.ai_score
    original_status = proj.status
    await seeded_session.commit()

    class LockedResolutionClient(GitHubClient):
        def __init__(self):
            super().__init__()
            self.resolved_called = False

        async def list_user_repositories(self, username: str):
            return [
                {
                    "id": 10101,
                    "name": locked_slug,
                    "full_name": f"{username}/{locked_slug}",
                    "html_url": f"https://github.com/{username}/{locked_slug}",
                    "description": "Event engine description",
                    "fork": False,
                    "archived": False,
                    "stargazers_count": 888,
                    "forks_count": 99,
                    "language": "Python",
                    "last_commit_sha": None,  # Real GitHub payload omits this
                    "default_branch": "main",
                }
            ]

        async def resolve_latest_commit_sha(self, owner: str, repo_name: str, default_branch: str = "main"):
            self.resolved_called = True
            return "newly_resolved_commit_sha_222"

    class FailingJudge(MockJudgeProvider):
        async def evaluate_repository(self, *args, **kwargs):
            raise AssertionError("LLM evaluation should NEVER be invoked for locked projects!")

    client = LockedResolutionClient()
    judge = FailingJudge()

    sync_run = await run_curation_sync(
        session=seeded_session,
        trigger_type="MANUAL_ADMIN",
        dry_run=False,
        force=True,
        judge_provider=judge,
        github_client=client,
    )

    assert sync_run.status == "SUCCESS"
    assert sync_run.repos_skipped >= 1
    assert sync_run.repos_analyzed_llm == 0
    assert client.resolved_called is True

    # Verify locked project last_commit_sha updated, but AI fields/status untouched
    refreshed = await seeded_session.get(Project, proj.id)
    assert refreshed.last_commit_sha == "newly_resolved_commit_sha_222"
    assert refreshed.stars == 888
    assert refreshed.forks == 99
    assert refreshed.ai_score == original_score
    assert refreshed.status == original_status


@pytest.mark.asyncio
async def test_curation_sync_hermetic_under_test_environment(seeded_session: AsyncSession, monkeypatch):
    """
    Proves F1: when judge_provider is not explicitly injected and ENVIRONMENT == 'test',
    run_curation_sync ALWAYS uses MockJudgeProvider without making any HTTP calls to the LLM gateway.
    """
    import unittest.mock

    monkeypatch.setattr(settings, "ENVIRONMENT", "test")

    # Frontend cache revalidation is outside the LLM contract this test verifies.
    monkeypatch.setattr(
        "app.services.curator.trigger_frontend_revalidation",
        unittest.mock.AsyncMock(return_value=True),
    )
    mock_post = unittest.mock.AsyncMock(
        side_effect=AssertionError("Network call made to LLM gateway in test environment!")
    )
    monkeypatch.setattr(httpx.AsyncClient, "post", mock_post)

    client = GitHubClient()
    # Call run_curation_sync WITHOUT injecting judge_provider
    sync_run = await run_curation_sync(
        session=seeded_session,
        trigger_type="MANUAL_ADMIN",
        github_client=client,
    )

    assert sync_run.status == "SUCCESS"
    assert mock_post.call_count == 0
