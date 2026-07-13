"""add tracking_sent_at to orders

Revision ID: a7e2f9c1d834
Revises: f4a1c9d3b256
Create Date: 2026-07-12
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = 'a7e2f9c1d834'
down_revision: Union[str, None] = 'f4a1c9d3b256'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    conn = op.get_bind()
    cols = {row[0] for row in conn.execute(sa.text(
        "SELECT column_name FROM information_schema.columns WHERE table_name='orders'"
    ))}
    if 'tracking_sent_at' not in cols:
        op.add_column('orders', sa.Column('tracking_sent_at', sa.DateTime(timezone=True), nullable=True))


def downgrade() -> None:
    op.drop_column('orders', 'tracking_sent_at')