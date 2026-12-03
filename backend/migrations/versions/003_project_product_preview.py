"""Add a product preview for the AI evaluation.

Revision ID: 003_project_product_preview
Revises: 002_portfolio_polish
"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision = "003_project_product_preview"
down_revision = "002_portfolio_polish"
branch_labels = None
depends_on = None


def upgrade() -> None:
    columns = sa.inspect(op.get_bind()).get_columns("projects")
    if not any(column["name"] == "ai_product_preview" for column in columns):
        json_variant = sa.JSON().with_variant(postgresql.JSONB(), "postgresql")
        op.add_column("projects", sa.Column("ai_product_preview", json_variant, nullable=True))


def downgrade() -> None:
    op.drop_column("projects", "ai_product_preview")
