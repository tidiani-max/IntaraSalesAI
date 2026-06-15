"""
backend/app/routes/documents.py
Verify or reject a CustomerDocument from the dashboard.
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from pydantic import BaseModel
from typing import Optional
from datetime import datetime
import uuid

from app.database import get_db
from app.models.customer_document import CustomerDocument
from app.models.business import Business
from app.dependencies import get_current_business

router = APIRouter(prefix="/documents", tags=["Documents"])


class DocumentVerifyRequest(BaseModel):
    is_verified:   Optional[bool] = None
    reject_reason: Optional[str]  = None
    notes:         Optional[str]  = None


@router.patch("/{doc_id}/verify")
async def verify_document(
    doc_id: uuid.UUID,
    data: DocumentVerifyRequest,
    business: Business = Depends(get_current_business),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(CustomerDocument).where(
            CustomerDocument.id == doc_id,
            CustomerDocument.business_id == business.id,
        )
    )
    doc = result.scalar_one_or_none()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")

    if data.is_verified is True:
        doc.is_verified   = True
        doc.verified_by   = business.name
        doc.verified_at   = datetime.utcnow()
        doc.reject_reason = None
    if data.reject_reason is not None:
        doc.reject_reason = data.reject_reason
        doc.is_verified   = False
    if data.notes is not None:
        doc.notes = data.notes

    doc.updated_at = datetime.utcnow()
    await db.commit()
    await db.refresh(doc)
    return {
        "id":            str(doc.id),
        "is_verified":   doc.is_verified,
        "verified_by":   doc.verified_by,
        "verified_at":   doc.verified_at,
        "reject_reason": doc.reject_reason,
        "notes":         doc.notes,
    }