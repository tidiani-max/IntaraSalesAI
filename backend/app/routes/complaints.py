"""
app/routes/complaints.py
Complaint management API — enables customers to file issues and staff to track/resolve them
"""
import logging
import uuid
from datetime import datetime, timedelta
from typing import Optional, List

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from sqlalchemy.orm import selectinload

from app.database import get_db
from app.models.business import Business
from app.models.complaint import Complaint, ComplaintStatus, ComplaintType, ComplaintPriority
from app.models.customer import Customer
from app.models.conversation import Conversation
from app.models.order import Order
from app.models.appointment import Appointment
from app.schemas.complaint import (
    ComplaintCreate, ComplaintUpdate, ComplaintResponse, ComplaintListResponse,
    ComplaintAcknowledge, ComplaintResolve, ComplaintEscalate,
)
from app.dependencies import get_current_business
from app.services import whatsapp_service
from app.config import settings

router = APIRouter(prefix="/complaints", tags=["Complaints"])
logger = logging.getLogger(__name__)


# ── Helpers ────────────────────────────────────────────────────────────────────

async def _fetch_complaint(db: AsyncSession, complaint_id: uuid.UUID, business_id: uuid.UUID) -> Complaint:
    """Fetch a complaint or raise 404."""
    result = await db.execute(
        select(Complaint)
        .where(Complaint.id == complaint_id, Complaint.business_id == business_id)
        .options(
            selectinload(Complaint.customer),
            selectinload(Complaint.conversation),
            selectinload(Complaint.order),
            selectinload(Complaint.appointment),
        )
    )
    complaint = result.scalar_one_or_none()
    if not complaint:
        raise HTTPException(status_code=404, detail="Complaint not found")
    return complaint


def _days_open(complaint: Complaint) -> int:
    """Calculate days since complaint was opened."""
    delta = datetime.utcnow() - complaint.created_at
    return max(0, delta.days)


async def _send_acknowledgement_message(
    business: Business,
    customer: Customer,
    complaint: Complaint,
    custom_message: Optional[str] = None,
) -> None:
    """Send WhatsApp acknowledgement to customer."""
    if not customer.whatsapp_phone or not business.evolution_instance_id:
        return

    message = custom_message or (
        f"✅ Keluhan Anda tentang *{complaint.subject}* telah kami terima.\n\n"
        f"Tim kami akan segera menindaklanjuti dan menghubungi Anda dalam 24 jam.\n"
        f"Nomor referensi: *{complaint.id}*\n\n"
        f"Terima kasih atas masukan Anda. 🙏"
    )

    try:
        await whatsapp_service.send_text_message(
            phone_number_id=business.evolution_instance_id,
            access_token=settings.EVOLUTION_API_KEY,
            to=customer.whatsapp_phone,
            text=message,
        )
        logger.info(f"Acknowledgement sent for complaint {complaint.id}")
    except Exception as e:
        logger.error(f"Failed to send acknowledgement: {e}")


async def _send_resolution_message(
    business: Business,
    customer: Customer,
    complaint: Complaint,
) -> None:
    """Send WhatsApp resolution notification to customer."""
    if not customer.whatsapp_phone or not business.evolution_instance_id:
        return

    message = (
        f"✅ Keluhan Anda tentang *{complaint.subject}* telah diselesaikan.\n\n"
        f"Catatan resolusi:\n{complaint.resolution_notes}\n\n"
        f"Jika ada pertanyaan lebih lanjut, jangan ragu untuk menghubungi kami.\n"
        f"— {business.name}"
    )

    try:
        await whatsapp_service.send_text_message(
            phone_number_id=business.evolution_instance_id,
            access_token=settings.EVOLUTION_API_KEY,
            to=customer.whatsapp_phone,
            text=message,
        )
        logger.info(f"Resolution notification sent for complaint {complaint.id}")
    except Exception as e:
        logger.error(f"Failed to send resolution notification: {e}")


async def _send_escalation_alert(
    business: Business,
    complaint: Complaint,
    reason: Optional[str] = None,
) -> None:
    """Send WhatsApp alert to business owner about escalation."""
    if not business.owner_whatsapp_phone or not business.evolution_instance_id:
        return

    alert = (
        f"🚨 ESKALASI KELUHAN:\n\n"
        f"Jenis: {complaint.complaint_type.value}\n"
        f"Subjek: {complaint.subject}\n"
        f"Pelanggan: {complaint.customer_name}\n"
        f"Prioritas: {complaint.priority.value}\n"
    )
    if reason:
        alert += f"Alasan: {reason}\n"
    alert += f"\nNomor referensi: {complaint.id}\n"
    alert += f"Status: {complaint.status.value}"

    try:
        await whatsapp_service.send_text_message(
            phone_number_id=business.evolution_instance_id,
            access_token=settings.EVOLUTION_API_KEY,
            to=business.owner_whatsapp_phone,
            text=alert,
        )
        logger.info(f"Escalation alert sent for complaint {complaint.id}")
    except Exception as e:
        logger.error(f"Failed to send escalation alert: {e}")


# ═══════════════════════════════════════════════════════════════════════════════
# ENDPOINTS
# ═══════════════════════════════════════════════════════════════════════════════

@router.post("/", response_model=ComplaintResponse, status_code=201)
async def create_complaint(
    data: ComplaintCreate,
    business: Business = Depends(get_current_business),
    db: AsyncSession = Depends(get_db),
):
    """
    File a new complaint. Can be called by:
    - Authenticated customer (implicit customer_id from JWT)
    - Customer via WhatsApp (handled by message_processor)
    - Staff on behalf of customer
    """
    # Resolve customer via conversation or direct ID
    customer_id = None
    if data.conversation_id:
        result = await db.execute(
            select(Conversation).where(
                Conversation.id == data.conversation_id,
                Conversation.business_id == business.id,
            )
        )
        conv = result.scalar_one_or_none()
        if conv:
            customer_id = conv.customer_id

    if not customer_id:
        raise HTTPException(status_code=400, detail="No customer context — provide conversation_id or authenticate as customer")

    result = await db.execute(
        select(Customer).where(Customer.id == customer_id, Customer.business_id == business.id)
    )
    customer = result.scalar_one_or_none()
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")

    complaint = Complaint(
        id=uuid.uuid4(),
        business_id=business.id,
        customer_id=customer_id,
        conversation_id=data.conversation_id,
        order_id=data.order_id,
        appointment_id=data.appointment_id,
        complaint_type=data.complaint_type,
        subject=data.subject,
        description=data.description,
        priority=data.priority,
        customer_name=customer.display_name,
        customer_phone=customer.whatsapp_phone.split("@")[0] if customer.whatsapp_phone else None,
        customer_email=data.customer_email,
        created_at=datetime.utcnow(),
        updated_at=datetime.utcnow(),
    )
    db.add(complaint)
    await db.flush()

    # Auto-send acknowledgement
    await _send_acknowledgement_message(business, customer, complaint)

    await db.commit()
    await db.refresh(complaint)
    logger.info(f"Complaint {complaint.id} created by {customer.display_name}")
    return complaint


@router.get("/", response_model=List[ComplaintListResponse])
async def list_complaints(
    status: Optional[str] = Query(None),
    priority: Optional[str] = Query(None),
    complaint_type: Optional[str] = Query(None),
    days: Optional[int] = Query(None, description="Filter complaints opened in last N days"),
    business: Business = Depends(get_current_business),
    db: AsyncSession = Depends(get_db),
):
    """List complaints for this business with optional filters."""
    query = select(Complaint).where(Complaint.business_id == business.id)

    if status:
        try:
            query = query.where(Complaint.status == ComplaintStatus(status))
        except ValueError:
            raise HTTPException(status_code=400, detail=f"Invalid status: {status}")

    if priority:
        try:
            query = query.where(Complaint.priority == ComplaintPriority(priority))
        except ValueError:
            raise HTTPException(status_code=400, detail=f"Invalid priority: {priority}")

    if complaint_type:
        try:
            query = query.where(Complaint.complaint_type == ComplaintType(complaint_type))
        except ValueError:
            raise HTTPException(status_code=400, detail=f"Invalid complaint_type: {complaint_type}")

    if days:
        cutoff = datetime.utcnow() - timedelta(days=days)
        query = query.where(Complaint.created_at >= cutoff)

    query = query.order_by(Complaint.created_at.desc())
    result = await db.execute(query)
    complaints = result.scalars().all()

    # Enrich with days_open
    return [
        ComplaintListResponse(
            **{f.name: getattr(c, f.name) for f in ComplaintListResponse.model_fields.values() if f.name != "days_open"},
            days_open=_days_open(c),
        )
        for c in complaints
    ]


@router.get("/{complaint_id}", response_model=ComplaintResponse)
async def get_complaint(
    complaint_id: uuid.UUID,
    business: Business = Depends(get_current_business),
    db: AsyncSession = Depends(get_db),
):
    """Fetch a single complaint with full details."""
    complaint = await _fetch_complaint(db, complaint_id, business.id)
    return complaint


@router.patch("/{complaint_id}", response_model=ComplaintResponse)
async def update_complaint(
    complaint_id: uuid.UUID,
    data: ComplaintUpdate,
    business: Business = Depends(get_current_business),
    db: AsyncSession = Depends(get_db),
):
    """Update complaint status, priority, or notes."""
    complaint = await _fetch_complaint(db, complaint_id, business.id)

    if data.status:
        complaint.status = data.status
    if data.resolution_notes:
        complaint.resolution_notes = data.resolution_notes
    if data.priority:
        complaint.priority = data.priority

    complaint.updated_at = datetime.utcnow()
    await db.commit()
    await db.refresh(complaint)
    return complaint


@router.post("/{complaint_id}/acknowledge", response_model=ComplaintResponse)
async def acknowledge_complaint(
    complaint_id: uuid.UUID,
    data: ComplaintAcknowledge,
    business: Business = Depends(get_current_business),
    db: AsyncSession = Depends(get_db),
):
    """Mark complaint as acknowledged and notify customer."""
    complaint = await _fetch_complaint(db, complaint_id, business.id)

    if complaint.status == ComplaintStatus.ACKNOWLEDGED:
        raise HTTPException(status_code=400, detail="Complaint already acknowledged")

    complaint.status = ComplaintStatus.ACKNOWLEDGED
    complaint.updated_at = datetime.utcnow()

    # Fetch customer for notification
    result = await db.execute(select(Customer).where(Customer.id == complaint.customer_id))
    customer = result.scalar_one()

    await _send_acknowledgement_message(
        business, customer, complaint,
        custom_message=data.acknowledgement_message,
    )

    await db.commit()
    await db.refresh(complaint)
    logger.info(f"Complaint {complaint_id} acknowledged")
    return complaint


@router.post("/{complaint_id}/resolve", response_model=ComplaintResponse)
async def resolve_complaint(
    complaint_id: uuid.UUID,
    data: ComplaintResolve,
    business: Business = Depends(get_current_business),
    db: AsyncSession = Depends(get_db),
):
    """Resolve a complaint and optionally notify customer."""
    complaint = await _fetch_complaint(db, complaint_id, business.id)

    if complaint.status == ComplaintStatus.RESOLVED:
        raise HTTPException(status_code=400, detail="Complaint already resolved")

    complaint.status = ComplaintStatus.RESOLVED
    complaint.resolution_notes = data.resolution_notes
    complaint.resolved_at = datetime.utcnow()
    complaint.updated_at = datetime.utcnow()

    if data.notify_customer:
        result = await db.execute(select(Customer).where(Customer.id == complaint.customer_id))
        customer = result.scalar_one()
        await _send_resolution_message(business, customer, complaint)

    await db.commit()
    await db.refresh(complaint)
    logger.info(f"Complaint {complaint_id} resolved")
    return complaint


@router.post("/{complaint_id}/escalate", response_model=ComplaintResponse)
async def escalate_complaint(
    complaint_id: uuid.UUID,
    data: ComplaintEscalate,
    business: Business = Depends(get_current_business),
    db: AsyncSession = Depends(get_db),
):
    """Escalate complaint to business owner via WhatsApp."""
    complaint = await _fetch_complaint(db, complaint_id, business.id)

    if complaint.escalated_to_owner:
        raise HTTPException(status_code=400, detail="Complaint already escalated")

    complaint.escalated_to_owner = True
    complaint.escalated_at = datetime.utcnow()
    complaint.priority = ComplaintPriority.URGENT
    complaint.updated_at = datetime.utcnow()

    await _send_escalation_alert(business, complaint, reason=data.reason)

    await db.commit()
    await db.refresh(complaint)
    logger.info(f"Complaint {complaint_id} escalated to owner")
    return complaint


@router.get("/stats/summary", response_model=dict)
async def get_complaint_stats(
    business: Business = Depends(get_current_business),
    db: AsyncSession = Depends(get_db),
):
    """Get quick stats on complaints for this business."""
    result = await db.execute(
        select(
            func.count(Complaint.id),
            ComplaintStatus.OPEN,
            ComplaintStatus.ACKNOWLEDGED,
            ComplaintStatus.RESOLVING,
            ComplaintStatus.RESOLVED,
        )
        .where(Complaint.business_id == business.id)
        .group_by(Complaint.status)
    )

    counts = {
        "total": 0,
        "open": 0,
        "acknowledged": 0,
        "resolving": 0,
        "resolved": 0,
    }

    for row in result.all():
        if row[0]:
            if row[1] == ComplaintStatus.OPEN:
                counts["open"] = row[0]
            elif row[1] == ComplaintStatus.ACKNOWLEDGED:
                counts["acknowledged"] = row[0]
            elif row[1] == ComplaintStatus.RESOLVING:
                counts["resolving"] = row[0]
            elif row[1] == ComplaintStatus.RESOLVED:
                counts["resolved"] = row[0]

    counts["total"] = sum([v for k, v in counts.items() if k != "total"])
    return counts