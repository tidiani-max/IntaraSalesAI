"""add coupons_enabled to businesses

Revision ID: 057f4a3a75c8
Revises: b7c4e91fa203
Create Date: 2026-06-22 22:31:40.663280

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '057f4a3a75c8'
down_revision: Union[str, None] = 'b7c4e91fa203'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    pass


def downgrade() -> None:
    pass
