"""alter_business_timestamps_timezone

Revision ID: f9d34519bbc6
Revises: b2c3d4e5f6a7
Create Date: 2026-06-15 21:03:05.705899

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'f9d34519bbc6'
down_revision: Union[str, None] = 'b2c3d4e5f6a7'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade():
    op.alter_column('businesses', 'trial_ends_at', type_=sa.DateTime(timezone=True))
    op.alter_column('businesses', 'subscription_expires_at', type_=sa.DateTime(timezone=True))
    op.alter_column('businesses', 'created_at', type_=sa.DateTime(timezone=True))
    op.alter_column('businesses', 'updated_at', type_=sa.DateTime(timezone=True))

def downgrade():
    op.alter_column('businesses', 'trial_ends_at', type_=sa.DateTime(timezone=False))
    op.alter_column('businesses', 'subscription_expires_at', type_=sa.DateTime(timezone=False))
    op.alter_column('businesses', 'created_at', type_=sa.DateTime(timezone=False))
    op.alter_column('businesses', 'updated_at', type_=sa.DateTime(timezone=False))
