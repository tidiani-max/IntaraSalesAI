"""add payment_in_chat_override to businesses

Revision ID: b7c4e91fa203
Revises: 20250617_v3_escalation_audit
Create Date: 2026-06-20

Adds the nullable per-business override column used by
app/services/capabilities.py to let businesses whose type has a
BUSINESS_CHOICE payment policy (service_information, transport, health,
education, travel_packages) flip payment-in-chat on/off. null = use the
type default.
"""
from alembic import op
import sqlalchemy as sa


revision = "b7c4e91fa203"
down_revision = "20250617_v3_escalation_audit"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "businesses",
        sa.Column("payment_in_chat_override", sa.Boolean(), nullable=True),
    )


def downgrade() -> None:
    op.drop_column("businesses", "payment_in_chat_override")
