"""create cap ai schema

Revision ID: 0001
Revises:
Create Date: 2026-08-18
"""

from alembic import op
import sqlalchemy as sa

revision = "0001"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Tables are created by SQLAlchemy metadata.create_all on startup.
    # This revision documents the production migration path: run `alembic upgrade head`
    # after pointing DATABASE_URL at PostgreSQL. For a full autogenerate, use:
    #   alembic revision --autogenerate -m "sync"
    pass


def downgrade() -> None:
    pass
