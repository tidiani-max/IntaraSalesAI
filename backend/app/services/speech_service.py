"""
app/services/speech_service.py

Language and intent detection for SuguAI.
v7 changes:
  - Vocal/audio transcription and synthesis FULLY REMOVED.
  - Only detect_language() and detect_intent() are kept (used by message_processor).
  - Language detection now returns 'indonesian' for Indonesian, 'other' for anything else.
    The AI will always reply in Indonesian regardless.
"""
import re
import logging

logger = logging.getLogger(__name__)


# ── Indonesian keyword sets ────────────────────────────────────────────────────

INDONESIAN_WORDS = {
    # greetings & courtesy
    "halo", "hai", "selamat", "pagi", "siang", "sore", "malam",
    "terima", "kasih", "makasih", "maaf", "permisi",
    # pronouns & connectors
    "saya", "aku", "kamu", "kita", "kami", "mereka", "dia",
    "ini", "itu", "yang", "dengan", "untuk", "dari", "dalam",
    "dan", "atau", "tapi", "juga", "sudah", "belum",
    "bisa", "ingin", "tolong", "mohon",
    # commerce
    "harga", "berapa", "beli", "pesan", "pesanan", "bayar",
    "pengiriman", "kirim", "dikirim", "tersedia",
    "stok", "habis", "produk", "barang", "ukuran", "warna",
    # questions & responses
    "apa", "siapa", "dimana", "kapan", "kenapa", "bagaimana",
    "iya", "tidak", "nggak", "oke", "siap",
    # common
    "gimana", "kabar", "baik", "bang", "kak", "mas", "mbak",
    "insya", "alhamdulillah", "mau", "ada", "minta", "info",
    "foto", "gambar", "lihat", "kirimkan", "tampilkan",
}

# Intent detection patterns
_GREETING_RE  = re.compile(r"\b(halo|hai|selamat\s*(pagi|siang|sore|malam)|apa\s*kabar|hello)\b", re.IGNORECASE)
_PRICE_RE     = re.compile(r"\b(harga|berapa|harganya|biaya|tarif)\b", re.IGNORECASE)
_ORDER_RE     = re.compile(r"\b(pesan|beli|order|mau\s*beli|mau\s*pesan|bayar|checkout)\b", re.IGNORECASE)
_STOCK_RE     = re.compile(r"\b(tersedia|ada|stok|stock|available|ready)\b", re.IGNORECASE)
_PHOTO_RE     = re.compile(r"\b(foto|gambar|lihat|kirim\s*foto|tampilkan|tunjukkan|picture|photo|image|pic)\b", re.IGNORECASE)


def detect_language(text: str) -> str:
    """
    Always returns 'indonesian' — the AI is locked to Indonesian.
    Kept for backward compatibility with message_processor.
    """
    return "indonesian"


def detect_intent(text: str) -> str:
    """Detect user intent from Indonesian text."""
    if _GREETING_RE.search(text):
        return "greeting"
    if _PRICE_RE.search(text):
        return "price_inquiry"
    if _ORDER_RE.search(text):
        return "order"
    if _STOCK_RE.search(text):
        return "availability"
    return "general"


def user_wants_photo(text: str) -> bool:
    """Check if the user is requesting a product photo."""
    return bool(_PHOTO_RE.search(text))