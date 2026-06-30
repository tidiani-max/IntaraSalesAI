"""sync coupons table with Coupon model

Revision ID: c8d4e6a91b22
Revises: f2a8c9b1d3e6
Create Date: 2026-06-30
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = 'c8d4e6a91b22'
down_revision: Union[str, None] = 'f2a8c9b1d3e6'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


coupontype_enum = postgresql.ENUM('loyalty', 'referral', name='coupontype')
discounttype_enum = postgresql.ENUM('amount', 'percentage', name='discounttype')


def upgrade() -> None:
    # Create the enum types in Postgres first
    coupontype_enum.create(op.get_bind(), checkfirst=True)
    discounttype_enum.create(op.get_bind(), checkfirst=True)

    # Add coupon_type as nullable first (existing rows have no value to backfill
    # with confidence), default everything existing to 'loyalty', then lock it down.
    op.add_column(
        'coupons',
        sa.Column('coupon_type', coupontype_enum, nullable=True),
    )
    op.execute("UPDATE coupons SET coupon_type = 'loyalty' WHERE coupon_type IS NULL")
    op.alter_column('coupons', 'coupon_type', nullable=False)

    # Convert discount_type from plain varchar to the real enum type
    op.execute(
        "ALTER TABLE coupons ALTER COLUMN discount_type TYPE discounttype "
        "USING discount_type::discounttype"
    )

    # New nullable columns
    op.add_column('coupons', sa.Column('minimum_purchase', sa.Float(), nullable=True))
    op.add_column('coupons', sa.Column('max_uses', sa.Integer(), nullable=True))
    op.add_column('coupons', sa.Column('referral_threshold', sa.Integer(), nullable=True))

    # times_used: model defaults to 0
    op.add_column('coupons', sa.Column('times_used', sa.Integer(), nullable=True, server_default='0'))
    op.execute("UPDATE coupons SET times_used = 0 WHERE times_used IS NULL")
    op.alter_column('coupons', 'times_used', nullable=False, server_default=None)

    # updated_at: backfill from created_at for existing rows
    op.add_column('coupons', sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True))
    op.execute("UPDATE coupons SET updated_at = created_at WHERE updated_at IS NULL")
    op.alter_column('coupons', 'updated_at', nullable=False)

    # Rename expires_at -> expiry_date to match the model
    op.alter_column('coupons', 'expires_at', new_column_name='expiry_date')


def downgrade() -> None:
    op.alter_column('coupons', 'expiry_date', new_column_name='expires_at')
    op.drop_column('coupons', 'updated_at')
    op.drop_column('coupons', 'times_used')
    op.drop_column('coupons', 'referral_threshold')
    op.drop_column('coupons', 'max_uses')
    op.drop_column('coupons', 'minimum_purchase')
    op.execute("ALTER TABLE coupons ALTER COLUMN discount_type TYPE VARCHAR")
    op.drop_column('coupons', 'coupon_type')
    discounttype_enum.drop(op.get_bind(), checkfirst=True)
    coupontype_enum.drop(op.get_bind(), checkfirst=True)