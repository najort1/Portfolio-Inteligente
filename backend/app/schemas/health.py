import datetime
from typing import Optional
from pydantic import BaseModel, Field


class HealthResponse(BaseModel):
    status: str = Field(default="ok", description="Overall system health status")
    environment: str = Field(..., description="Active runtime environment")
    database: str = Field(default="connected", description="Database connectivity status")
    timestamp: datetime.datetime = Field(
        default_factory=datetime.datetime.utcnow,
        description="Current server timestamp UTC",
    )
    details: Optional[dict] = None
