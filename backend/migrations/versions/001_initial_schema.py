"""Initial schema creation for SiteSettings, Project, Reference, and SyncRun

Revision ID: 001_initial_schema
Revises: 
Create Date: 2026-11-21 15:35:00.000000

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = "001_initial_schema"
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    json_variant = sa.JSON().with_variant(postgresql.JSONB(), "postgresql")

    # 1. site_settings
    op.create_table(
        "site_settings",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("owner_name", sa.String(length=120), nullable=False),
        sa.Column("owner_title", sa.String(length=200), nullable=False),
        sa.Column("avatar_url", sa.String(length=500), nullable=True),
        sa.Column("github_url", sa.String(length=500), nullable=True),
        sa.Column("linkedin_url", sa.String(length=500), nullable=True),
        sa.Column("email", sa.String(length=200), nullable=True),
        sa.Column("business_headline", sa.String(length=255), nullable=False),
        sa.Column("business_bio", sa.Text(), nullable=False),
        sa.Column("business_summary", sa.Text(), nullable=False),
        sa.Column("technical_headline", sa.String(length=255), nullable=False),
        sa.Column("technical_bio", sa.Text(), nullable=False),
        sa.Column("technical_summary", sa.Text(), nullable=False),
        sa.Column("judge_config", json_variant, nullable=False),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.PrimaryKeyConstraint("id"),
    )

    # 2. projects
    op.create_table(
        "projects",
        sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("slug", sa.String(length=120), nullable=False),
        sa.Column("source", sa.String(length=20), server_default="GITHUB_AI", nullable=False),
        sa.Column("github_repo_id", sa.BigInteger().with_variant(sa.Integer(), "sqlite"), nullable=True),
        sa.Column("github_repo_name", sa.String(length=255), nullable=True),
        sa.Column("github_repo_url", sa.String(length=500), nullable=True),
        sa.Column("last_commit_sha", sa.String(length=64), nullable=True),
        sa.Column("stars", sa.Integer(), server_default="0", nullable=False),
        sa.Column("forks", sa.Integer(), server_default="0", nullable=False),
        sa.Column("primary_language", sa.String(length=100), nullable=True),
        sa.Column("status", sa.String(length=20), server_default="PENDING", nullable=False),
        sa.Column("is_locked", sa.Boolean(), server_default=sa.false(), nullable=False),
        sa.Column("is_featured", sa.Boolean(), server_default=sa.false(), nullable=False),
        sa.Column("display_order", sa.Integer(), server_default="0", nullable=False),
        sa.Column("title", sa.String(length=255), nullable=False),
        sa.Column("ai_score", sa.Float(), nullable=True),
        sa.Column("ai_status", sa.String(length=20), nullable=True),
        sa.Column("ai_technical_justification", sa.Text(), nullable=True),
        sa.Column("ai_rejection_roast", sa.Text(), nullable=True),
        sa.Column("ai_detected_stack", json_variant, nullable=False),
        sa.Column("ai_business_copy", json_variant, nullable=True),
        sa.Column("ai_technical_copy", json_variant, nullable=True),
        sa.Column("ai_mermaid_diagram", sa.Text(), nullable=True),
        sa.Column("human_overrides", json_variant, nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("github_repo_id"),
    )
    op.create_index(op.f("ix_projects_slug"), "projects", ["slug"], unique=True)

    # 3. references
    op.create_table(
        "references",
        sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("oauth_provider", sa.String(length=50), nullable=False),
        sa.Column("oauth_user_id", sa.String(length=100), nullable=False),
        sa.Column("author_name", sa.String(length=255), nullable=False),
        sa.Column("author_avatar_url", sa.String(length=500), nullable=True),
        sa.Column("author_profile_url", sa.String(length=500), nullable=True),
        sa.Column("relationship_type", sa.String(length=100), nullable=False),
        sa.Column("content", sa.Text(), nullable=False),
        sa.Column("project_id", sa.Uuid(as_uuid=True), nullable=True),
        sa.Column("status", sa.String(length=20), server_default="PENDING", nullable=False),
        sa.Column("is_featured", sa.Boolean(), server_default=sa.false(), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(["project_id"], ["projects.id"], ondelete="SET NULL"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint(
            "oauth_provider",
            "oauth_user_id",
            name="uq_reference_oauth_provider_user",
        ),
    )

    # 4. sync_runs
    op.create_table(
        "sync_runs",
        sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column(
            "started_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.Column("completed_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("trigger_type", sa.String(length=50), nullable=False),
        sa.Column("status", sa.String(length=20), server_default="RUNNING", nullable=False),
        sa.Column("repos_scanned", sa.Integer(), server_default="0", nullable=False),
        sa.Column("repos_skipped", sa.Integer(), server_default="0", nullable=False),
        sa.Column("repos_analyzed_llm", sa.Integer(), server_default="0", nullable=False),
        sa.Column("repos_approved", sa.Integer(), server_default="0", nullable=False),
        sa.Column("repos_rejected", sa.Integer(), server_default="0", nullable=False),
        sa.Column("error_summary", sa.Text(), nullable=True),
        sa.Column("details", json_variant, nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.PrimaryKeyConstraint("id"),
    )


def downgrade() -> None:
    op.drop_table("sync_runs")
    op.drop_table("references")
    op.drop_index(op.f("ix_projects_slug"), table_name="projects")
    op.drop_table("projects")
    op.drop_table("site_settings")
