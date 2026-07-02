"""widen message media_url to Text

Revision ID: b8e91f4a2c73
Revises: PASTE_YOUR_CURRENT_HEAD_HERE
Create Date: 2026-07-02 00:00:00.000000

Widens messages.media_url from VARCHAR(500) to TEXT so it can safely
hold long values (e.g. a data:image/...;base64,... fallback URI when
Cloudinary upload fails) without silent truncation or insert errors.
"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = "b8e91f4a2c73"
down_revision = "f9d34519bbc6"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.alter_column(
        "messages",
        "media_url",
        existing_type=sa.String(length=500),
        type_=sa.Text(),
        existing_nullable=True,
    )


def downgrade() -> None:
    op.alter_column(
        "messages",
        "media_url",
        existing_type=sa.Text(),
        type_=sa.String(length=500),
        existing_nullable=True,
    )