from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision  = "20250617_v3_escalation_audit"
down_revision = "f9d34519bbc6"
branch_labels = None
depends_on    = None

ENUM_VALUES = [
    "price_changed", "promotion_applied", "promotion_expired",
    "order_status_changed", "order_created", "payment_confirmed",
    "payment_screenshot_received", "escalation_triggered",
    "escalation_resolved", "human_takeover",
    "conversation_summarized", "field_updated",
]

def upgrade() -> None:
    op.add_column("businesses",
        sa.Column("owner_whatsapp_phone", sa.String(30), nullable=True))
    op.add_column("conversations",
        sa.Column("summary", sa.Text(), nullable=True))
    op.add_column("conversations",
        sa.Column("summary_message_count", sa.Integer(), nullable=False, server_default="0"))

    bind = op.get_bind()

    # Safe ENUM creation — CREATE TYPE IF NOT EXISTS is NOT valid PostgreSQL syntax
    existing = bind.execute(sa.text(
        "SELECT 1 FROM pg_type WHERE typname = 'auditeventtype'"
    )).fetchone()
    if not existing:
        bind.execute(sa.text(
            "CREATE TYPE auditeventtype AS ENUM ("
            + ", ".join(f"'{v}'" for v in ENUM_VALUES)
            + ")"
        ))

    op.create_table(
        "audit_logs",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True, nullable=False),
        sa.Column("business_id", postgresql.UUID(as_uuid=True),
            sa.ForeignKey("businesses.id", ondelete="CASCADE"), nullable=False, index=True),
        sa.Column("event_type", sa.String(50), nullable=False, index=True),
        sa.Column("entity_type",     sa.String(50),  nullable=False),
        sa.Column("entity_id",       sa.String(36),  nullable=True),
        sa.Column("old_value",       sa.Text(),      nullable=True),
        sa.Column("new_value",       sa.Text(),      nullable=True),
        sa.Column("description",     sa.Text(),      nullable=False),
        sa.Column("actor",           sa.String(100), nullable=False, server_default="system"),
        sa.Column("conversation_id", postgresql.UUID(as_uuid=True),
            sa.ForeignKey("conversations.id", ondelete="SET NULL"), nullable=True),
        sa.Column("extra_data",      sa.Text(),      nullable=True),
        sa.Column("created_at",      sa.DateTime(),  nullable=False,
            server_default=sa.func.now(), index=True),
    )

    bind.execute(sa.text(
        "ALTER TABLE audit_logs ALTER COLUMN event_type TYPE auditeventtype "
        "USING event_type::auditeventtype"
    ))

    op.create_index("ix_audit_logs_business_created", "audit_logs", ["business_id", "created_at"])
    op.create_index("ix_audit_logs_entity", "audit_logs", ["entity_type", "entity_id"])


def downgrade() -> None:
    op.drop_index("ix_audit_logs_entity",           table_name="audit_logs")
    op.drop_index("ix_audit_logs_business_created", table_name="audit_logs")
    op.drop_table("audit_logs")
    op.get_bind().execute(sa.text("DROP TYPE IF EXISTS auditeventtype"))
    op.drop_column("conversations", "summary_message_count")
    op.drop_column("conversations", "summary")
    op.drop_column("businesses",    "owner_whatsapp_phone")
