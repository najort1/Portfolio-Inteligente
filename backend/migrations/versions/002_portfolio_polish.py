"""Portfolio polish: add i18n translations, stack groups, about, SEO, demo_url, outcome_metrics, and contact_messages table

Revision ID: 002_portfolio_polish
Revises: 001_initial_schema
Create Date: 2026-11-21 21:55:00.000000

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = "002_portfolio_polish"
down_revision: Union[str, None] = "001_initial_schema"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    json_variant = sa.JSON().with_variant(postgresql.JSONB(), "postgresql")
    bind = op.get_bind()
    insp = sa.inspect(bind)
    existing_tables = insp.get_table_names()

    # 1. Add new columns to site_settings
    site_cols = [c["name"] for c in insp.get_columns("site_settings")]
    if "about_title" not in site_cols:
        op.add_column("site_settings", sa.Column("about_title", sa.String(length=255), nullable=True))
    if "about_body" not in site_cols:
        op.add_column("site_settings", sa.Column("about_body", sa.Text(), nullable=True))
    if "location" not in site_cols:
        op.add_column("site_settings", sa.Column("location", sa.String(length=120), nullable=True))
    if "availability_note" not in site_cols:
        op.add_column("site_settings", sa.Column("availability_note", sa.String(length=255), nullable=True))
    if "cv_url" not in site_cols:
        op.add_column("site_settings", sa.Column("cv_url", sa.String(length=500), nullable=True))
    if "seo_description" not in site_cols:
        op.add_column("site_settings", sa.Column("seo_description", sa.Text(), nullable=True))
    if "seo_og_image" not in site_cols:
        op.add_column("site_settings", sa.Column("seo_og_image", sa.String(length=500), nullable=True))
    if "seo_keywords" not in site_cols:
        op.add_column("site_settings", sa.Column("seo_keywords", sa.String(length=500), nullable=True))
    if "stack_groups" not in site_cols:
        op.add_column("site_settings", sa.Column("stack_groups", json_variant, nullable=True))
    if "translations" not in site_cols:
        op.add_column("site_settings", sa.Column("translations", json_variant, nullable=True))

    # 2. Add new columns to projects
    proj_cols = [c["name"] for c in insp.get_columns("projects")]
    if "demo_url" not in proj_cols:
        op.add_column("projects", sa.Column("demo_url", sa.String(length=500), nullable=True))
    if "outcome_metrics" not in proj_cols:
        op.add_column("projects", sa.Column("outcome_metrics", json_variant, nullable=True))
    if "translations" not in proj_cols:
        op.add_column("projects", sa.Column("translations", json_variant, nullable=True))

    # 3. Create contact_messages table if not exists
    if "contact_messages" not in existing_tables:
        op.create_table(
            "contact_messages",
            sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
            sa.Column("name", sa.String(length=120), nullable=False),
            sa.Column("email", sa.String(length=200), nullable=False),
            sa.Column("message", sa.Text(), nullable=False),
            sa.Column("status", sa.String(length=20), server_default="NEW", nullable=False),
            sa.Column(
                "created_at",
                sa.DateTime(timezone=True),
                server_default=sa.func.now(),
                nullable=False,
            ),
            sa.PrimaryKeyConstraint("id"),
        )


def downgrade() -> None:
    op.drop_table("contact_messages")

    op.drop_column("projects", "translations")
    op.drop_column("projects", "outcome_metrics")
    op.drop_column("projects", "demo_url")

    op.drop_column("site_settings", "translations")
    op.drop_column("site_settings", "stack_groups")
    op.drop_column("site_settings", "seo_keywords")
    op.drop_column("site_settings", "seo_og_image")
    op.drop_column("site_settings", "seo_description")
    op.drop_column("site_settings", "cv_url")
    op.drop_column("site_settings", "availability_note")
    op.drop_column("site_settings", "location")
    op.drop_column("site_settings", "about_body")
    op.drop_column("site_settings", "about_title")
