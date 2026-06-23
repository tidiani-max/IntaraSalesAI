"""
backend/app/routes/table_bookings.py
Intara Sales AI — v2

Table booking endpoints for FnB businesses.
Mirrors appointment pattern but without payment fields.

Endpoints:
  - GET /table-bookings/ — list all bookings (filterable by status)
  - POST /table-bookings/ — create new booking
  - GET /table-bookings/{id} — get one booking
  - PATCH /table-bookings/{id} — update booking
  - POST /table-bookings/{id}/confirm — confirm booking + send WhatsApp
  - POST /table-bookings/{id}/done — mark as done
  - POST /table-bookings/{id}/cancel — cancel + send WhatsApp
"""
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from typing import Optional
import uuid
from datetime import datetime

from app.database import get_db
from app.models.business import Business
from app.models.customer import Customer
from app.models.table_booking import TableBooking, TableBookingStatus
from app.schemas.table_booking import (
    TableBookingResponse, TableBookingCreate, TableBookingUpdate, TableBookingCancel,
)
from app.dependencies import get_current_business
from app.services.whatsapp_service import WhatsAppService

router = APIRouter(prefix="/table-bookings", tags=["Table Bookings"])


# ── Helpers ────────────────────────────────────────────────────────────────────

def _get_or_404(result) -> TableBooking:
    booking = result.scalar_one_or_none()
    if not booking:
        raise HTTPException(status_code=404, detail="Table booking not found")
    return booking


async def _fetch(db: AsyncSession, booking_id: str, business_id) -> TableBooking:
    result = await db.execute(
        select(TableBooking).where(
            TableBooking.id == uuid.UUID(booking_id),
            TableBooking.business_id == business_id,
        )
    )
    return _get_or_404(result)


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


def _confirm_reservation_message(booking: TableBooking, business_name: str) -> str:
    """WhatsApp confirmation message for table booking"""
    name = booking.customer_name or "Pelanggan"
    date_str = booking.reservation_date.strftime("%A, %d %B")
    time_str = booking.reservation_time
    party = booking.party_size

    return (
        f"✅ Halo {name}!\n\n"
        f"Reservasi meja untuk {party} orang pada:\n"
        f"📅 {date_str}\n"
        f"🕐 Pukul {time_str}\n\n"
        f"telah dikonfirmasi. Mohon hadir tepat waktu.\n\n"
        f"Sampai jumpa! 😊\n— {business_name}"
    )


def _cancel_reservation_message(booking: TableBooking, business_name: str, reason: Optional[str]) -> str:
    """WhatsApp cancellation message for table booking"""
    name = booking.customer_name or "Pelanggan"
    msg = (
        f"❌ Halo {name},\n\n"
        f"Reservasi meja Anda untuk {booking.party_size} orang telah dibatalkan."
    )
    if reason:
        msg += f"\nAlasan: {reason}"
    msg += f"\n\nHubungi kami untuk informasi lebih lanjut.\n— {business_name}"
    return msg


# ══════════════════════════════════════════════════════════════════════════════
# ENDPOINTS
# ══════════════════════════════════════════════════════════════════════════════

# ── List ──────────────────────────────────────────────────────────────────────
@router.get("/", response_model=list[TableBookingResponse])
async def list_bookings(
    status: Optional[str] = Query(None),
    business: Business = Depends(get_current_business),
    db: AsyncSession = Depends(get_db),
):
    """List all table bookings for the current business, optionally filtered by status."""
    query = select(TableBooking).where(TableBooking.business_id == business.id)
    if status:
        try:
            query = query.where(TableBooking.status == TableBookingStatus(status))
        except ValueError:
            raise HTTPException(status_code=400, detail=f"Invalid status: {status}")
    query = query.order_by(TableBooking.created_at.desc())
    result = await db.execute(query)
    return result.scalars().all()


# ── Create ────────────────────────────────────────────────────────────────────
@router.post("/", response_model=TableBookingResponse, status_code=201)
async def create_booking(
    data: TableBookingCreate,
    business: Business = Depends(get_current_business),
    db: AsyncSession = Depends(get_db),
):
    """
    Create a new table booking from the dashboard.
    Typically used when a customer calls in or the staff manually enters the reservation.
    Customer record is looked up by phone; created if not found.
    """
    customer = await _get_or_create_customer(
        db, business.id,
        phone=data.customer_phone,
        display_name=data.customer_name,
    )

    booking = TableBooking(
        id=uuid.uuid4(),
        business_id=business.id,
        customer_id=customer.id,
        customer_name=data.customer_name,
        customer_phone=_normalize_phone(data.customer_phone),
        party_size=data.party_size,
        reservation_date=data.reservation_date,
        reservation_time=data.reservation_time,
        status=TableBookingStatus.PENDING,
        notes=data.notes,
        staff_notes=data.staff_notes,
        created_at=datetime.utcnow(),
        updated_at=datetime.utcnow(),
    )
    db.add(booking)
    await db.commit()
    await db.refresh(booking)
    return booking


# ── Get one ───────────────────────────────────────────────────────────────────
@router.get("/{booking_id}", response_model=TableBookingResponse)
async def get_booking(
    booking_id: str,
    business: Business = Depends(get_current_business),
    db: AsyncSession = Depends(get_db),
):
    """Get a specific table booking by ID."""
    return await _fetch(db, booking_id, business.id)


# ── Update ────────────────────────────────────────────────────────────────────
@router.patch("/{booking_id}", response_model=TableBookingResponse)
async def update_booking(
    booking_id: str,
    data: TableBookingUpdate,
    business: Business = Depends(get_current_business),
    db: AsyncSession = Depends(get_db),
):
    """Update a table booking (partial update)."""
    booking = await _fetch(db, booking_id, business.id)
    for field, value in data.model_dump(exclude_none=True).items():
        setattr(booking, field, value)
    await db.commit()
    await db.refresh(booking)
    return booking


# ── Confirm Booking ───────────────────────────────────────────────────────────
@router.post("/{booking_id}/confirm", response_model=TableBookingResponse)
async def confirm_booking(
    booking_id: str,
    business: Business = Depends(get_current_business),
    db: AsyncSession = Depends(get_db),
):
    """
    Confirm a table booking and send WhatsApp confirmation to customer.
    """
    booking = await _fetch(db, booking_id, business.id)

    if booking.status != TableBookingStatus.PENDING:
        raise HTTPException(status_code=400, detail="Only pending bookings can be confirmed")

    booking.status = TableBookingStatus.CONFIRMED
    await db.commit()
    await db.refresh(booking)

    if booking.customer_phone and business.evolution_instance_id:
        try:
            wa = WhatsAppService(business.evolution_instance_id)
            await wa.send_text(booking.customer_phone, _confirm_reservation_message(booking, business.name))
        except Exception:
            pass

    return booking


# ── Mark done ─────────────────────────────────────────────────────────────────
@router.post("/{booking_id}/done", response_model=TableBookingResponse)
async def mark_done(
    booking_id: str,
    business: Business = Depends(get_current_business),
    db: AsyncSession = Depends(get_db),
):
    """Mark a table booking as completed."""
    booking = await _fetch(db, booking_id, business.id)
    if booking.status != TableBookingStatus.CONFIRMED:
        raise HTTPException(status_code=400, detail="Only confirmed bookings can be marked as done")
    booking.status = TableBookingStatus.DONE
    await db.commit()
    await db.refresh(booking)
    return booking


# ── Cancel ────────────────────────────────────────────────────────────────────
@router.post("/{booking_id}/cancel", response_model=TableBookingResponse)
async def cancel_booking(
    booking_id: str,
    data: TableBookingCancel,
    business: Business = Depends(get_current_business),
    db: AsyncSession = Depends(get_db),
):
    """
    Cancel a table booking and send WhatsApp cancellation message to customer.
    """
    booking = await _fetch(db, booking_id, business.id)
    if booking.status in (TableBookingStatus.DONE, TableBookingStatus.CANCELLED):
        raise HTTPException(status_code=400, detail="This booking can no longer be cancelled")

    booking.status = TableBookingStatus.CANCELLED
    if data.reason:
        booking.notes = f"{booking.notes or ''}\n[Dibatalkan: {data.reason}]".strip()

    await db.commit()
    await db.refresh(booking)

    if booking.customer_phone and business.evolution_instance_id:
        try:
            wa = WhatsAppService(business.evolution_instance_id)
            await wa.send_text(booking.customer_phone, _cancel_reservation_message(booking, business.name, data.reason))
        except Exception:
            pass

    return booking