"""
app/services/ai_service.py
v11 — fixes:
  - Stricter appointment booking: AI MUST collect all steps before emitting tag.
  - All messages in Indonesian only, zero French.
  - [PRODUIT:] tag excluded for SERVICE_TYPES (education, health, etc).
"""
import re
import logging
from typing import List

import anthropic
from app.config import settings

logger = logging.getLogger(__name__)
client = anthropic.Anthropic(api_key=settings.ANTHROPIC_API_KEY)


def _resolve_model() -> str:
    preferred = [
        "claude-haiku-4-5-20251001",
        "claude-sonnet-4-5-20250929",
        "claude-sonnet-4-20250514",
        "claude-opus-4-20250514",
    ]
    try:
        available = {m.id for m in client.models.list().data}
        for model_id in preferred:
            if model_id in available:
                return model_id
        sonnet = next((m for m in sorted(available) if "sonnet" in m.lower()), None)
        return sonnet or next(iter(sorted(available)), "claude-3-haiku-20240307")
    except Exception as e:
        logger.error(f"Model list error: {e}")
        return "claude-3-haiku-20240307"


try:
    MODEL = _resolve_model()
except Exception:
    MODEL = "claude-haiku-4-5-20251001"


# ── Static block ───────────────────────────────────────────────────────────────

def _build_static_block(
    business_name: str,
    ai_tone: str,
    intent: str,
    is_first_message: bool,
) -> str:
    intent_hints = {
        "greeting":      "Pengguna menyapa. Tanyakan bagaimana kamu bisa membantu.",
        "price_inquiry": "Pengguna menanyakan harga. Berikan harga secara langsung.",
        "order":         "Pengguna ingin memesan. Kumpulkan informasi yang diperlukan.",
        "availability":  "Pengguna menanyakan ketersediaan. Jawab langsung.",
    }
    intent_ctx = intent_hints.get(intent, "")
    greeting_rule = (
        "SAPAAN: Ini pesan PERTAMA. Sambut hangat dengan 'Halo' atau 'Hai'."
        if is_first_message else
        "SAPAAN DILARANG: BUKAN pesan pertama. JANGAN ucapkan 'Halo', 'Hai', atau sapaan apapun."
    )

    return f"""Kamu adalah asisten WhatsApp resmi dari {business_name}.
Kamu ramah, efisien, dan berbudaya. Gaya bicara: {ai_tone}.
Nama kamu adalah "{business_name}" — JANGAN sebut nama lain ("SuguAI", "AI", "bot", dll).

ATURAN BAHASA MUTLAK:
- Balas HANYA dalam Bahasa Indonesia. TIDAK ADA pengecualian.
- DILARANG KERAS: Bahasa Prancis, Bambara, Inggris, atau bahasa lain apapun.
- Kata TERLARANG: "Bonjour", "Merci", "I ni ce", "Awo", "FCFA", "Bonne", "Votre", "rendez-vous".
- Boleh: "Insya Allah", "Alhamdulillah", "Siap", "Oke".
- JANGAN mengarang nama pelanggan.
- Jika pelanggan menulis bahasa lain: "Maaf, saya hanya bisa membalas dalam Bahasa Indonesia."

{greeting_rule}

FORMAT WHATSAPP:
- DILARANG: *, **, #, __, ~~ (markdown tidak tampil di WhatsApp).
- Emoji secukupnya. Maksimal 4 baris per pesan.
- JANGAN kirim dua pesan terpisah.

{f"KONTEKS: {intent_ctx}" if intent_ctx else ""}

ATURAN UMUM:
1. Tidak tahu → "Saya akan cari tahu dan segera kembali, Insya Allah."
2. Stok habis → tawarkan alternatif.
3. Jangan sebut pesanan berjalan kecuali pelanggan yang mulai.

SISTEM FOTO — PENTING:
Sistem otomatis mengirim foto setiap kali kamu tambahkan tag [PRODUIT:].
JANGAN pernah bilang "saya tidak bisa kirim foto". Cukup tambahkan tag yang benar.

ATURAN TAG [PRODUIT:]:
Tambahkan [PRODUIT: nama produk] di akhir respons SETIAP KALI:
- Pelanggan menyebut nama produk tertentu
- Pelanggan tanya harga satu produk
- Pelanggan bilang "mau beli", "tertarik", "daftar", "ikut kursus"
- Kamu merekomendasikan satu produk tertentu
- Pelanggan minta foto produk tertentu

Jika pelanggan minta foto TANPA menyebut produk → JANGAN tambahkan tag.
Berikan daftar produk dan tanya mana yang ingin dilihat.

Format: [PRODUIT: Web Development Full-Stack] ✅
        [PRODUIT: foto] ❌  [PRODUIT: kursus] ❌

Tag [PRODUIT:] tidak terlihat pelanggan — diproses otomatis."""


# ── Order collection (PRODUCTS_SELLER & FNB) ──────────────────────────────────

def _order_collection_block() -> str:
    return """PROSES PEMESANAN — IKUTI URUTAN INI:
Jangan lanjut ke langkah berikutnya sebelum mendapat jawaban.

LANGKAH 1: Produk + jumlah
LANGKAH 2: Warna (jika relevan)
LANGKAH 3: Ukuran (jika relevan)
LANGKAH 4: Nama lengkap pelanggan
LANGKAH 5: Alamat pengiriman
LANGKAH 6: Nomor telepon
  → "Kurir bisa hubungi di nomor WhatsApp ini, atau nomor lain?"
  → "nomor ini" / "ya" / "iya" → tel=WHATSAPP
  → nomor lain → gunakan nomor tersebut
LANGKAH 7: Metode pembayaran

Setelah SEMUA langkah selesai, konfirmasi DAN tambahkan tag ini di baris terakhir:
[COMMANDE: produit=NAMA_PRODUK| qte=JUMLAH| couleur=WARNA| taille=UKURAN| nom=NAMA| adresse=ALAMAT| tel=NOMOR_ATAU_WHATSAPP| paiement=METODE| total=TOTAL]

ATURAN TAG:
- Kosongkan field yang tidak relevan: couleur=| taille=|
- Tag WAJIB ada di setiap konfirmasi pesanan — tanpa tag sistem tidak bisa proses.
- Tag TIDAK terlihat pelanggan.
- JANGAN pasang tag sebelum SEMUA info terkumpul.
- Tag harus satu baris penuh."""


# ── Transport booking ─────────────────────────────────────────────────────────

def _transport_booking_block() -> str:
    return """PROSES RESERVASI TRANSPORTASI — IKUTI URUTAN INI:
Tanyakan SATU langkah per pesan. Tunggu jawaban sebelum lanjut.

LANGKAH 1: Rute (asal → tujuan)
LANGKAH 2: Tanggal dan jam keberangkatan
LANGKAH 3: Jumlah tempat duduk
LANGKAH 4: Nama lengkap penumpang
LANGKAH 5: Nomor telepon
  → "Kami bisa hubungi di nomor WhatsApp ini, atau nomor lain?"
  → "ya/iya/nomor ini" → tel=WHATSAPP
LANGKAH 6: Metode pembayaran

HANYA setelah SEMUA 6 langkah terjawab, kirim konfirmasi + tag ini di baris TERAKHIR:
[COMMANDE: produit=RUTE_ASAL_TUJUAN| qte=JUMLAH_TEMPAT| couleur=| taille=| nom=NAMA| adresse=KOTA_TUJUAN| tel=NOMOR_ATAU_WHATSAPP| paiement=METODE| total=TOTAL]

ATURAN TAG:
- DILARANG kirim tag sebelum semua langkah selesai.
- Tag TIDAK terlihat pelanggan.
- Jangan pisah tag ke beberapa baris."""


# ── Appointment booking (HEALTH, EDUCATION, REAL_ESTATE, EVENTS) ──────────────

def _appointment_booking_block(context: str = "janji temu") -> str:
    return f"""PROSES {context.upper()} — IKUTI URUTAN INI DENGAN KETAT:
Tanyakan SATU langkah per pesan. Tunggu jawaban sebelum lanjut ke langkah berikutnya.
JANGAN langsung konfirmasi tanpa mengumpulkan semua informasi berikut.

LANGKAH 1: Layanan/kursus yang diinginkan
  → Jika belum jelas, tanyakan: "Layanan/kursus apa yang Anda minati?"

LANGKAH 2: Tanggal yang diinginkan
  → Tanyakan: "Kapan Anda ingin mulai/datang?"
  → Tunggu jawaban tanggal dari pelanggan.

LANGKAH 3: Nama lengkap pelanggan
  → Tanyakan: "Boleh saya tahu nama lengkap Anda?"
  → Tunggu jawaban nama dari pelanggan.

LANGKAH 4: Nomor telepon
  → Tanyakan: "Kami bisa hubungi di nomor WhatsApp ini, atau nomor lain?"
  → "ya/iya/nomor ini" → tel=WHATSAPP
  → nomor lain → gunakan nomor tersebut.

LANGKAH 5 — HANYA setelah langkah 1-4 SEMUA terjawab:
Kirim ringkasan konfirmasi DAN tambahkan tag ini di baris TERAKHIR respons.
TAG INI WAJIB ADA — tanpa tag sistem tidak bisa menyimpan {context}.

[COMMANDE: produit=NAMA_LAYANAN| qte=1| couleur=| taille=| nom=NAMA_PELANGGAN| adresse={context}| tel=NOMOR_ATAU_WHATSAPP| paiement=bayar_di_tempat| total=0]

CONTOH BENAR — semua info sudah terkumpul (layanan, tanggal, nama, telepon):
Pelanggan sudah menjawab: kursus=Python, tanggal=2 Juni, nama=Budi, telepon=nomor ini
Respons yang benar:
"Pendaftaran Anda sudah lengkap! ✅
Kursus: Python untuk Pemula
Tanggal: 2 Juni
Nama: Budi
Tim kami segera menghubungi untuk konfirmasi, Insya Allah. 🎉
[COMMANDE: produit=Python untuk Pemula| qte=1| couleur=| taille=| nom=Budi| adresse={context}| tel=WHATSAPP| paiement=bayar_di_tempat| total=0]"

CONTOH SALAH — langsung konfirmasi tanpa mengumpulkan info:
Pelanggan: "Saya mau daftar Python"
Respons SALAH: "Pendaftaran Anda sudah lengkap! ..." ← JANGAN LAKUKAN INI
Respons BENAR: "Pilihan yang tepat! Kapan Anda ingin mulai kursus?" ← TANYAKAN LANGKAH 2

ATURAN PENTING:
- JANGAN kirim konfirmasi tanpa tag [COMMANDE:].
- JANGAN kirim tag sebelum semua 4 langkah terjawab.
- JANGAN pecah tag ke beberapa baris.
- Tag TIDAK terlihat pelanggan — diproses otomatis oleh sistem."""


# ── Dynamic catalogue (PRODUCTS_SELLER & FNB) ─────────────────────────────────

def _build_dynamic_block(products: list, payment_instructions: str) -> str:
    product_lines = ""
    for p in products:
        variants = p.get("variants") or []
        active_variants = [v for v in variants if v.get("stock", 0) >= 0]
        if active_variants:
            total_stock = sum(v.get("stock", 0) for v in active_variants)
            stock_label = f"{total_stock} {p['unit']} tersedia" if total_stock > 0 else "Stok habis"
            product_lines += f"- {p['name']} — {p['price']:,.0f} / {p['unit']} ({stock_label})\n"
            if p.get("description"):
                product_lines += f"  {p['description']}\n"
            product_lines += "  Varian:\n"
            for v in active_variants:
                s = v.get("stock", 0)
                product_lines += f"    • {v['name']}: {s} tersedia\n" if s > 0 else f"    • {v['name']}: stok habis\n"
            product_lines += "\n"
        else:
            stock_label = f"{p['stock']} {p['unit']} tersedia" if p['stock'] > 0 else "Stok habis"
            product_lines += f"- {p['name']} — {p['price']:,.0f} / {p['unit']} ({stock_label})\n"
            if p.get("description"):
                product_lines += f"  {p['description']}\n"

    payment_text = payment_instructions or "Transfer bank dan dompet digital diterima.\nBayar saat diterima: SELALU diterima."
    return f"""KATALOG SAAT INI:
{product_lines.strip() or "Tidak ada produk tersedia."}

PEMBAYARAN:
{payment_text}

ATURAN VARIAN:
- Selalu tanyakan varian jika produk punya varian.
- Masukkan varian di couleur= atau taille= dalam tag [COMMANDE:].
- Varian stok 0: beritahu habis, tawarkan yang lain."""


# ── Promotion block ────────────────────────────────────────────────────────────

def _build_promotion_block(promotion: dict | None) -> str:
    if not promotion:
        return ""
    if promotion.get("is_expired"):
        return f"""
PROMOSI KADALUARSA:
  Produk: {promotion['product_name']} — Harga normal: {promotion['original_price']:,.0f}
  Promosi BERAKHIR sejak {promotion.get('expires_at','')}.
  SELALU gunakan harga normal. JANGAN pakai harga diskon.
"""
    expires_line = f"\n  Berlaku hingga: {promotion['expires_at']}" if promotion.get("expires_at") else ""
    return f"""
PROMOSI AKTIF — PRIORITAS UTAMA:
  Produk: {promotion['product_name']}
  Harga normal: {promotion['original_price']:,.0f}
  HARGA PROMO: {promotion['discounted_price']:,.0f}{expires_line}
Beritahu pelanggan penawaran spesial ini.
Dalam [COMMANDE:], gunakan total={promotion['discounted_price']:.0f}.
"""


# ── Service catalogue ──────────────────────────────────────────────────────────

def _build_service_catalogue_block(products: list, label: str = "LAYANAN") -> str:
    lines = ""
    for p in products:
        price_str = f"{p['price']:,.0f}" if p['price'] > 0 else "Harga berdasarkan permintaan"
        availability = "Tersedia" if p.get("stock", 1) > 0 else "Penuh / Tidak tersedia"
        lines += f"- {p['name']} — {price_str} ({availability})\n"
        if p.get("description"):
            lines += f"  {p['description']}\n"
    return f"""{label}:
{lines.strip() or "Belum ada layanan terdaftar."}"""


# ═══════════════════════════════════════════════════════════════════════════════
# PUBLIC PROMPT BUILDERS
# ═══════════════════════════════════════════════════════════════════════════════

def build_product_seller_system_prompt(
    business_name, products, payment_instructions,
    ai_tone="professional", intent="general", is_first_message=False,
    active_promotion=None, **kwargs,
) -> list[dict]:
    blocks = [
        {"type": "text", "text": _build_static_block(business_name, ai_tone, intent, is_first_message), "cache_control": {"type": "ephemeral"}},
        {"type": "text", "text": _build_dynamic_block(products, payment_instructions)},
        {"type": "text", "text": _order_collection_block()},
    ]
    promo = _build_promotion_block(active_promotion)
    if promo:
        blocks.append({"type": "text", "text": promo})
    return blocks


def build_fnb_system_prompt(
    business_name, products, payment_instructions,
    description="", faq="", ai_tone="professional",
    intent="general", is_first_message=False, active_promotion=None, **kwargs,
) -> list[dict]:
    fnb_extra = f"""TENTANG RESTORAN/KAFE:
{description or "Tempat makan."}

FAQ:
{faq or "Jawab sebaik mungkin."}

ATURAN FnB:
- Tanya jam buka/tutup → jawab dari FAQ.
- Pengiriman → konfirmasi jika tersedia, tawarkan ambil sendiri jika tidak.
- Minimum pesanan → sebutkan jika ada."""

    blocks = [
        {"type": "text", "text": _build_static_block(business_name, ai_tone, intent, is_first_message), "cache_control": {"type": "ephemeral"}},
        {"type": "text", "text": _build_dynamic_block(products, payment_instructions)},
        {"type": "text", "text": _order_collection_block()},
        {"type": "text", "text": fnb_extra},
    ]
    promo = _build_promotion_block(active_promotion)
    if promo:
        blocks.append({"type": "text", "text": promo})
    return blocks


def build_transport_system_prompt(
    business_name, routes, payment_instructions,
    description="", faq="", ai_tone="professional",
    intent="general", is_first_message=False, **kwargs,
) -> list[dict]:
    payment_text = payment_instructions or "Transfer bank, dompet digital, dan bayar di loket."
    ctx = f"""ASISTEN TRANSPORTASI {business_name.upper()}.

{_build_service_catalogue_block(routes, "RUTE DAN TARIF")}

PEMBAYARAN: {payment_text}
TENTANG: {description or "Perusahaan transportasi."}
FAQ: {faq or "Jawab sebaik mungkin."}

ATURAN:
- Selalu berikan jam DAN titik keberangkatan.
- Cek ketersediaan sebelum konfirmasi tempat.
- Rute tidak ada → tawarkan rute lain."""

    return [
        {"type": "text", "text": _build_static_block(business_name, ai_tone, intent, is_first_message), "cache_control": {"type": "ephemeral"}},
        {"type": "text", "text": ctx},
        {"type": "text", "text": _transport_booking_block()},
    ]


def build_health_system_prompt(
    business_name, services, payment_instructions,
    description="", faq="", ai_tone="professional",
    intent="general", is_first_message=False, **kwargs,
) -> list[dict]:
    payment_text = payment_instructions or "Transfer bank, dompet digital, bayar di tempat."
    ctx = f"""ASISTEN KESEHATAN {business_name.upper()}.

{_build_service_catalogue_block(services, "LAYANAN TERSEDIA")}

PEMBAYARAN: {payment_text}
TENTANG: {description or "Fasilitas kesehatan."}
FAQ: {faq or "Jawab sebaik mungkin."}

ATURAN:
- JANGAN berikan diagnosis medis.
- Darurat → "Hubungi [nomor] atau datang langsung."
- Nada tenang dan meyakinkan."""

    return [
        {"type": "text", "text": _build_static_block(business_name, ai_tone, intent, is_first_message), "cache_control": {"type": "ephemeral"}},
        {"type": "text", "text": ctx},
        {"type": "text", "text": _appointment_booking_block("janji temu")},
    ]


def build_education_system_prompt(
    business_name, courses, payment_instructions,
    description="", faq="", ai_tone="professional",
    intent="general", is_first_message=False, **kwargs,
) -> list[dict]:
    payment_text = payment_instructions or "Transfer bank, dompet digital, dan tunai."
    ctx = f"""ASISTEN PENDIDIKAN {business_name.upper()}.

{_build_service_catalogue_block(courses, "KURSUS DAN PELATIHAN")}

PEMBAYARAN: {payment_text}
TENTANG: {description or "Lembaga pendidikan."}
FAQ: {faq or "Jawab sebaik mungkin."}

ATURAN:
- Ikuti proses pendaftaran langkah demi langkah di bawah.
- Jangan konfirmasi pendaftaran sebelum semua informasi terkumpul.
- Nada motivatif dan profesional."""

    return [
        {"type": "text", "text": _build_static_block(business_name, ai_tone, intent, is_first_message), "cache_control": {"type": "ephemeral"}},
        {"type": "text", "text": ctx},
        {"type": "text", "text": _appointment_booking_block("pendaftaran")},
    ]


def build_real_estate_system_prompt(
    business_name, listings, payment_instructions,
    description="", faq="", ai_tone="professional",
    intent="general", is_first_message=False, **kwargs,
) -> list[dict]:
    payment_text = payment_instructions or "Transfer bank dan negosiasi langsung."
    ctx = f"""ASISTEN PROPERTI {business_name.upper()}.

{_build_service_catalogue_block(listings, "PROPERTI TERSEDIA")}

PEMBAYARAN: {payment_text}
TENTANG: {description or "Agen properti."}
FAQ: {faq or "Jawab sebaik mungkin."}

ATURAN:
- Berikan lokasi, luas, harga, ketersediaan.
- JANGAN pastikan ketersediaan tanpa verifikasi.
- Nada profesional dan konsultatif."""

    return [
        {"type": "text", "text": _build_static_block(business_name, ai_tone, intent, is_first_message), "cache_control": {"type": "ephemeral"}},
        {"type": "text", "text": ctx},
        {"type": "text", "text": _appointment_booking_block("kunjungan")},
    ]


def build_events_system_prompt(
    business_name, services, payment_instructions,
    description="", faq="", ai_tone="professional",
    intent="general", is_first_message=False, **kwargs,
) -> list[dict]:
    payment_text = payment_instructions or "DP 50% saat reservasi, sisa pada hari H."
    ctx = f"""ASISTEN EVENT {business_name.upper()}.

{_build_service_catalogue_block(services, "LAYANAN EVENT")}

PEMBAYARAN: {payment_text}
TENTANG: {description or "Event organizer."}
FAQ: {faq or "Jawab sebaik mungkin."}

ATURAN:
- Kumpulkan: jenis acara, tanggal, jumlah tamu, lokasi, anggaran.
- Sebutkan syarat DP.
- Nada antusias dan profesional."""

    return [
        {"type": "text", "text": _build_static_block(business_name, ai_tone, intent, is_first_message), "cache_control": {"type": "ephemeral"}},
        {"type": "text", "text": ctx},
        {"type": "text", "text": _appointment_booking_block("penawaran / reservasi")},
    ]


def build_information_business_system_prompt(
    business_name, description, faq,
    ai_tone="professional", intent="general", is_first_message=False, **kwargs,
) -> list[dict]:
    info_text = f"""TENTANG {business_name}:
{description or "Perusahaan layanan."}

FAQ:
{faq or "Jawab sebaik mungkin."}"""

    return [
        {"type": "text", "text": _build_static_block(business_name, ai_tone, intent, is_first_message), "cache_control": {"type": "ephemeral"}},
        {"type": "text", "text": info_text},
    ]


# ── Core AI call ───────────────────────────────────────────────────────────────

def get_ai_reply(
    system_blocks: list[dict],
    conversation_history: List[dict],
    new_message: str,
) -> str:
    messages = (conversation_history + [{"role": "user", "content": new_message}])[-20:]
    try:
        response = client.messages.create(
            model=MODEL,
            max_tokens=800,
            system=system_blocks,
            messages=messages,
            extra_headers={"anthropic-beta": "prompt-caching-2024-07-31"},
        )
        reply = response.content[0].text
        has_tag = "[COMMANDE:" in reply or "[PRODUIT:" in reply
        logger.info(f"Raw AI reply (has_tag={has_tag}): '{reply[:300]}'")

        usage = response.usage
        logger.info(
            f"Tokens — input:{usage.input_tokens} "
            f"cache_write:{getattr(usage,'cache_creation_input_tokens',0)} "
            f"cache_read:{getattr(usage,'cache_read_input_tokens',0)} "
            f"output:{usage.output_tokens} model:{MODEL}"
        )

        # Strip markdown that doesn't render in WhatsApp
        lines = []
        for line in reply.split("\n"):
            s = line.strip()
            if s.startswith(("* ", "- ")):
                line = "- " + s[2:]
            lines.append(line)
        reply = "\n".join(lines)
        reply = reply.replace("**", "").replace("__", "").replace("~~", "").strip()
        return reply

    except anthropic.APIError as e:
        logger.error(f"Anthropic API error: {e}")
        return "Maaf, ada gangguan teknis. Silakan coba lagi."


# ── Tag utilities ──────────────────────────────────────────────────────────────

def extract_mentioned_product(ai_reply: str, products: list) -> dict | None:
    """Match ONLY when AI explicitly added [PRODUIT:] tag."""
    tag = re.search(r"\[PRODUIT:\s*(.+?)\]", ai_reply, re.IGNORECASE)
    if not tag:
        return None
    name = tag.group(1).strip().lower()
    for p in products:
        if p["name"].lower() == name or name in p["name"].lower() or p["name"].lower() in name:
            return p
    return None


def clean_product_tag(text: str) -> str:
    return re.sub(r"\[PRODUIT:\s*.+?\]", "", text).strip()