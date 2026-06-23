"""
backend/app/routes/appointments.py
Intarasale.ai — v2

New vs v1:
  - POST / — create a walk-in appointment manually from the dashboard
      * Looks up or creates a Customer record by phone number
      * Sets appointment_type = walk_in (or whatever caller sends)
      * Sets payment_status = free if no amount, cod if method=cod, pending otherwise
      * Does NOT send a WhatsApp confirmation automatically (staff confirms manually)
  - GET /?type=walk_in|whatsapp — filter by appointment_type
  - All existing endpoints unchanged (confirm, confirm-payment, done, cancel, update)
"""
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from typing import Optional
import uuid
from datetime import datetime
from decimal import Decimal

from app.database import get_db
from app.models.business import Business
from app.models.customer import Customer
from app.models.appointment import Appointment, AppointmentStatus, PaymentStatus, AppointmentType
from app.schemas.appointment import (
    AppointmentResponse, AppointmentCreate, AppointmentUpdate,
    AppointmentCancel, AppointmentConfirmPayment,
)
from app.dependencies import get_current_business
from app.services.whatsapp_service import WhatsAppService

router = APIRouter(prefix="/appointments", tags=["Appointments"])


# ── Helpers ────────────────────────────────────────────────────────────────────

def _get_or_404(result) -> Appointment:
    appt = result.scalar_one_or_none()
    if not appt:
        raise HTTPException(status_code=404, detail="Appointment not found")
    return appt


async def _fetch(db: AsyncSession, appt_id: str, business_id) -> Appointment:
    result = await db.execute(
        select(Appointment).where(
            Appointment.id == uuid.UUID(appt_id),
            Appointment.business_id == business_id,
        )
    )
    return _get_or_404(result)


def _is_payment_cleared(appt: Appointment) -> bool:
    return appt.payment_status in (
        PaymentStatus.PAID,
        PaymentStatus.COD,
        PaymentStatus.FREE,
    )


def _normalize_phone(raw: str) -> str:
    """Strip spaces, dashes, leading + — store as bare digits."""
    digits = "".join(c for c in raw if c.isdigit())
    # Convert 08xx → 628xx for WhatsApp JID matching
    if digits.startswith("0"):
        digits = "62" + digits[1:]
    return digits


async def _get_or_create_customer(
    db: AsyncSession,
    business_id: uuid.UUID,
    phone: str,
    display_name: Optional[str] = None,
) -> Customer:
    """Look up Customer by bare phone. Create one if not found."""
    bare = _normalize_phone(phone)
    result = await db.execute(
        select(Customer)
        .where(
            Customer.business_id == business_id,
            Customer.whatsapp_phone.in_([bare, f"{bare}@s.whatsapp.net"]),
        )
        .limit(1)
    )
    customer = result.scalars().first()
    if not customer:
        customer = Customer(
            id=uuid.uuid4(),
            business_id=business_id,
            whatsapp_phone=f"{bare}@s.whatsapp.net",
            display_name=display_name,
            created_at=datetime.utcnow(),
            last_seen=datetime.utcnow(),
        )
        db.add(customer)
        await db.flush()
    return customer


def _payment_confirmed_message(appt: Appointment, business_name: str) -> str:
    name = appt.customer_name or "Pelanggan"
    amount_str = ""
    if appt.payment_amount and float(appt.payment_amount) > 0:
        amount_str = f" sebesar Rp {float(appt.payment_amount):,.0f}"
    return (
        f"✅ Halo {name}!\n\n"
        f"Pembayaran{amount_str} untuk {appt.service_name} telah kami konfirmasi.\n"
        f"Tim kami akan segera menghubungi Anda, Insya Allah.\n"
        f"— {business_name}"
    )


def _confirm_whatsapp_message(appt: Appointment, business_name: str) -> str:
    scheduled_str = (
        appt.scheduled_at.strftime("%A, %d %B pukul %H:%M")
        if appt.scheduled_at else "segera dikonfirmasi"
    )
    name = appt.customer_name or "Pelanggan"

    if appt.appointment_type == AppointmentType.WALK_IN:
        intro = (
            f"Kunjungan Anda ke kantor kami untuk *{appt.service_name}* "
            f"telah dikonfirmasi pada *{scheduled_str}*."
            if appt.scheduled_at
            else f"Kunjungan Anda ke kantor kami untuk *{appt.service_name}* telah dikonfirmasi."
        )
        extra = (
            "\n\nMohon hadir tepat waktu dan membawa dokumen yang diperlukan "
            "(paspor, KTP, BPJS)."
        )
    else:
        intro = (
            f"Pendaftaran Anda untuk *{appt.service_name}* telah dikonfirmasi"
            f"{f' pada *{scheduled_str}*' if appt.scheduled_at else ''}."
        )
        extra = ""

    payment_line = ""
    if appt.payment_status == PaymentStatus.COD:
        payment_line = "\nPembayaran: Bayar saat kunjungan ke kantor."
    elif appt.payment_status == PaymentStatus.PAID:
        payment_line = "\nPembayaran: ✅ Lunas"

    return (
        f"✅ Halo {name}!\n\n"
        f"{intro}"
        f"{payment_line}"
        f"{extra}\n\n"
        f"Sampai jumpa! 😊\n— {business_name}"
    )


def _cancel_whatsapp_message(appt: Appointment, business_name: str, reason: Optional[str]) -> str:
    name = appt.customer_name or "Pelanggan"
    kind = "kunjungan ke kantor" if appt.appointment_type == AppointmentType.WALK_IN else "pendaftaran"
    msg = (
        f"❌ Halo {name},\n\n"
        f"{kind.capitalize()} Anda untuk *{appt.service_name}* telah dibatalkan."
    )
    if reason:
        msg += f"\nAlasan: {reason}"
    msg += f"\n\nHubungi kami untuk informasi lebih lanjut.\n— {business_name}"
    return msg


# ══════════════════════════════════════════════════════════════════════════════
# ENDPOINTS
# ══════════════════════════════════════════════════════════════════════════════

# ── List ──────────────────────────────────────────────────────────────────────
@router.get("/", response_model=list[AppointmentResponse])
async def list_appointments(
    status: Optional[str] = Query(None),
    appointment_type: Optional[str] = Query(None, alias="type"),
    business: Business = Depends(get_current_business),
    db: AsyncSession = Depends(get_db),
):
    query = select(Appointment).where(Appointment.business_id == business.id)
    if status:
        try:
            query = query.where(Appointment.status == AppointmentStatus(status))
        except ValueError:
            raise HTTPException(status_code=400, detail=f"Invalid status: {status}")
    if appointment_type:
        try:
            query = query.where(Appointment.appointment_type == AppointmentType(appointment_type))
        except ValueError:
            raise HTTPException(status_code=400, detail=f"Invalid type: {appointment_type}")
    query = query.order_by(Appointment.created_at.desc())
    result = await db.execute(query)
    return result.scalars().all()


# ── Create (manual walk-in from dashboard) ────────────────────────────────────
@router.post("/", response_model=AppointmentResponse, status_code=201)
async def create_appointment(
    data: AppointmentCreate,
    business: Business = Depends(get_current_business),
    db: AsyncSession = Depends(get_db),
):
    """
    Create a walk-in appointment manually from the dashboard.
    Typically used when a customer calls in or walks into the office
    and wants to schedule a consultation.

    The customer record is looked up by phone; created if not found.
    Payment status is inferred from payment_method + payment_amount:
      - No amount or amount=0 → FREE
      - method="cod" → COD
      - Otherwise → PENDING (staff will confirm payment later)
    """
    customer = await _get_or_create_customer(
        db, business.id,
        phone=data.customer_phone,
        display_name=data.customer_name,
    )

    # Infer payment status
    has_amount = data.payment_amount and float(data.payment_amount) > 0
    if not has_amount:
        pay_status = PaymentStatus.FREE
    elif data.payment_method and data.payment_method.lower() == "cod":
        pay_status = PaymentStatus.COD
    else:
        pay_status = PaymentStatus.PENDING

    appt = Appointment(
        id=uuid.uuid4(),
        business_id=business.id,
        customer_id=customer.id,
        appointment_type=data.appointment_type,
        service_name=data.service_name,
        customer_name=data.customer_name,
        customer_phone=_normalize_phone(data.customer_phone),
        scheduled_at=data.scheduled_at,
        duration_minutes=data.duration_minutes,
        status=AppointmentStatus.PENDING,
        payment_amount=data.payment_amount,
        payment_method=data.payment_method,
        payment_status=pay_status,
        notes=data.notes,
        staff_notes=data.staff_notes,
        created_at=datetime.utcnow(),
        updated_at=datetime.utcnow(),
    )
    db.add(appt)
    await db.commit()
    await db.refresh(appt)
    return appt


# ── Get one ───────────────────────────────────────────────────────────────────
@router.get("/{appt_id}", response_model=AppointmentResponse)
async def get_appointment(
    appt_id: str,
    business: Business = Depends(get_current_business),
    db: AsyncSession = Depends(get_db),
):
    return await _fetch(db, appt_id, business.id)


# ── Update ────────────────────────────────────────────────────────────────────
@router.patch("/{appt_id}", response_model=AppointmentResponse)
async def update_appointment(
    appt_id: str,
    data: AppointmentUpdate,
    business: Business = Depends(get_current_business),
    db: AsyncSession = Depends(get_db),
):
    appt = await _fetch(db, appt_id, business.id)
    for field, value in data.model_dump(exclude_none=True).items():
        setattr(appt, field, value)
    await db.commit()
    await db.refresh(appt)
    return appt


# ── Confirm Payment ───────────────────────────────────────────────────────────
@router.post("/{appt_id}/confirm-payment", response_model=AppointmentResponse)
async def confirm_payment(
    appt_id: str,
    data: AppointmentConfirmPayment,
    business: Business = Depends(get_current_business),
    db: AsyncSession = Depends(get_db),
):
    appt = await _fetch(db, appt_id, business.id)

    if appt.payment_status == PaymentStatus.COD:
        raise HTTPException(status_code=400, detail="COD appointments do not require payment confirmation")
    if appt.payment_status == PaymentStatus.FREE:
        raise HTTPException(status_code=400, detail="This appointment has no payment required")
    if appt.payment_status == PaymentStatus.PAID:
        raise HTTPException(status_code=400, detail="Payment already confirmed")

    appt.payment_status = PaymentStatus.PAID
    appt.payment_confirmed_at = datetime.utcnow()
    if data.notes:
        appt.notes = f"{appt.notes or ''}\n[Pembayaran dikonfirmasi: {data.notes}]".strip()

    await db.commit()
    await db.refresh(appt)

    if appt.customer_phone and business.evolution_instance_id:
        try:
            wa = WhatsAppService(business.evolution_instance_id)
            await wa.send_text(appt.customer_phone, _payment_confirmed_message(appt, business.name))
        except Exception:
            pass

    return appt


# ── Confirm Booking ───────────────────────────────────────────────────────────
@router.post("/{appt_id}/confirm", response_model=AppointmentResponse)
async def confirm_appointment(
    appt_id: str,
    business: Business = Depends(get_current_business),
    db: AsyncSession = Depends(get_db),
):
    appt = await _fetch(db, appt_id, business.id)

    if appt.status != AppointmentStatus.PENDING:
        raise HTTPException(status_code=400, detail="Only pending appointments can be confirmed")

    if appt.payment_status == PaymentStatus.PENDING:
        raise HTTPException(
            status_code=400,
            detail="Pembayaran belum dikonfirmasi. Konfirmasi pembayaran pelanggan terlebih dahulu."
        )
    if appt.payment_status == PaymentStatus.SCREENSHOT_RECEIVED:
        raise HTTPException(
            status_code=400,
            detail="Screenshot diterima tapi belum diverifikasi. Klik 'Konfirmasi Pembayaran' terlebih dahulu."
        )

    appt.status = AppointmentStatus.CONFIRMED
    await db.commit()
    await db.refresh(appt)

    if appt.customer_phone and business.evolution_instance_id:
        try:
            wa = WhatsAppService(business.evolution_instance_id)
            await wa.send_text(appt.customer_phone, _confirm_whatsapp_message(appt, business.name))
        except Exception:
            pass

    return appt


# ── Mark done ─────────────────────────────────────────────────────────────────
@router.post("/{appt_id}/done", response_model=AppointmentResponse)
async def mark_done(
    appt_id: str,
    business: Business = Depends(get_current_business),
    db: AsyncSession = Depends(get_db),
):
    appt = await _fetch(db, appt_id, business.id)
    if appt.status != AppointmentStatus.CONFIRMED:
        raise HTTPException(status_code=400, detail="Only confirmed appointments can be marked as done")
    appt.status = AppointmentStatus.DONE
    await db.commit()
    await db.refresh(appt)
    return appt


# ── Cancel ────────────────────────────────────────────────────────────────────
@router.post("/{appt_id}/cancel", response_model=AppointmentResponse)
async def cancel_appointment(
    appt_id: str,
    data: AppointmentCancel,
    business: Business = Depends(get_current_business),
    db: AsyncSession = Depends(get_db),
):
    appt = await _fetch(db, appt_id, business.id)
    if appt.status in (AppointmentStatus.DONE, AppointmentStatus.CANCELLED):
        raise HTTPException(status_code=400, detail="This appointment can no longer be cancelled")

    appt.status = AppointmentStatus.CANCELLED
    if data.reason:
        appt.notes = f"{appt.notes or ''}\n[Dibatalkan: {data.reason}]".strip()

    await db.commit()
    await db.refresh(appt)

    if appt.customer_phone and business.evolution_instance_id:
        try:
            wa = WhatsAppService(business.evolution_instance_id)
            await wa.send_text(appt.customer_phone, _cancel_whatsapp_message(appt, business.name, data.reason))
        except Exception:
            pass

    return appt