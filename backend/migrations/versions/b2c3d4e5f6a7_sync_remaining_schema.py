"""sync remaining schema from local

Revision ID: b2c3d4e5f6a7
Revises: a1b2c3d4e5f6
Create Date: 2026-06-15 14:00:00.000000

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = 'b2c3d4e5f6a7'
down_revision: Union[str, None] = 'a1b2c3d4e5f6'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    conn = op.get_bind()

    # ── Add missing enum values ───────────────────────────────────────────
    conn.execute(sa.text("ALTER TYPE businesstype ADD VALUE IF NOT EXISTS 'travel_packages'"))
    conn.execute(sa.text("ALTER TYPE subscriptionstatus ADD VALUE IF NOT EXISTS 'trial'"))
    conn.execute(sa.text("ALTER TYPE subscriptionstatus ADD VALUE IF NOT EXISTS 'active'"))
    conn.execute(sa.text("ALTER TYPE subscriptionstatus ADD VALUE IF NOT EXISTS 'expired'"))
    conn.execute(sa.text("ALTER TYPE subscriptionstatus ADD VALUE IF NOT EXISTS 'suspended'"))
    conn.execute(sa.text("ALTER TYPE conversationstate ADD VALUE IF NOT EXISTS 'consultation'"))
    conn.execute(sa.text("ALTER TYPE conversationstate ADD VALUE IF NOT EXISTS 'package_selected'"))
    conn.execute(sa.text("ALTER TYPE conversationstate ADD VALUE IF NOT EXISTS 'registrant_info'"))
    conn.execute(sa.text("ALTER TYPE conversationstate ADD VALUE IF NOT EXISTS 'document_collection'"))
    conn.execute(sa.text("ALTER TYPE conversationstate ADD VALUE IF NOT EXISTS 'dp_pending'"))
    conn.execute(sa.text("ALTER TYPE conversationstate ADD VALUE IF NOT EXISTS 'dp_screenshot_received'"))
    conn.execute(sa.text("ALTER TYPE conversationstate ADD VALUE IF NOT EXISTS 'human_verification'"))
    conn.execute(sa.text("ALTER TYPE orderstatus ADD VALUE IF NOT EXISTS 'dp_paid'"))

    # ── Create missing subscriptionstatus enum if not exists ─────────────
    existing_types = {row[0] for row in conn.execute(sa.text(
        "SELECT typname FROM pg_type WHERE typcategory='E'"
    ))}
    if 'subscriptionstatus' not in existing_types:
        conn.execute(sa.text("CREATE TYPE subscriptionstatus AS ENUM ('trial','active','expired','suspended')"))

    # ── businesses: fix subscription_status column type ──────────────────
    # We added it as VARCHAR earlier, need to check and fix
    biz_cols = {row[0]: row[1] for row in conn.execute(sa.text(
        "SELECT column_name, data_type FROM information_schema.columns WHERE table_name='businesses'"
    ))}
    if biz_cols.get('subscription_status') == 'character varying':
        conn.execute(sa.text("ALTER TABLE businesses ALTER COLUMN subscription_status DROP DEFAULT"))
        conn.execute(sa.text("ALTER TABLE businesses ALTER COLUMN subscription_status TYPE subscriptionstatus USING subscription_status::subscriptionstatus"))
        conn.execute(sa.text("ALTER TABLE businesses ALTER COLUMN subscription_status SET NOT NULL"))
        conn.execute(sa.text("ALTER TABLE businesses ALTER COLUMN subscription_status SET DEFAULT 'trial'::subscriptionstatus"))

    # ── conversations: add missing columns ───────────────────────────────
    conv_cols = {row[0] for row in conn.execute(sa.text(
        "SELECT column_name FROM information_schema.columns WHERE table_name='conversations'"
    ))}
    if 'collected_data' not in conv_cols:
        conn.execute(sa.text("ALTER TABLE conversations ADD COLUMN collected_data TEXT"))

    # ── products: add missing columns ────────────────────────────────────
    prod_cols = {row[0] for row in conn.execute(sa.text(
        "SELECT column_name FROM information_schema.columns WHERE table_name='products'"
    ))}
    missing_product_cols = {
        'image_url': 'VARCHAR(500)',
        'departure_date': 'DATE',
        'return_date': 'DATE',
        'departure_city': 'VARCHAR(100)',
        'destination': 'VARCHAR(100)',
        'duration_days': 'INTEGER',
        'hotel_makkah': 'VARCHAR(255)',
        'hotel_makkah_rating': 'INTEGER',
        'hotel_madinah': 'VARCHAR(255)',
        'hotel_madinah_rating': 'INTEGER',
        'airline': 'VARCHAR(100)',
        'quota_total': 'INTEGER',
        'quota_remaining': 'INTEGER',
        'dp_minimum': 'NUMERIC(12,2)',
    }
    for col, coltype in missing_product_cols.items():
        if col not in prod_cols:
            conn.execute(sa.text(f"ALTER TABLE products ADD COLUMN {col} {coltype}"))

    # ── promotions: add missing columns ──────────────────────────────────
    promo_cols = {row[0] for row in conn.execute(sa.text(
        "SELECT column_name FROM information_schema.columns WHERE table_name='promotions'"
    ))}
    if 'image_url' not in promo_cols:
        conn.execute(sa.text("ALTER TABLE promotions ADD COLUMN image_url TEXT"))
    if 'video_url' not in promo_cols:
        conn.execute(sa.text("ALTER TABLE promotions ADD COLUMN video_url TEXT"))

    # ── orders: add missing columns ───────────────────────────────────────
    order_cols = {row[0] for row in conn.execute(sa.text(
        "SELECT column_name FROM information_schema.columns WHERE table_name='orders'"
    ))}
    missing_order_cols = {
        'customer_name': 'VARCHAR(255)',
        'customer_phone': 'VARCHAR(50)',
        'delivery_address': 'TEXT',
        'customer_language': "VARCHAR(20) DEFAULT 'indonesian'",
        'dp_amount': 'NUMERIC(12,2)',
        'dp_paid_at': 'TIMESTAMP',
        'dp_screenshot_url': 'TEXT',
        'remaining_balance': 'NUMERIC(12,2)',
        'full_payment_due_at': 'TIMESTAMP',
    }
    for col, coltype in missing_order_cols.items():
        if col not in order_cols:
            conn.execute(sa.text(f"ALTER TABLE orders ADD COLUMN {col} {coltype}"))


def downgrade() -> None:
    pass
