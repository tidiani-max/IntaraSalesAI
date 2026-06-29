"""sync schema drift

Revision ID: 1f462d7b174c
Revises: 057f4a3a75c8
Create Date: 2026-06-29

"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import UUID

revision = '1f462d7b174c'
down_revision = '057f4a3a75c8'
branch_labels = None
depends_on = None

def upgrade():
    op.create_table('coupons',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('business_id', UUID(as_uuid=True), nullable=False),
        sa.Column('code', sa.String(), nullable=False),
        sa.Column('discount_type', sa.String(), nullable=True),
        sa.Column('discount_value', sa.Float(), nullable=True),
        sa.Column('is_active', sa.Boolean(), nullable=True),
        sa.Column('created_at', sa.DateTime(), nullable=True),
        sa.Column('expires_at', sa.DateTime(), nullable=True),
        sa.ForeignKeyConstraint(['business_id'], ['businesses.id']),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_table('coupon_redemptions',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('coupon_id', sa.Integer(), nullable=False),
        sa.Column('customer_id', sa.Integer(), nullable=True),
        sa.Column('redeemed_at', sa.DateTime(), nullable=True),
        sa.ForeignKeyConstraint(['coupon_id'], ['coupons.id']),
        sa.PrimaryKeyConstraint('id')
    )
    op.add_column('orders', sa.Column('tracking_company', sa.String(), nullable=True))
    op.add_column('orders', sa.Column('tracking_number', sa.String(), nullable=True))
    op.alter_column('orders', 'payment_screenshot_url', type_=sa.Text())
    op.add_column('promotions', sa.Column('coupon_id', sa.Integer(), nullable=True))
    op.add_column('promotions', sa.Column('resulted_in_purchase', sa.Boolean(), nullable=True))
    op.add_column('promotions', sa.Column('customers_acquired', sa.Integer(), nullable=True))
    op.create_foreign_key(None, 'promotions', 'coupons', ['coupon_id'], ['id'])

def downgrade():
    op.drop_column('promotions', 'customers_acquired')
    op.drop_column('promotions', 'resulted_in_purchase')
    op.drop_column('promotions', 'coupon_id')
    op.drop_column('orders', 'tracking_number')
    op.drop_column('orders', 'tracking_company')
    op.drop_table('coupon_redemptions')
    op.drop_table('coupons')
