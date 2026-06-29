"""
app/services/travel_funnel_service.py
Refactored travel registration funnel — replaces JSON blob stored in collected_data
with proper state machine and helper functions.

This simplifies _extract_and_save_travel_data() in message_processor.py by:
1. Providing explicit state transitions (BROWSING → CONSULTATION → PACKAGE_SELECTED → ...)
2. Encapsulating collected_data mutations in typed helper functions
3. Centralizing validation logic
4. Making state persistence debuggable

Usage in message_processor.py:
    await travel_funnel_service.process_user_input(
        db=db,
        conversation=conversation,
        customer=customer,
        ai_reply=ai_reply,
        user_text=user_text,
        products_data=products_data,
    )
"""
import json
import re
import logging
from datetime import datetime
from typing import Optional, Dict, List
from decimal import Decimal
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.conversation import Conversation, ConversationState
from app.models.customer import Customer

logger = logging.getLogger(__name__)


# ── Type hints for travel funnel data ──────────────────────────────────────────

class TravelFunnelData:
    """Typed wrapper around collected_data JSON — cleaner than duck-typing dict."""
    
    def __init__(self, raw_json: Optional[str] = None):
        self._data = json.loads(raw_json) if raw_json else {}
    
    # ── Package selection ──────────────────────────────────────────────
    @property
    def package_name(self) -> Optional[str]:
        return self._data.get("package_name")
    
    @package_name.setter
    def package_name(self, value: str):
        self._data["package_name"] = value
    
    @property
    def package_id(self) -> Optional[str]:
        return self._data.get("package_id")
    
    @package_id.setter
    def package_id(self, value: str):
        self._data["package_id"] = value
    
    # ── Registrant info ────────────────────────────────────────────────
    @property
    def registrant_name(self) -> Optional[str]:
        return self._data.get("registrant_name")
    
    @registrant_name.setter
    def registrant_name(self, value: str):
        self._data["registrant_name"] = value
    
    @property
    def registrant_phone(self) -> Optional[str]:
        return self._data.get("registrant_phone")
    
    @registrant_phone.setter
    def registrant_phone(self, value: str):
        self._data["registrant_phone"] = value
    
    @property
    def registrant_dob(self) -> Optional[str]:
        """Date of birth (YYYY-MM-DD)"""
        return self._data.get("registrant_dob")
    
    @registrant_dob.setter
    def registrant_dob(self, value: str):
        self._data["registrant_dob"] = value
    
    @property
    def registrant_address(self) -> Optional[str]:
        return self._data.get("registrant_address")
    
    @registrant_address.setter
    def registrant_address(self, value: str):
        self._data["registrant_address"] = value
    
    # ── Group info ────────────────────────────────────────────────────
    @property
    def num_passengers(self) -> int:
        return self._data.get("num_passengers", 0)
    
    @num_passengers.setter
    def num_passengers(self, value: int):
        self._data["num_passengers"] = value
    
    # ── Document tracking ─────────────────────────────────────────────
    @property
    def docs_received(self) -> List[str]:
        """List of doc types: ['passport', 'ktp', 'bpjs']"""
        return self._data.get("docs_received", [])
    
    def add_document(self, doc_type: str):
        """Record that a document was received."""
        docs = self.docs_received
        if doc_type not in docs:
            docs.append(doc_type)
            self._data["docs_received"] = docs
    
    @property
    def docs_required(self) -> List[str]:
        return self._data.get("docs_required", [])
    
    @docs_required.setter
    def docs_required(self, value: List[str]):
        self._data["docs_required"] = value
    
    # ── Payment tracking ──────────────────────────────────────────────
    @property
    def dp_amount(self) -> Optional[float]:
        """Down payment amount in IDR"""
        val = self._data.get("dp_amount")
        return float(val) if val else None
    
    @dp_amount.setter
    def dp_amount(self, value: float):
        self._data["dp_amount"] = float(value)
    
    @property
    def dp_confirmed(self) -> bool:
        """Whether DP payment was verified."""
        return self._data.get("dp_confirmed", False)
    
    @dp_confirmed.setter
    def dp_confirmed(self, value: bool):
        self._data["dp_confirmed"] = value
    
    @property
    def visit_datetime(self) -> Optional[str]:
        """If customer wants to visit office in person: tanggal + jam"""
        return self._data.get("visit_datetime")
    
    @visit_datetime.setter
    def visit_datetime(self, value: str):
        self._data["visit_datetime"] = value
    
    def to_json(self) -> str:
        """Serialize back to JSON for storage in conversation.collected_data"""
        return json.dumps(self._data, ensure_ascii=False)
    
    def __repr__(self) -> str:
        return f"TravelFunnelData({self._data})"


# ── State machine logic ────────────────────────────────────────────────────────

async def process_user_input(
    db: AsyncSession,
    conversation: Conversation,
    customer: Customer,
    ai_reply: str,
    user_text: str,
    products_data: List[dict],
) -> None:
    """
    Process incoming message for travel funnel — extract data, update state.
    Replaces _extract_and_save_travel_data() logic.
    """
    funnel = TravelFunnelData(conversation.collected_data)
    old_state = conversation.state

    # ── Extract package from [PRODUIT:] tag or [COMMANDE:] ─────────────
    produit_match = re.search(r"\[PRODUIT:\s*(.+?)\]", ai_reply, re.IGNORECASE)
    if produit_match and not funnel.package_name:
        pkg_name = produit_match.group(1).strip()
        funnel.package_name = pkg_name
        # Try to match full package info
        matched_pkg = next(
            (p for p in products_data
             if p["name"].lower() == pkg_name.lower()
             or pkg_name.lower() in p["name"].lower()),
            None
        )
        if matched_pkg:
            funnel.package_id = matched_pkg["id"]

    # ── Extract [COMMANDE:] data ───────────────────────────────────────
    from app.services.message_processor import _parse_commande_tag
    parsed = _parse_commande_tag(ai_reply)
    if parsed:
        # Package name
        if parsed.get("product_name") and not funnel.package_name:
            funnel.package_name = parsed["product_name"]
            matched_pkg = next(
                (p for p in products_data
                 if p["name"].lower() == parsed["product_name"].lower()),
                None
            )
            if matched_pkg:
                funnel.package_id = matched_pkg["id"]
        
        # Registrant info
        if parsed.get("customer_name"):
            funnel.registrant_name = parsed["customer_name"]
        
        if parsed.get("customer_tel"):
            tel = parsed["customer_tel"]
            if tel.upper() != "WHATSAPP":
                funnel.registrant_phone = tel
            elif not funnel.registrant_phone:
                funnel.registrant_phone = customer.whatsapp_phone.split("@")[0]
        
        # Group size
        if parsed.get("quantity"):
            try:
                funnel.num_passengers = int(parsed["quantity"])
            except (ValueError, TypeError):
                pass
        
        # DP amount
        if parsed.get("total"):
            try:
                funnel.dp_amount = float(parsed["total"])
            except (ValueError, TypeError):
                pass
        
        # Visit intent
        if parsed.get("delivery_address") == "kunjungan":
            funnel.visit_datetime = parsed.get("tanggal") or "Tanggal belum dikonfirmasi"

    # ── Fallback: use customer display_name if not set ──────────────────
    if not funnel.registrant_name and customer.display_name:
        funnel.registrant_name = customer.display_name

    # ── State machine transitions ───────────────────────────────────────
    new_state = _transition_state(old_state, funnel, ai_reply, user_text)

    # ── Persist ─────────────────────────────────────────────────────────
    conversation.collected_data = funnel.to_json()
    if new_state != old_state:
        conversation.state = new_state
        logger.info(
            f"Travel funnel state: {old_state.value} → {new_state.value} "
            f"(pkg={funnel.package_name}, reg={funnel.registrant_name}, "
            f"docs={len(funnel.docs_received)}, dp_confirmed={funnel.dp_confirmed})"
        )


def _transition_state(
    current_state: ConversationState,
    funnel: TravelFunnelData,
    ai_reply: str,
    user_text: str,
) -> ConversationState:
    """
    Deterministic state machine for travel funnel.
    Each state has explicit prerequisites for advancing.
    """
    
    state = current_state
    text_lower = (user_text or "").lower()
    ai_lower = (ai_reply or "").lower()
    
    travel_words = {"umrah", "haji", "hajj", "paket", "daftar", "berangkat"}
    
    # BROWSING → CONSULTATION
    if state == ConversationState.BROWSING:
        if any(w in text_lower for w in travel_words):
            return ConversationState.CONSULTATION
    
    # CONSULTATION → PACKAGE_SELECTED
    elif state == ConversationState.CONSULTATION:
        if funnel.package_name:
            return ConversationState.PACKAGE_SELECTED
    
    # PACKAGE_SELECTED → REGISTRANT_INFO
    elif state == ConversationState.PACKAGE_SELECTED:
        if funnel.registrant_name:
            return ConversationState.REGISTRANT_INFO
    
    # REGISTRANT_INFO → DOCUMENT_COLLECTION
    elif state == ConversationState.REGISTRANT_INFO:
        has_name = bool(funnel.registrant_name)
        has_phone = bool(funnel.registrant_phone)
        ai_asking_docs = any(w in ai_lower for w in ["paspor", "passport", "ktp", "dokumen"])
        if has_name and has_phone and ai_asking_docs:
            return ConversationState.DOCUMENT_COLLECTION
    
    # DOCUMENT_COLLECTION → DP_PENDING
    elif state == ConversationState.DOCUMENT_COLLECTION:
        ai_asking_payment = any(
            w in ai_lower for w in ["dp", "uang muka", "transfer", "rekening", "pembayaran"]
        )
        if ai_asking_payment:
            return ConversationState.DP_PENDING
    
    # DP_PENDING → DP_SCREENSHOT_RECEIVED
    elif state == ConversationState.DP_PENDING:
        ai_confirming = any(
            w in ai_lower for w in ["bukti", "diterima", "alhamdulillah", "konfirmasi"]
        )
        if ai_confirming:
            funnel.dp_confirmed = True
            return ConversationState.DP_SCREENSHOT_RECEIVED
    
    return state


def get_funnel_progress(funnel: TravelFunnelData) -> Dict[str, bool]:
    """
    Return checklist of completed steps for frontend progress display.
    """
    return {
        "package_selected": bool(funnel.package_name),
        "registrant_info": bool(funnel.registrant_name and funnel.registrant_phone),
        "documents": len(funnel.docs_received) > 0,
        "dp_confirmed": funnel.dp_confirmed,
    }


def format_funnel_summary(funnel: TravelFunnelData) -> str:
    """
    Human-readable summary of current funnel progress.
    Useful for staff dashboard or debug logs.
    """
    lines = [
        f"Paket: {funnel.package_name or '—'}",
        f"Nama: {funnel.registrant_name or '—'}",
        f"HP: {funnel.registrant_phone or '—'}",
        f"Jamaah: {funnel.num_passengers or 0}",
        f"Dokumen: {', '.join(funnel.docs_received) or 'Belum ada'}",
        f"DP: {'✅ Dikonfirmasi' if funnel.dp_confirmed else f'Rp {funnel.dp_amount or 0:,.0f} (pending)'}",
    ]
    return "\n".join(lines)