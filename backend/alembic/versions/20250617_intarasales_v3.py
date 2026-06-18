"""
backend/alembic/versions/20250617_intarasales_v3.py
IntaraSales.ai — Migration v3

Adds:
  1. businesses.owner_whatsapp_phone  (VARCHAR 30)
  2. conversations.summary            (TEXT)
  3. conversations.summary_message_count (INTEGER, default 0)
  4. audit_logs table                 (new)
  5. auditeventtype ENUM type

Run with:
    alembic upgrade head

Rollback:
    alembic downgrade -1
"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# ── Alembic identifiers ────────────────────────────────────────────────────────
revision  = "20250617_v3_escalation_audit"
down_revision = "f9d34519bbc6"   # Set to your current head before running
branch_labels = None
depends_on    = None


def upgrade() -> None:

    # ── 1. businesses.owner_whatsapp_phone ─────────────────────────────────
    op.add_column(
        "businesses",
        sa.Column("owner_whatsapp_phone", sa.String(30), nullable=True),
    )

    # ── 2. conversations.summary ───────────────────────────────────────────
    op.add_column(
        "conversations",
        sa.Column("summary", sa.Text(), nullable=True),
    )

    # ── 3. conversations.summary_message_count ─────────────────────────────
    op.add_column(
        "conversations",
        sa.Column(
            "summary_message_count",
            sa.Integer(),
            nullable=False,
            server_default="0",
        ),
    )

    # ── 4. auditeventtype ENUM ─────────────────────────────────────────────
    audit_event_type = postgresql.ENUM(
        "price_changed",
        "promotion_applied",
        "promotion_expired",
        "order_status_changed",
        "order_created",
        "payment_confirmed",
        "payment_screenshot_received",
        "escalation_triggered",
        "escalation_resolved",
        "human_takeover",
        "conversation_summarized",
        "field_updated",
        name="auditeventtype",
        create_type=True,
    )
    audit_event_type.create(op.get_bind(), checkfirst=True)

    # ── 5. audit_logs table ────────────────────────────────────────────────
    op.create_table(
        "audit_logs",
        sa.Column(
            "id",
            postgresql.UUID(as_uuid=True),
            primary_key=True,
            nullable=False,
        ),
        sa.Column(
            "business_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("businesses.id", ondelete="CASCADE"),
            nullable=False,
            index=True,
        ),
        sa.Column(
            "event_type",
            sa.Enum(
                "price_changed", "promotion_applied", "promotion_expired",
                "order_status_changed", "order_created", "payment_confirmed",
                "payment_screenshot_received", "escalation_triggered",
                "escalation_resolved", "human_takeover",
                "conversation_summarized", "field_updated",
                name="auditeventtype",
                create_type=False,   # already created above
            ),
            nullable=False,
            index=True,
        ),
        sa.Column("entity_type",     sa.String(50),  nullable=False),
        sa.Column("entity_id",       sa.String(36),  nullable=True),
        sa.Column("old_value",       sa.Text(),      nullable=True),
        sa.Column("new_value",       sa.Text(),      nullable=True),
        sa.Column("description",     sa.Text(),      nullable=False),
        sa.Column("actor",           sa.String(100), nullable=False, server_default="system"),
        sa.Column(
            "conversation_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("conversations.id", ondelete="SET NULL"),
            nullable=True,
        ),
        sa.Column("extra_data",       sa.Text(),      nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(),
            nullable=False,
            server_default=sa.func.now(),
            index=True,
        ),
    )

    # ── Index for fast per-business audit queries ──────────────────────────
    op.create_index(
        "ix_audit_logs_business_created",
        "audit_logs",
        ["business_id", "created_at"],
    )
    op.create_index(
        "ix_audit_logs_entity",
        "audit_logs",
        ["entity_type", "entity_id"],
    )


def downgrade() -> None:
    op.drop_index("ix_audit_logs_entity",           table_name="audit_logs")
    op.drop_index("ix_audit_logs_business_created", table_name="audit_logs")
    op.drop_table("audit_logs")

    # Drop ENUM
    audit_event_type = postgresql.ENUM(name="auditeventtype", create_type=False)
    audit_event_type.drop(op.get_bind(), checkfirst=True)

    op.drop_column("conversations", "summary_message_count")
    op.drop_column("conversations", "summary")
    op.drop_column("businesses",    "owner_whatsapp_phone")