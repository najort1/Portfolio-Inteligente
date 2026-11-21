import datetime
import uuid
from typing import Optional
from sqlalchemy import (
    Boolean,
    DateTime,
    ForeignKey,
    String,
    Text,
    UniqueConstraint,
    Uuid,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base


class Reference(Base):
    __tablename__ = "references"

    __table_args__ = (
        UniqueConstraint(
            "oauth_provider",
            "oauth_user_id",
            name="uq_reference_oauth_provider_user",
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    oauth_provider: Mapped[str] = mapped_column(
        String(50),
        nullable=False,  # 'github' | 'linkedin'
    )
    oauth_user_id: Mapped[str] = mapped_column(
        String(100),
        nullable=False,
    )
    author_name: Mapped[str] = mapped_column(
        String(255),
        nullable=False,
    )
    author_avatar_url: Mapped[Optional[str]] = mapped_column(
        String(500),
        nullable=True,
    )
    author_profile_url: Mapped[Optional[str]] = mapped_column(
        String(500),
        nullable=True,
    )
    relationship_type: Mapped[str] = mapped_column(
        String(100),
        nullable=False,  # e.g., 'Peer', 'Manager', 'Client', 'Tech Lead'
    )
    content: Mapped[str] = mapped_column(
        Text,
        nullable=False,
    )
    project_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("projects.id", ondelete="SET NULL"),
        nullable=True,
    )
    status: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
        default="PENDING",  # 'PENDING' | 'PUBLISHED' | 'REJECTED'
    )
    is_featured: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=False,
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
    project = relationship(
        "Project",
        back_populates="references",
    )
