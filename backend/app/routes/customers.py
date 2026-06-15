from fastapi import APIRouter, Depends, HTTPException  # <-- Added HTTPException here
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from typing import List
from pydantic import BaseModel
from datetime import datetime
import uuid
import csv, io
from fastapi import UploadFile, File, Body

from app.database import get_db
from app.dependencies import get_current_business
from app.models.customer import Customer
from app.models.business import Business

router = APIRouter(prefix="/customers", tags=["Customers"])


class CustomerOut(BaseModel):
    id:             uuid.UUID
    whatsapp_phone: str
    display_name:   str | None
    is_blocked:     bool
    created_at:     datetime
    last_seen:      datetime

    model_config = {"from_attributes": True}


@router.get("/", response_model=List[CustomerOut])
async def list_customers(
    business: Business = Depends(get_current_business),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Customer)
        .where(
            Customer.business_id == business.id,
            Customer.is_blocked == False,
        )
        .order_by(Customer.last_seen.desc())
    )
    return result.scalars().all()


@router.post("/import")
async def import_customers(
    file: UploadFile = File(None),
    business: Business = Depends(get_current_business),
    db: AsyncSession = Depends(get_db),
):
    import_rows: list[dict] = []

    if file and file.filename:
        content = await file.read()
        text = content.decode("utf-8-sig", errors="replace")
        reader = csv.DictReader(io.StringIO(text))
        for r in reader:
            name  = (r.get("name") or r.get("nama") or "").strip()
            phone = (r.get("phone") or r.get("nomor") or r.get("hp") or "").strip()
            if phone:
                import_rows.append({"name": name, "phone": phone})

    if not import_rows:
        raise HTTPException(status_code=400, detail="File kosong atau format tidak dikenali")

    created = skipped = 0
    now = datetime.utcnow()

    for row in import_rows:
        raw = row["phone"].strip().lstrip("+").replace(" ", "").replace("-", "")
        if raw.startswith("08"):
            raw = "62" + raw[1:]
        elif raw.startswith("8") and len(raw) >= 9:
            raw = "62" + raw
        jid = f"{raw}@s.whatsapp.net"

        exists = await db.execute(
            select(Customer).where(
                Customer.business_id == business.id,
                Customer.whatsapp_phone == jid,
            )
        )
        if exists.scalar_one_or_none():
            skipped += 1
            continue

        db.add(Customer(
            id=uuid.uuid4(),
            business_id=business.id,
            whatsapp_phone=jid,
            display_name=row["name"] or None,
            is_blocked=False,
            created_at=now,
            last_seen=now,
        ))
        created += 1

    await db.commit()
    return {"created": created, "skipped": skipped, "total": len(import_rows)}