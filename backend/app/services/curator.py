import datetime
import logging
import uuid
from typing import Any, Dict, List, Optional
import httpx
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.core.resolver import apply_ai_evaluation_to_project
from app.models.project import Project
from app.models.site_settings import SiteSettings, default_judge_config
from app.models.sync_run import SyncRun
from app.services.context_extractor import ContextExtractor
from app.services.github_client import GitHubClient
from app.services.judge.base import BaseJudgeProvider
from app.services.judge.gemini import GeminiJudgeProvider
from app.services.judge.mock import MockJudgeProvider

logger = logging.getLogger(__name__)


async def trigger_frontend_revalidation(slugs: Optional[List[str]] = None) -> bool:
    """
    Notifies the Next.js frontend to revalidate its cache tags.
    Wrapped in a safe try/except so that a down frontend never breaks the curation process.
    """
    url = f"{settings.FRONTEND_URL}/api/revalidate"
    headers = {
        "X-Worker-Secret": settings.WORKER_SECRET,
        "Content-Type": "application/json",
    }
    payload = {"tags": ["projects", "settings", "graph", "cemetery"]}
    if slugs:
        payload["slugs"] = slugs

    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            resp = await client.post(url, json=payload, headers=headers)
            if resp.status_code in (200, 204):
                logger.info("Frontend cache revalidation triggered successfully.")
                return True
            logger.warning("Frontend revalidation returned status %d", resp.status_code)
    except Exception as exc:
        logger.warning("Could not contact frontend for revalidation: %s", exc)
    return False


async def run_curation_sync(
    session: AsyncSession,
    trigger_type: str = "SCHEDULED",
    dry_run: bool = False,
    force: bool = False,
    judge_provider: Optional[BaseJudgeProvider] = None,
    github_client: Optional[GitHubClient] = None,
) -> SyncRun:
    """
    Executes the autonomous curation pipeline:
    1. Records SyncRun start.
    2. Fetches SiteSettings and judge_config.
    3. Fetches user repositories from GitHub.
    4. Pre-filters forks, archived repos, ignored repos, locked projects, and unchanged SHAs.
    5. Extracts bounded context and evaluates changed repos with AI Judge.
    6. Updates or creates projects according to lock invariants (human_overrides preserved).
    7. Commits changes (unless dry_run) and triggers frontend cache revalidation.
    """
    sync_run_id = uuid.uuid4()
    actual_trigger = "CLI_DRY_RUN" if dry_run and trigger_type == "CLI_SYNC" else trigger_type

    sync_run = SyncRun(
        id=sync_run_id,
        trigger_type=actual_trigger,
        status="RUNNING",
        repos_scanned=0,
        repos_skipped=0,
        repos_analyzed_llm=0,
        repos_approved=0,
        repos_rejected=0,
        details={"dry_run": dry_run, "force": force, "logs": []},
    )
    session.add(sync_run)
    await session.flush()

    try:
        # 1. Fetch SiteSettings
        stmt = select(SiteSettings).where(SiteSettings.id == 1)
        res = await session.execute(stmt)
        site_settings = res.scalar_one_or_none()
        judge_config = site_settings.judge_config if site_settings else default_judge_config()

        ignored_repos = [r.lower() for r in judge_config.get("ignored_repos", [])]
        max_tokens = int(judge_config.get("max_tokens_per_repo", 12000))

        # 2. Setup dependencies
        gh_client = github_client or GitHubClient()
        extractor = ContextExtractor(gh_client)

        if not judge_provider:
            ai_provider = judge_config.get("ai_provider", "gemini")
            if ai_provider == "gemini" and settings.GEMINI_API_KEY:
                judge_provider = GeminiJudgeProvider(api_key=settings.GEMINI_API_KEY)
            else:
                judge_provider = MockJudgeProvider()

        # 3. List GitHub Repositories
        repos = await gh_client.list_user_repositories(settings.GITHUB_USERNAME)
        sync_run.repos_scanned = len(repos)

        modified_slugs = []

        for repo in repos:
            repo_name = repo.get("name", "")
            repo_id = repo.get("id")
            last_commit = repo.get("last_commit_sha")

            telemetry = {
                "stars": repo.get("stargazers_count", 0),
                "forks": repo.get("forks_count", 0),
                "last_commit_sha": last_commit,
                "primary_language": repo.get("language"),
                "github_repo_name": repo.get("full_name") or f"{settings.GITHUB_USERNAME}/{repo_name}",
                "github_repo_url": repo.get("html_url") or f"https://github.com/{settings.GITHUB_USERNAME}/{repo_name}",
            }

            # Pre-filter: Fork
            if repo.get("fork") is True:
                sync_run.repos_skipped += 1
                sync_run.details["logs"].append(f"Skipped {repo_name}: Fork")
                continue

            # Pre-filter: Archived
            if repo.get("archived") is True:
                sync_run.repos_skipped += 1
                sync_run.details["logs"].append(f"Skipped {repo_name}: Archived")
                continue

            # Pre-filter: Ignored
            if repo_name.lower() in ignored_repos:
                sync_run.repos_skipped += 1
                sync_run.details["logs"].append(f"Skipped {repo_name}: In ignored_repos")
                continue

            # Check existing project in database
            stmt_p = select(Project).where(
                (Project.github_repo_id == repo_id) | (Project.slug == repo_name)
            )
            res_p = await session.execute(stmt_p)
            existing_project = res_p.scalar_one_or_none()

            # Pre-filter: Locked project
            if existing_project and existing_project.is_locked:
                sync_run.repos_skipped += 1
                sync_run.details["logs"].append(f"Skipped {repo_name}: is_locked is True")
                if not dry_run:
                    apply_ai_evaluation_to_project(existing_project, {}, telemetry)
                continue

            # Pre-filter: Unchanged commit SHA
            if existing_project and not force:
                if existing_project.last_commit_sha and existing_project.last_commit_sha == last_commit:
                    sync_run.repos_skipped += 1
                    sync_run.details["logs"].append(f"Skipped {repo_name}: Unchanged commit SHA")
                    if not dry_run:
                        apply_ai_evaluation_to_project(existing_project, {}, telemetry)
                    continue

            # Repository needs AI evaluation
            sync_run.repos_analyzed_llm += 1
            sync_run.details["logs"].append(f"Evaluating {repo_name} with AI Judge...")

            context = await extractor.extract_context(repo, max_tokens_per_repo=max_tokens)
            eval_result = await judge_provider.evaluate_repository(context, judge_config)

            if eval_result.status == "APPROVED":
                sync_run.repos_approved += 1
            else:
                sync_run.repos_rejected += 1

            if not dry_run:
                eval_dict = eval_result.model_dump()
                if existing_project:
                    apply_ai_evaluation_to_project(existing_project, eval_dict, telemetry)
                else:
                    new_proj = Project(
                        id=uuid.uuid4(),
                        slug=repo_name,
                        source="GITHUB_AI",
                        github_repo_id=repo_id,
                        github_repo_name=telemetry["github_repo_name"],
                        github_repo_url=telemetry["github_repo_url"],
                        last_commit_sha=last_commit,
                        stars=telemetry["stars"],
                        forks=telemetry["forks"],
                        primary_language=telemetry["primary_language"],
                        status=eval_result.status,
                        is_locked=False,
                        is_featured=False,
                        display_order=10,
                        title=repo_name.replace("-", " ").title(),
                        ai_score=eval_result.score,
                        ai_status=eval_result.status,
                        ai_technical_justification=eval_result.technical_justification,
                        ai_rejection_roast=eval_result.rejection_roast,
                        ai_detected_stack=eval_result.detected_stack,
                        ai_business_copy=eval_result.business_copy.model_dump()
                        if eval_result.business_copy
                        else None,
                        ai_technical_copy=eval_result.technical_copy.model_dump()
                        if eval_result.technical_copy
                        else None,
                        ai_mermaid_diagram=eval_result.mermaid_diagram,
                        human_overrides={},
                    )
                    session.add(new_proj)
                modified_slugs.append(repo_name)

        sync_run.status = "SUCCESS"
        sync_run.completed_at = datetime.datetime.now(datetime.timezone.utc)

        if dry_run:
            logger.info("Dry-run curation complete. Rollback all session changes (zero DB writes).")
            # Preserve in-memory detached SyncRun attributes before rollback
            sync_run_detached = SyncRun(
                id=sync_run.id,
                started_at=sync_run.started_at or datetime.datetime.now(datetime.timezone.utc),
                completed_at=sync_run.completed_at,
                trigger_type=sync_run.trigger_type,
                status="SUCCESS",
                repos_scanned=sync_run.repos_scanned,
                repos_skipped=sync_run.repos_skipped,
                repos_analyzed_llm=sync_run.repos_analyzed_llm,
                repos_approved=sync_run.repos_approved,
                repos_rejected=sync_run.repos_rejected,
                error_summary=None,
                details=dict(sync_run.details),
                created_at=datetime.datetime.now(datetime.timezone.utc),
            )
            sync_run_detached.details["dry_run_notice"] = "No project or sync_run changes were committed."
            await session.rollback()
            return sync_run_detached
        else:
            await session.commit()
            if modified_slugs:
                await trigger_frontend_revalidation(modified_slugs)
            return sync_run

    except Exception as exc:
        logger.exception("Curation sync failed: %s", exc)
        sync_run.status = "FAILED"
        sync_run.error_summary = str(exc)
        sync_run.completed_at = datetime.datetime.now(datetime.timezone.utc)
        if dry_run:
            await session.rollback()
        else:
            await session.commit()
        raise
