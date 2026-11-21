import argparse
import asyncio
import logging
from typing import Optional
from apscheduler.schedulers.asyncio import AsyncIOScheduler
from fastapi import FastAPI

from app.config import settings
from app.db.session import async_session_factory
from app.services.curator import run_curation_sync

logger = logging.getLogger(__name__)

_scheduler: Optional[AsyncIOScheduler] = None


async def scheduled_curation_job() -> None:
    """Async background task executed by the scheduler."""
    logger.info("Executing scheduled curation job...")
    async with async_session_factory() as session:
        try:
            sync_run = await run_curation_sync(
                session=session,
                trigger_type="SCHEDULED",
                dry_run=False,
                force=False,
            )
            logger.info("Scheduled curation job finished with status: %s", sync_run.status)
        except Exception as exc:
            logger.error("Scheduled curation job failed: %s", exc)


def setup_scheduler(app: FastAPI) -> Optional[AsyncIOScheduler]:
    """Configures and starts the background curation scheduler if enabled."""
    global _scheduler
    if not settings.ENABLE_SCHEDULER:
        logger.info("Background curation scheduler is disabled (ENABLE_SCHEDULER=False).")
        return None

    if _scheduler is None:
        _scheduler = AsyncIOScheduler()
        interval = max(5, settings.SCHEDULER_INTERVAL_MINUTES)
        _scheduler.add_job(
            scheduled_curation_job,
            "interval",
            minutes=interval,
            id="curation_sync_job",
            replace_existing=True,
        )
        _scheduler.start()
        logger.info("Background curation scheduler started. Running every %d minutes.", interval)

    return _scheduler


def shutdown_scheduler() -> None:
    """Shuts down the background curation scheduler."""
    global _scheduler
    if _scheduler and _scheduler.running:
        _scheduler.shutdown(wait=False)
        _scheduler = None
        logger.info("Background curation scheduler shut down.")


async def main() -> None:
    """CLI Entrypoint for manual or automated worker runs."""
    parser = argparse.ArgumentParser(description="Autonomous Portfolio AI Curation Worker")
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Run evaluation pipeline without persisting project mutations to the database.",
    )
    parser.add_argument(
        "--force",
        action="store_true",
        help="Force re-evaluation of repositories even if commit SHA is unchanged.",
    )
    parser.add_argument(
        "--trigger",
        type=str,
        default="CLI_SYNC",
        choices=["CLI_SYNC", "CLI_DRY_RUN", "MANUAL_ADMIN", "SCHEDULED"],
        help="Trigger type indicator for the sync_runs log.",
    )

    args = parser.parse_args()

    logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
    logger.info("Starting curation worker CLI (dry_run=%s, force=%s)...", args.dry_run, args.force)

    # Ensure tables exist for local SQLite dev runs
    from app.db.base import Base
    from app.db.session import engine
    import app.models  # noqa: F401
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    async with async_session_factory() as session:
        sync_run = await run_curation_sync(
            session=session,
            trigger_type=args.trigger,
            dry_run=args.dry_run,
            force=args.force,
        )
        print("\n================ CURATION SYNC RESULT ================")
        print(f"Sync Run ID:      {sync_run.id}")
        print(f"Status:           {sync_run.status}")
        print(f"Trigger:          {sync_run.trigger_type}")
        print(f"Repos Scanned:    {sync_run.repos_scanned}")
        print(f"Repos Skipped:    {sync_run.repos_skipped}")
        print(f"LLM Analyzed:     {sync_run.repos_analyzed_llm}")
        print(f"Approved:         {sync_run.repos_approved}")
        print(f"Rejected:         {sync_run.repos_rejected}")
        if sync_run.error_summary:
            print(f"Error Summary:    {sync_run.error_summary}")
        print("=====================================================\n")


if __name__ == "__main__":
    asyncio.run(main())
