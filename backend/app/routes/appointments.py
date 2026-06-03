"""
backend/app/routes/appointments.py

Full CRUD + workflow actions for appointments.
Used by: education, health, transport, real_estate, events, service_information.
"""
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from typing import Optional
import uuid

from app.database import get_db
from app.models.business import Business
from app.models.appointment import Appointment, AppointmentStatus
from app.schemas.appointment import AppointmentResponse, AppointmentUpdate, AppointmentCancel
from app.dependencies import get_current_business
from app.services.whatsapp_service import WhatsAppService
from app.config import settings

router = APIRouter(prefix="/appointments", tags=["Appointments"])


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


def _confirm_whatsapp_message(appt: Appointment, business_name: str) -> str:
    scheduled_str = (
        appt.scheduled_at.strftime("%A, %d %B pukul %H:%M")
        if appt.scheduled_at else "segera dikonfirmasi"
    )
    name = appt.customer_name or "Pelanggan"
    return (
        f"✅ Halo {name}!\n\n"
        f"Pendaftaran/janji Anda untuk *{appt.service_name}* telah dikonfirmasi"
        f"{f' pada *{scheduled_str}*' if appt.scheduled_at else ''}.\n\n"
        f"Sampai jumpa! 😊\n— {business_name}"
    )


def _cancel_whatsapp_message(appt: Appointment, business_name: str, reason: Optional[str]) -> str:
    name = appt.customer_name or "Pelanggan"
    msg = (
        f"❌ Halo {name},\n\n"
        f"Pendaftaran/janji Anda untuk *{appt.service_name}* telah dibatalkan."
    )
    if reason:
        msg += f"\nAlasan: {reason}"
    msg += f"\n\nHubungi kami untuk informasi lebih lanjut.\n— {business_name}"
    return msg


# ── List ──────────────────────────────────────────────────────────────────────
@router.get("/", response_model=list[AppointmentResponse])
async def list_appointments(
    status: Optional[str] = Query(None),
    business: Business = Depends(get_current_business),
    db: AsyncSession = Depends(get_db),
):
    query = select(Appointment).where(Appointment.business_id == business.id)
    if status:
        try:
            query = query.where(Appointment.status == AppointmentStatus(status))
        except ValueError:
            raise HTTPException(status_code=400, detail=f"Invalid status: {status}")
    query = query.order_by(Appointment.created_at.desc())
    result = await db.execute(query)
    return result.scalars().all()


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


# ── Confirm ───────────────────────────────────────────────────────────────────
@router.post("/{appt_id}/confirm", response_model=AppointmentResponse)
async def confirm_appointment(
    appt_id: str,
    business: Business = Depends(get_current_business),
    db: AsyncSession = Depends(get_db),
):
    appt = await _fetch(db, appt_id, business.id)

    if appt.status != AppointmentStatus.PENDING:
        raise HTTPException(
            status_code=400,
            detail="Only pending appointments can be confirmed"
        )

    appt.status = AppointmentStatus.CONFIRMED
    await db.commit()
    await db.refresh(appt)

    # Send WhatsApp confirmation to customer (Indonesian)
    if appt.customer_phone and business.evolution_instance_id:
        try:
            wa = WhatsAppService(business.evolution_instance_id)
            message = _confirm_whatsapp_message(appt, business.name)
            await wa.send_text(appt.customer_phone, message)
        except Exception:
            pass  # Don't block if WhatsApp fails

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
        raise HTTPException(
            status_code=400,
            detail="Only confirmed appointments can be marked as done"
        )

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
        raise HTTPException(
            status_code=400,
            detail="This appointment can no longer be cancelled"
        )

    appt.status = AppointmentStatus.CANCELLED
    if data.reason:
        appt.notes = f"{appt.notes or ''}\n[Dibatalkan: {data.reason}]".strip()

    await db.commit()
    await db.refresh(appt)

    # Notify customer (Indonesian)
    if appt.customer_phone and business.evolution_instance_id:
        try:
            wa = WhatsAppService(business.evolution_instance_id)
            message = _cancel_whatsapp_message(appt, business.name, data.reason)
            await wa.send_text(appt.customer_phone, message)
        except Exception:
            pass

    return appt