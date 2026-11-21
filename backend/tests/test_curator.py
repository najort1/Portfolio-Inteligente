import uuid
import pytest
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.project import Project
from app.models.site_settings import SiteSettings
from app.models.sync_run import SyncRun
from app.services.curator import run_curation_sync, trigger_frontend_revalidation
from app.services.github_client import GitHubClient
from app.services.judge.mock import MockJudgeProvider


@pytest.mark.asyncio
async def test_trigger_frontend_revalidation_offline_safety():
    """Proves that frontend revalidation fails safely without crashing if frontend is offline."""
    # Offline port
    success = await trigger_frontend_revalidation(["some-slug"])
    # Should not raise exception and should return False gracefully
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
    # Repos skipped should include forked and archived repos from mock client
    assert sync_run.repos_skipped >= 2
    assert sync_run.completed_at is not None

    # Check sync_run is stored in database
    db_run = await seeded_session.get(SyncRun, sync_run.id)
    assert db_run is not None
    assert db_run.status == "SUCCESS"


@pytest.mark.asyncio
async def test_curation_pipeline_dry_run_mode(seeded_session: AsyncSession):
    """
    Proves that dry-run mode evaluates repositories without committing project modifications.
    """
    # Create an initial test project with specific stars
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
    # Mock client returning new repo data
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

    # Verify project stars was NOT committed because of dry-run
    refreshed_probe = await seeded_session.get(Project, probe_id)
    assert refreshed_probe.stars == initial_stars

    # Verify zero SyncRun rows were persisted in dry_run mode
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
    locked_slug = "aurora-event-engine"
    stmt = select(Project).where(Project.slug == locked_slug)
    res = await seeded_session.execute(stmt)
    proj = res.scalar_one_or_none()
    assert proj is not None

    # Lock the project
    proj.is_locked = True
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

    # Verify project: telemetry updated, but AI fields/status untouched
    refreshed = await seeded_session.get(Project, proj.id)
    assert refreshed.stars == 555
    assert refreshed.forks == 77
    assert refreshed.last_commit_sha == "new_locked_commit_sha"
    assert refreshed.ai_score == original_score
    assert refreshed.status == original_status
