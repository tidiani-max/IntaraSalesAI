"""fix coupons/coupon_redemptions id columns to UUID to match models

Revision ID: f4a1c9d3b256
Revises: b347dec7c25a
Create Date: 2026-07-12
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = 'f4a1c9d3b256'
down_revision: Union[str, None] = 'b347dec7c25a'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    conn = op.get_bind()
    conn.execute(sa.text("CREATE EXTENSION IF NOT EXISTS pgcrypto"))

    coupons_id_type = conn.execute(sa.text(
        "SELECT data_type FROM information_schema.columns "
        "WHERE table_name='coupons' AND column_name='id'"
    )).scalar()

    if coupons_id_type == 'integer':
        # Save old integer id -> new uuid mapping before we lose it
        conn.execute(sa.text("ALTER TABLE coupons ADD COLUMN new_id UUID"))
        conn.execute(sa.text("UPDATE coupons SET new_id = gen_random_uuid()"))
        conn.execute(sa.text("ALTER TABLE coupons ALTER COLUMN new_id SET NOT NULL"))

        conn.execute(sa.text("ALTER TABLE promotions ADD COLUMN new_coupon_id UUID"))
        conn.execute(sa.text(
            "UPDATE promotions p SET new_coupon_id = c.new_id "
            "FROM coupons c WHERE p.coupon_id = c.id"
        ))
        conn.execute(sa.text(
            "ALTER TABLE promotions DROP CONSTRAINT IF EXISTS promotions_coupon_id_fkey"
        ))
        conn.execute(sa.text("ALTER TABLE promotions DROP COLUMN coupon_id"))
        conn.execute(sa.text("ALTER TABLE promotions RENAME COLUMN new_coupon_id TO coupon_id"))

        conn.execute(sa.text("ALTER TABLE coupons DROP CONSTRAINT IF EXISTS coupons_pkey"))
        conn.execute(sa.text("ALTER TABLE coupons DROP COLUMN id"))
        conn.execute(sa.text("ALTER TABLE coupons RENAME COLUMN new_id TO id"))
        conn.execute(sa.text("ALTER TABLE coupons ADD PRIMARY KEY (id)"))
        conn.execute(sa.text("DROP SEQUENCE IF EXISTS coupons_id_seq"))

        conn.execute(sa.text(
            "ALTER TABLE promotions ADD CONSTRAINT promotions_coupon_id_fkey "
            "FOREIGN KEY (coupon_id) REFERENCES coupons(id) ON DELETE SET NULL"
        ))
    # else: already uuid, nothing to do here

    tables = {row[0] for row in conn.execute(sa.text(
        "SELECT tablename FROM pg_tables WHERE schemaname='public'"
    ))}
    if 'coupon_redemptions' in tables:
        redemptions_id_type = conn.execute(sa.text(
            "SELECT data_type FROM information_schema.columns "
            "WHERE table_name='coupon_redemptions' AND column_name='id'"
        )).scalar()
        if redemptions_id_type != 'uuid':
            conn.execute(sa.text("DROP TABLE coupon_redemptions"))

    tables = {row[0] for row in conn.execute(sa.text(
        "SELECT tablename FROM pg_tables WHERE schemaname='public'"
    ))}
    if 'coupon_redemptions' not in tables:
        op.create_table(
            "coupon_redemptions",
            sa.Column("id", sa.dialects.postgresql.UUID(as_uuid=True), primary_key=True),
            sa.Column("coupon_id", sa.dialects.postgresql.UUID(as_uuid=True), nullable=False),
            sa.Column("customer_id", sa.dialects.postgresql.UUID(as_uuid=True), nullable=False),
            sa.Column("order_id", sa.dialects.postgresql.UUID(as_uuid=True), nullable=True),
            sa.Column("redeemed_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
            sa.ForeignKeyConstraint(["coupon_id"], ["coupons.id"], ondelete="CASCADE"),
            sa.ForeignKeyConstraint(["customer_id"], ["customers.id"], ondelete="CASCADE"),
            sa.ForeignKeyConstraint(["order_id"], ["orders.id"], ondelete="SET NULL"),
        )


def downgrade() -> None:
    pass