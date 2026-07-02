"""merge heads

Revision ID: e992454cbb4c
Revises: b8e91f4a2c73, c8d4e6a91b22
Create Date: 2026-07-02 15:06:38.802025

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'e992454cbb4c'
down_revision: Union[str, None] = ('b8e91f4a2c73', 'c8d4e6a91b22')
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    pass


def downgrade() -> None:
    pass
