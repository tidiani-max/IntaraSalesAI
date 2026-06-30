"""add tracking_carrier_name column to orders

Revision ID: f2a8c9b1d3e6
Revises: a93f2c1d8e47
Create Date: 2026-06-30
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision: str = 'f2a8c9b1d3e6'
down_revision: Union[str, None] = 'a93f2c1d8e47'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        'orders',
        sa.Column('tracking_carrier_name', sa.String(), nullable=True),
    )


def downgrade() -> None:
    op.drop_column('orders', 'tracking_carrier_name')