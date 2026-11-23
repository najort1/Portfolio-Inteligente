import datetime
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_db, require_worker_secret
from app.schemas.sync_run import SyncRunResponse
from app.services.curator import run_curation_sync

router = APIRouter(
    prefix="/api/internal",
    tags=["Internal"],
    dependencies=[Depends(require_worker_secret)],
)


@router.post("/sync", response_model=SyncRunResponse, summary="Trigger Internal Curation Sync")
async def internal_trigger_sync(
    dry_run: bool = Query(default=False),
    force: bool = Query(default=False),
    db: AsyncSession = Depends(get_db),
):
    trigger = "CLI_DRY_RUN" if dry_run else "CLI_SYNC"
    try:
        sync_run = await run_curation_sync(
            session=db,
            trigger_type=trigger,
            dry_run=dry_run,
            force=force,
        )
        return SyncRunResponse.model_validate(sync_run)
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Curation sync failed: {exc}",
        )


@router.post("/revalidate", summary="Internal Cache Revalidation Webhook")
async def internal_revalidate():
    return {
        "status": "revalidated",
        "timestamp": datetime.datetime.now(datetime.timezone.utc).isoformat(),
    }
