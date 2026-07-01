"""sync schema with models

Revision ID: a1b2c3d4e5f6
Revises: 6839fd1cbf7c
Create Date: 2026-06-15 13:00:00.000000

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision: str = 'a1b2c3d4e5f6'
down_revision: Union[str, None] = '6839fd1cbf7c'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    conn = op.get_bind()

    # Check existing enum types
    existing_types = {row[0] for row in conn.execute(sa.text(
        "SELECT typname FROM pg_type WHERE typcategory='E'"
    ))}

    if 'appointmenttype' not in existing_types:
        conn.execute(sa.text("CREATE TYPE appointmenttype AS ENUM ('whatsapp', 'walk_in')"))
    if 'paymentstatus' not in existing_types:
        conn.execute(sa.text("CREATE TYPE paymentstatus AS ENUM ('pending', 'screenshot_received', 'paid', 'free', 'cod')"))
    if 'documenttype' not in existing_types:
        conn.execute(sa.text("CREATE TYPE documenttype AS ENUM ('passport', 'ktp', 'bpjs', 'kartu_keluarga', 'dp_receipt', 'full_receipt', 'vaccination', 'other')"))

    # Check existing columns in appointments
    appt_cols = {row[0] for row in conn.execute(sa.text(
        "SELECT column_name FROM information_schema.columns WHERE table_name='appointments'"
    ))}

    if 'appointment_type' not in appt_cols:
        conn.execute(sa.text("ALTER TABLE appointments ADD COLUMN appointment_type appointmenttype NOT NULL DEFAULT 'whatsapp'"))
    if 'payment_amount' not in appt_cols:
        conn.execute(sa.text("ALTER TABLE appointments ADD COLUMN payment_amount NUMERIC(12,2)"))
    if 'payment_method' not in appt_cols:
        conn.execute(sa.text("ALTER TABLE appointments ADD COLUMN payment_method VARCHAR(50)"))
    if 'payment_status' not in appt_cols:
        conn.execute(sa.text("ALTER TABLE appointments ADD COLUMN payment_status paymentstatus NOT NULL DEFAULT 'pending'"))
    if 'payment_screenshot_url' not in appt_cols:
        conn.execute(sa.text("ALTER TABLE appointments ADD COLUMN payment_screenshot_url TEXT"))
    if 'payment_confirmed_at' not in appt_cols:
        conn.execute(sa.text("ALTER TABLE appointments ADD COLUMN payment_confirmed_at TIMESTAMP"))
    if 'staff_notes' not in appt_cols:
        conn.execute(sa.text("ALTER TABLE appointments ADD COLUMN staff_notes TEXT"))
    if 'reminder_24h_sent' not in appt_cols:
        conn.execute(sa.text("ALTER TABLE appointments ADD COLUMN reminder_24h_sent BOOLEAN NOT NULL DEFAULT false"))
    if 'reminder_1h_sent' not in appt_cols:
        conn.execute(sa.text("ALTER TABLE appointments ADD COLUMN reminder_1h_sent BOOLEAN NOT NULL DEFAULT false"))

    # Check existing columns in businesses
    biz_cols = {row[0] for row in conn.execute(sa.text(
        "SELECT column_name FROM information_schema.columns WHERE table_name='businesses'"
    ))}

    if 'accept_cod' not in biz_cols:
        conn.execute(sa.text("ALTER TABLE businesses ADD COLUMN accept_cod BOOLEAN NOT NULL DEFAULT false"))
    if 'subscription_status' not in biz_cols:
        conn.execute(sa.text("ALTER TABLE businesses ADD COLUMN subscription_status VARCHAR(50)"))
    if 'reminders_enabled' not in biz_cols:
        conn.execute(sa.text("ALTER TABLE businesses ADD COLUMN reminders_enabled BOOLEAN NOT NULL DEFAULT true"))
    if 'reminder_24h_enabled' not in biz_cols:
        conn.execute(sa.text("ALTER TABLE businesses ADD COLUMN reminder_24h_enabled BOOLEAN NOT NULL DEFAULT true"))
    if 'reminder_1h_enabled' not in biz_cols:
        conn.execute(sa.text("ALTER TABLE businesses ADD COLUMN reminder_1h_enabled BOOLEAN NOT NULL DEFAULT true"))
    if 'trial_ends_at' not in biz_cols:
        conn.execute(sa.text("ALTER TABLE businesses ADD COLUMN trial_ends_at TIMESTAMP"))
    if 'subscription_expires_at' not in biz_cols:
        conn.execute(sa.text("ALTER TABLE businesses ADD COLUMN subscription_expires_at TIMESTAMP"))
    if 'midtrans_order_id' not in biz_cols:
        conn.execute(sa.text("ALTER TABLE businesses ADD COLUMN midtrans_order_id VARCHAR(255)"))

    # Check existing tables
    tables = {row[0] for row in conn.execute(sa.text(
        "SELECT tablename FROM pg_tables WHERE schemaname='public'"
    ))}

    if 'password_resets' not in tables:
        conn.execute(sa.text("""
            CREATE TABLE password_resets (
                id VARCHAR(36) PRIMARY KEY,
                business_id UUID NOT NULL REFERENCES businesses(id),
                phone_number VARCHAR(20) NOT NULL,
                otp_code VARCHAR(6) NOT NULL,
                otp_verified BOOLEAN NOT NULL DEFAULT false,
                created_at TIMESTAMP NOT NULL,
                expires_at TIMESTAMP NOT NULL,
                verified_at TIMESTAMP,
                verification_attempts INTEGER NOT NULL DEFAULT 0,
                is_completed BOOLEAN NOT NULL DEFAULT false,
                completed_at TIMESTAMP
            )
        """))

    if 'customer_documents' not in tables:
        conn.execute(sa.text("""
            CREATE TABLE customer_documents (
                id UUID PRIMARY KEY,
                business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
                customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
                conversation_id UUID REFERENCES conversations(id) ON DELETE SET NULL,
                order_id UUID REFERENCES orders(id) ON DELETE SET NULL,
                document_type documenttype NOT NULL,
                file_url TEXT NOT NULL,
                whatsapp_media_id VARCHAR(255),
                is_verified BOOLEAN NOT NULL DEFAULT false,
                verified_by VARCHAR(255),
                verified_at TIMESTAMP,
                reject_reason TEXT,
                notes TEXT,
                created_at TIMESTAMP NOT NULL,
                updated_at TIMESTAMP NOT NULL
            )
        """))
        conn.execute(sa.text("CREATE INDEX ix_customer_documents_business_id ON customer_documents(business_id)"))
        conn.execute(sa.text("CREATE INDEX ix_customer_documents_customer_id ON customer_documents(customer_id)"))
        conn.execute(sa.text("CREATE INDEX ix_customer_documents_conversation_id ON customer_documents(conversation_id)"))
        conn.execute(sa.text("CREATE INDEX ix_customer_documents_order_id ON customer_documents(order_id)"))


def downgrade() -> None:
    conn = op.get_bind()
    conn.execute(sa.text("DROP TABLE IF EXISTS customer_documents"))
    conn.execute(sa.text("DROP TABLE IF EXISTS password_resets"))
    conn.execute(sa.text("DROP TYPE IF EXISTS documenttype"))
    conn.execute(sa.text("DROP TYPE IF EXISTS paymentstatus"))
    conn.execute(sa.text("DROP TYPE IF EXISTS appointmenttype"))
