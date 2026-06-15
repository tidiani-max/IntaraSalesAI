"""
app/services/appointment_reminder_service.py
──────────────────────────────────────────────
Background loop that sends WhatsApp reminders for upcoming appointments.

Reminder windows (checked every CHECK_INTERVAL_SECONDS):
  - 24h before scheduled_at  (reminder_24h_sent)
  - 1h before scheduled_at   (reminder_1h_sent)

Only sent for:
  - status in (pending, confirmed)
  - customer_phone present
  - business.whatsapp_connected
  - business.reminders_enabled + the relevant 24h/1h toggle
"""
import asyncio
import logging
from datetime import datetime, timedelta

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from app.database import engine
from app.models.appointment import Appointment, AppointmentStatus, AppointmentType
from app.models.business import Business
from app.services.whatsapp_service import WhatsAppService

logger = logging.getLogger(__name__)

CHECK_INTERVAL_SECONDS = 5 * 60   # run every 5 minutes
WINDOW_MINUTES = 10               # tolerance window per check

_SessionLocal = async_sessionmaker(engine, expire_on_commit=False)


def _now() -> datetime:
    return datetime.utcnow()


def _build_reminder_message(appt: Appointment, business_name: str, when_label: str) -> str:
    name = appt.customer_name or "Pelanggan"
    scheduled_str = appt.scheduled_at.strftime("%A, %d %B pukul %H:%M") if appt.scheduled_at else ""
    kind = (
        "kunjungan Anda ke kantor kami"
        if appt.appointment_type == AppointmentType.WALK_IN
        else "janji temu Anda"
    )
    return (
        f"⏰ Halo {name}!\n\n"
        f"Pengingat: {kind} untuk *{appt.service_name}* "
        f"akan berlangsung {when_label}, yaitu pada *{scheduled_str}*.\n\n"
        f"Sampai jumpa! 😊\n— {business_name}"
    )


async def _process_window(db: AsyncSession, start: datetime, end: datetime, kind: str, when_label: str) -> None:
    sent_col = Appointment.reminder_24h_sent if kind == "24h" else Appointment.reminder_1h_sent
    toggle_col = Business.reminder_24h_enabled if kind == "24h" else Business.reminder_1h_enabled

    result = await db.execute(
        select(Appointment, Business)
        .join(Business, Appointment.business_id == Business.id)
        .where(
            Appointment.status.in_([AppointmentStatus.PENDING, AppointmentStatus.CONFIRMED]),
            Appointment.scheduled_at.isnot(None),
            Appointment.scheduled_at >= start,
            Appointment.scheduled_at < end,
            Appointment.customer_phone.isnot(None),
            sent_col == False,  # noqa: E712
            Business.whatsapp_connected == True,  # noqa: E712
            Business.reminders_enabled == True,  # noqa: E712
            toggle_col == True,  # noqa: E712
        )
    )
    rows = result.all()
    if not rows:
        return

    for appt, business in rows:
        try:
            wa = WhatsAppService(business.evolution_instance_id)
            msg = _build_reminder_message(appt, business.name, when_label)
            ok = await wa.send_text(appt.customer_phone, msg)
            if ok:
                if kind == "24h":
                    appt.reminder_24h_sent = True
                else:
                    appt.reminder_1h_sent = True
                logger.info(f"Reminder ({kind}) sent for appointment {appt.id} ({business.name})")
            else:
                logger.warning(f"Reminder ({kind}) send failed for appointment {appt.id}")
        except Exception as e:
            logger.error(f"Reminder ({kind}) error for appointment {appt.id}: {e}")

    await db.commit()


async def _run_once() -> None:
    now = _now()
    async with _SessionLocal() as db:
        # 24h window
        start_24h = now + timedelta(hours=24)
        await _process_window(db, start_24h, start_24h + timedelta(minutes=WINDOW_MINUTES), "24h", "besok")

        # 1h window
        start_1h = now + timedelta(hours=1)
        await _process_window(db, start_1h, start_1h + timedelta(minutes=WINDOW_MINUTES), "1h", "sekitar 1 jam lagi")


async def reminder_loop() -> None:
    """Runs forever — call as an asyncio background task from the app lifespan."""
    logger.info("Appointment reminder loop started")
    while True:
        try:
            await _run_once()
        except Exception as e:
            logger.error(f"Reminder loop error: {e}", exc_info=True)
        await asyncio.sleep(CHECK_INTERVAL_SECONDS)