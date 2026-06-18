"""Add coupon system

Revision ID: add_coupon_system
Revises: [FIND_YOUR_LAST_MIGRATION_HERE]
Create Date: 2026-06-18 15:00:00.000000

"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision = 'add_coupon_system'
down_revision = "20250617_v3_escalation_audit"  # ← ADD THIS  # ← CHANGE THIS TO YOUR LAST MIGRATION ID
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Create enums
    coupontype = postgresql.ENUM('loyalty', 'referral', name='coupontype', create_type=False)
    coupontype.create(op.get_bind(), checkfirst=True)
    
    discounttype = postgresql.ENUM('amount', 'percentage', name='discounttype', create_type=False)
    discounttype.create(op.get_bind(), checkfirst=True)

    # Add column to businesses
    op.add_column('businesses', 
        sa.Column('coupons_enabled', sa.Boolean(), nullable=False, server_default='false')
    )

    # Create coupons table
    op.create_table(
        'coupons',
        sa.Column('id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('business_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('code', sa.String(50), nullable=False),
        sa.Column('coupon_type', sa.Enum('loyalty', 'referral', name='coupontype'), nullable=False),
        sa.Column('discount_type', sa.Enum('amount', 'percentage', name='discounttype'), nullable=False),
        sa.Column('discount_value', sa.Float(), nullable=False),
        sa.Column('minimum_purchase', sa.Float(), nullable=True),
        sa.Column('expiry_date', sa.DateTime(timezone=True), nullable=True),
        sa.Column('max_uses', sa.Integer(), nullable=True),
        sa.Column('times_used', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('referral_threshold', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.ForeignKeyConstraint(['business_id'], ['businesses.id'], ),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('business_id', 'code', name='uq_business_coupon_code'),
    )

    # Create coupon_redemptions table
    op.create_table(
        'coupon_redemptions',
        sa.Column('id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('coupon_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('customer_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('order_id', postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column('redeemed_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.ForeignKeyConstraint(['coupon_id'], ['coupons.id'], ),
        sa.ForeignKeyConstraint(['customer_id'], ['customers.id'], ),
        sa.ForeignKeyConstraint(['order_id'], ['orders.id'], ),
        sa.PrimaryKeyConstraint('id'),
    )

    # Add columns to promotions
    op.add_column('promotions',
        sa.Column('coupon_id', postgresql.UUID(as_uuid=True), nullable=True)
    )
    op.add_column('promotions',
        sa.Column('resulted_in_purchase', sa.Integer(), nullable=False, server_default='0')
    )
    op.add_column('promotions',
        sa.Column('customers_acquired', sa.Integer(), nullable=False, server_default='0')
    )

    # Create foreign key for coupon_id in promotions
    op.create_foreign_key(
        'fk_promotions_coupon_id',
        'promotions', 'coupons',
        ['coupon_id'], ['id'],
        ondelete='SET NULL'
    )


def downgrade() -> None:
    # Drop foreign key
    op.drop_constraint('fk_promotions_coupon_id', 'promotions', type_='foreignkey')

    # Drop columns from promotions
    op.drop_column('promotions', 'customers_acquired')
    op.drop_column('promotions', 'resulted_in_purchase')
    op.drop_column('promotions', 'coupon_id')

    # Drop tables
    op.drop_table('coupon_redemptions')
    op.drop_table('coupons')

    # Drop column from businesses
    op.drop_column('businesses', 'coupons_enabled')

    # Drop enums
    op.execute('DROP TYPE IF EXISTS coupontype')
    op.execute('DROP TYPE IF EXISTS discounttype')