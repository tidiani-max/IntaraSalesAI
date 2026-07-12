"""fix coupons/coupon_redemptions id columns to UUID to match models

Revision ID: f4a1c9d3b256
Revises: b347dec7c25a
Create Date: 2026-07-12

The original 1f462d7b174c migration created coupons.id and
coupon_redemptions.id as plain Integer, but the Coupon and
CouponRedemption models have always expected UUID. This was never
caught because coupon_redemptions was empty and coupons only ever had
1 row, so no INSERT ever failed until now (asyncpg.DatatypeMismatchError).

Safe to run: coupon_redemptions has 0 rows (recreated fresh below).
coupons has at most a handful of rows (converted in place, id values
are simply replaced with new UUIDs since nothing references the old
integer ids from outside this migration).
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

    # coupon_redemptions is empty — simplest and safest to drop and
    # recreate it with the correct UUID schema rather than convert types.
    op.execute("DROP TABLE IF EXISTS coupon_redemptions")

    # Make sure gen_random_uuid() is available regardless of PG version.
    conn.execute(sa.text("CREATE EXTENSION IF NOT EXISTS pgcrypto"))

    # --- Convert coupons.id from integer -> uuid ---------------------------
    op.execute("ALTER TABLE coupons ADD COLUMN new_id UUID")
    op.execute("UPDATE coupons SET new_id = gen_random_uuid()")
    op.execute("ALTER TABLE coupons ALTER COLUMN new_id SET NOT NULL")

    # --- Repoint promotions.coupon_id at the new UUIDs before we drop the
    #     old integer id column it currently references ---------------------
    op.execute("ALTER TABLE promotions ADD COLUMN new_coupon_id UUID")
    op.execute(
        "UPDATE promotions p SET new_coupon_id = c.new_id "
        "FROM coupons c WHERE p.coupon_id = c.id"
    )
    op.execute(
        "ALTER TABLE promotions DROP CONSTRAINT IF EXISTS promotions_coupon_id_fkey"
    )
    op.execute("ALTER TABLE promotions DROP COLUMN coupon_id")
    op.execute("ALTER TABLE promotions RENAME COLUMN new_coupon_id TO coupon_id")
    op.execute(
        "ALTER TABLE promotions ADD CONSTRAINT promotions_coupon_id_fkey "
        "FOREIGN KEY (coupon_id) REFERENCES coupons(id)"
    )

    # --- Finish swapping coupons.id itself ----------------------------------
    # Dropping the column also drops the primary key constraint that was
    # solely defined on it.
    op.execute("ALTER TABLE coupons DROP COLUMN id")
    op.execute("ALTER TABLE coupons RENAME COLUMN new_id TO id")
    op.execute("ALTER TABLE coupons ADD PRIMARY KEY (id)")
    op.execute("DROP SEQUENCE IF EXISTS coupons_id_seq")

    # --- Recreate coupon_redemptions matching the model exactly ------------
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
    # Best-effort only — original integer id values are not recoverable
    # since this upgrade replaced them. Provided so `alembic downgrade`
    # doesn't error out, not to restore exact prior state.
    op.execute("DROP TABLE IF EXISTS coupon_redemptions")
    op.execute(
        "ALTER TABLE promotions DROP CONSTRAINT IF EXISTS promotions_coupon_id_fkey"
    )
    op.execute("ALTER TABLE promotions ALTER COLUMN coupon_id TYPE INTEGER USING NULL")
    op.execute("ALTER TABLE coupons ALTER COLUMN id TYPE INTEGER USING NULL")