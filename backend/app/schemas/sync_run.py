import datetime
import uuid
from typing import Any, Dict, Optional
from pydantic import BaseModel, Field


class SyncRunResponse(BaseModel):
    id: uuid.UUID
    started_at: datetime.datetime
    completed_at: Optional[datetime.datetime] = None
    trigger_type: str
    status: str
    repos_scanned: int
    repos_skipped: int
    repos_analyzed_llm: int
    repos_approved: int
    repos_rejected: int
    error_summary: Optional[str] = None
    details: Dict[str, Any] = Field(default_factory=dict)
    created_at: datetime.datetime

    model_config = {"from_attributes": True}
