import datetime
import uuid
from typing import Any, Dict, Optional
from sqlalchemy import DateTime, Integer, String, Text, Uuid, func
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base, JSON_VARIANT


class SyncRun(Base):
    __tablename__ = "sync_runs"

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    started_at: Mapped[datetime.datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )
    completed_at: Mapped[Optional[datetime.datetime]] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )
    trigger_type: Mapped[str] = mapped_column(
        String(50),
        nullable=False,  # 'SCHEDULED' | 'MANUAL_ADMIN' | 'CLI_DRY_RUN' | 'CLI_SYNC'
    )
    status: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
        default="RUNNING",  # 'RUNNING' | 'SUCCESS' | 'FAILED' | 'PARTIAL'
    )
    repos_scanned: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
        default=0,
    )
    repos_skipped: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
        default=0,
    )
    repos_analyzed_llm: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
        default=0,
    )
    repos_approved: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
        default=0,
    )
    repos_rejected: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
        default=0,
    )
    error_summary: Mapped[Optional[str]] = mapped_column(
        Text,
        nullable=True,
    )
    details: Mapped[Dict[str, Any]] = mapped_column(
        JSON_VARIANT,
        nullable=False,
        default=dict,
    )
    created_at: Mapped[datetime.datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )
