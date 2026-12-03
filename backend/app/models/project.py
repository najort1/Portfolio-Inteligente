import datetime
import uuid
from typing import Any, Dict, List, Optional
from sqlalchemy import (
    BigInteger,
    Boolean,
    DateTime,
    Float,
    Integer,
    JSON,
    String,
    Text,
    Uuid,
    func,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, JSON_VARIANT


class Project(Base):
    __tablename__ = "projects"

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    slug: Mapped[str] = mapped_column(
        String(120),
        unique=True,
        index=True,
        nullable=False,
    )
    source: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
        default="GITHUB_AI",  # 'GITHUB_AI' | 'MANUAL'
    )
    github_repo_id: Mapped[Optional[int]] = mapped_column(
        BigInteger().with_variant(Integer, "sqlite"),
        unique=True,
        nullable=True,
    )
    github_repo_name: Mapped[Optional[str]] = mapped_column(
        String(255),
        nullable=True,
    )
    github_repo_url: Mapped[Optional[str]] = mapped_column(
        String(500),
        nullable=True,
    )
    last_commit_sha: Mapped[Optional[str]] = mapped_column(
        String(64),
        nullable=True,
    )
    stars: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
        default=0,
    )
    forks: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
        default=0,
    )
    primary_language: Mapped[Optional[str]] = mapped_column(
        String(100),
        nullable=True,
    )
    status: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
        default="PENDING",  # 'APPROVED' | 'REJECTED' | 'HIDDEN' | 'DRAFT' | 'PENDING'
    )
    is_locked: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=False,
    )
    is_featured: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=False,
    )
    display_order: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
        default=0,
    )
    title: Mapped[str] = mapped_column(
        String(255),
        nullable=False,
    )
    ai_score: Mapped[Optional[float]] = mapped_column(
        Float,
        nullable=True,
    )
    ai_status: Mapped[Optional[str]] = mapped_column(
        String(20),
        nullable=True,  # 'APPROVED' | 'REJECTED' | None
    )
    ai_technical_justification: Mapped[Optional[str]] = mapped_column(
        Text,
        nullable=True,
    )
    ai_rejection_roast: Mapped[Optional[str]] = mapped_column(
        Text,
        nullable=True,
    )
    ai_detected_stack: Mapped[List[str]] = mapped_column(
        JSON_VARIANT,
        nullable=False,
        default=list,
    )
    ai_business_copy: Mapped[Optional[Dict[str, Any]]] = mapped_column(
        JSON_VARIANT,
        nullable=True,
    )
    ai_technical_copy: Mapped[Optional[Dict[str, Any]]] = mapped_column(
        JSON_VARIANT,
        nullable=True,
    )
    ai_mermaid_diagram: Mapped[Optional[str]] = mapped_column(
        Text,
        nullable=True,
    )
    ai_product_preview: Mapped[Optional[Dict[str, Any]]] = mapped_column(
        JSON(none_as_null=True).with_variant(JSONB(none_as_null=True), "postgresql"),
        nullable=True,
    )
    demo_url: Mapped[Optional[str]] = mapped_column(
        String(500),
        nullable=True,
    )
    outcome_metrics: Mapped[Optional[List[Dict[str, Any]]]] = mapped_column(
        JSON_VARIANT,
        nullable=True,
        default=list,
    )
    translations: Mapped[Optional[Dict[str, Any]]] = mapped_column(
        JSON_VARIANT,
        nullable=True,
        default=dict,
    )
    human_overrides: Mapped[Dict[str, Any]] = mapped_column(
        JSON_VARIANT,
        nullable=False,
        default=dict,
    )
    created_at: Mapped[datetime.datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )
    updated_at: Mapped[datetime.datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )

    # Relationships
    references = relationship(
        "Reference",
        back_populates="project",
        foreign_keys="[Reference.project_id]",
    )
