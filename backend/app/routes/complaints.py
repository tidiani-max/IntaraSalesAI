"""
app/routes/complaints.py
List + resolve customer complaints from the dashboard.

Mirrors app/routes/documents.py's verify pattern (PATCH to update status),
but complaints get their own list endpoint since they're meant to be
reviewed as a flat queue across all customers, not only inside a single
conversation's tab.

Remember to register this in app/main.py:
    from app.routes import complaints
    app.include_router(complaints.router)
"""
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from typing import List, Optional
from datetime import datetime
import uuid

from app.database import get_db
from app.models.complaint import Complaint, ComplaintStatus
from app.models.business import Business
from app.schemas.complaint import ComplaintResponse, ComplaintUpdateRequest
from app.dependencies import get_current_business

router = APIRouter(prefix="/complaints", tags=["Complaints"])


def _serialize(c: Complaint) -> ComplaintResponse:
    base = ComplaintResponse.model_validate(c)
    base.customer_name  = c.customer.display_name  if c.customer else None
    base.customer_phone = c.customer.whatsapp_phone if c.customer else None
    return base


@router.get("/", response_model=List[ComplaintResponse])
async def list_complaints(
    status: Optional[ComplaintStatus] = Query(None),
    business: Business = Depends(get_current_business),
    db: AsyncSession = Depends(get_db),
):
    """List complaints for this business, newest first. Optionally filter by status."""
    filters = [Complaint.business_id == business.id]
    if status is not None:
        filters.append(Complaint.status == status)

    result = await db.execute(
        select(Complaint)
        .where(*filters)
        .options(selectinload(Complaint.customer))
        .order_by(Complaint.created_at.desc())
    )
    return [_serialize(c) for c in result.scalars().all()]


@router.get("/{complaint_id}", response_model=ComplaintResponse)
async def get_complaint(
    complaint_id: uuid.UUID,
    business: Business = Depends(get_current_business),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Complaint)
        .where(Complaint.id == complaint_id, Complaint.business_id == business.id)
        .options(selectinload(Complaint.customer))
    )
    complaint = result.scalar_one_or_none()
    if not complaint:
        raise HTTPException(status_code=404, detail="Complaint not found")
    return _serialize(complaint)


@router.patch("/{complaint_id}", response_model=ComplaintResponse)
async def update_complaint(
    complaint_id: uuid.UUID,
    data: ComplaintUpdateRequest,
    business: Business = Depends(get_current_business),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Complaint)
        .where(Complaint.id == complaint_id, Complaint.business_id == business.id)
        .options(selectinload(Complaint.customer))
    )
    complaint = result.scalar_one_or_none()
    if not complaint:
        raise HTTPException(status_code=404, detail="Complaint not found")

    if data.status is not None:
        complaint.status = data.status
        if data.status in (ComplaintStatus.RESOLVED, ComplaintStatus.DISMISSED):
            complaint.resolved_by = business.name
            complaint.resolved_at = datetime.utcnow()
    if data.resolution_notes is not None:
        complaint.resolution_notes = data.resolution_notes

    complaint.updated_at = datetime.utcnow()
    await db.commit()
    await db.refresh(complaint)
    return _serialize(complaint)