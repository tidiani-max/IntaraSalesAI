"""add coupons_enabled column to businesses

Revision ID: a93f2c1d8e47
Revises: 1f462d7b174c
Create Date: 2026-06-30
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision: str = 'a93f2c1d8e47'
down_revision: Union[str, None] = '1f462d7b174c'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        'businesses',
        sa.Column('coupons_enabled', sa.Boolean(), nullable=False, server_default=sa.false()),
    )


def downgrade() -> None:
    op.drop_column('businesses', 'coupons_enabled')