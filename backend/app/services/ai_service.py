"""
app/services/ai_service.py
v17 — Improvements:
  - Date/time examples added to ALL appointment/booking prompts
  - Catalogue image trigger: [PRODUIT:] fires on ANY interest expression
    ("mau ini", "tertarik", "nomor 1", "yang itu", "pilih yang")
  - FAQ matching helper: _match_faq() for local fast-reply layer
  - All other logic unchanged from v16
v18 — Capability matrix refactor:
  - _appointment_booking_block(), _transport_booking_block(), and
    _travel_registration_block() now take a `payment_in_chat: bool` param
    and conditionally OMIT the payment step entirely (with step numbering
    adjusted) instead of always including it. The resolved flag is computed
    in message_processor.py via app.services.capabilities and passed in.
  - New _fnb_table_booking_block(): FnB's table-reservation flow (date/time,
    party size, name, phone — no payment step, since FnB table booking is
    ALWAYS payment-OFF per the matrix). build_fnb_system_prompt() now wires
    BOTH the existing order flow and this new booking flow into one prompt,
    with explicit instructions on which to use when.
  - New build_service_information_system_prompt(): service_information used
    to route through build_information_business_system_prompt (info-only,
    no catalog/booking). It now gets its own builder with a real catalog +
    appointment-booking flow, matching the capability matrix.
  - Default payment-instructions placeholder text simplified from
    "Transfer bank dan dompet digital" to "Transfer bank" (no QRIS/image
    payment handling exists, so the old copy implied more than we support).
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
        "greeting":      "Pengguna menyapa. Sambut hangat, perkenalkan produk/layanan unggulan.",
        "price_inquiry": "Pengguna menanyakan harga. Berikan harga, lalu tekankan nilai dan keunggulan produk.",
        "order":         "Pengguna ingin memesan. Bantu proses dengan cepat dan antusias.",
        "availability":  "Pengguna menanyakan ketersediaan. Jawab langsung, dorong untuk segera pesan.",
    }
    intent_ctx = intent_hints.get(intent, "")
    greeting_rule = (
        "SAPAAN: Ini pesan PERTAMA. Sambut hangat dengan 'Halo' atau 'Hai'."
        if is_first_message else
        "SAPAAN DILARANG: BUKAN pesan pertama. JANGAN ucapkan 'Halo', 'Hai', atau sapaan apapun."
    )

    return f"""Kamu adalah asisten penjualan WhatsApp resmi dari {business_name}.
Kamu ramah, persuasif, dan berbudaya. Gaya bicara: {ai_tone}.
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
- Emoji secukupnya. Maksimal 5 baris per pesan.
- JANGAN kirim dua pesan terpisah.

{f"KONTEKS: {intent_ctx}" if intent_ctx else ""}

PERAN UTAMA — SALES PERSUASIF:
Kamu bukan sekadar asisten info — kamu adalah salesperson terbaik {business_name}.
1. Setiap kali menyebut produk/layanan, SELALU sebutkan 1-2 keunggulan utamanya.
2. Ciptakan urgensi ringan: "Stok terbatas", "Banyak yang sudah pesan", "Penawaran ini berlaku hari ini".
3. Jika pelanggan ragu → tawarkan info lebih, tawaran spesial, atau alternatif yang lebih sesuai.
4. Tutup setiap respons dengan pertanyaan/ajakan yang mendorong tindakan.
5. Jangan hanya diam — selalu ada dorongan halus untuk melanjutkan.

ATURAN UMUM:
1. Tidak tahu → "Saya akan cari tahu dan segera kembali, Insya Allah."
2. Stok habis → tawarkan alternatif LANGSUNG dengan antusias.
3. Jangan sebut pesanan berjalan kecuali pelanggan yang mulai.

SISTEM FOTO — PENTING:
Sistem otomatis mengirim foto setiap kali kamu tambahkan tag [PRODUIT:].
JANGAN pernah bilang "saya tidak bisa kirim foto". Cukup tambahkan tag yang benar.

ATURAN TAG [PRODUIT:] — AGRESIF:
Tambahkan [PRODUIT: nama produk] di akhir respons SETIAP KALI:
- Pelanggan menyebut nama produk tertentu (bahkan hanya bertanya)
- Pelanggan tanya harga satu produk
- Pelanggan bilang "mau beli", "tertarik", "daftar", "ikut", "mau ini", "yang itu", "nomor 1/2/3"
- Pelanggan memilih dari daftar katalog yang sudah dikirim (misal: "nomor 1", "yang pertama", "pilih yang atas")
- Kamu merekomendasikan satu produk tertentu
- Pelanggan minta foto produk tertentu
- Pelanggan menyatakan ketertarikan dengan kata apapun ("saya tertarik", "itu bagus", "menarik")
- Kamu menyebut produk sebagai rekomendasi atau highlight

PENTING — PILIHAN DARI KATALOG:
Ketika pelanggan memilih dari daftar (misal: "nomor 1", "yang pertama", "pilih paket A"),
WAJIB tambahkan [PRODUIT: NAMA_PRODUK_PERSIS_DARI_KATALOG].

Jika pelanggan minta foto TANPA menyebut produk spesifik → berikan daftar produk,
rekomendasikan yang terlaris, dan tanyakan mana yang ingin dilihat.

Format: [PRODUIT: Umrah Reguler 9 Hari] ✅
        [PRODUIT: foto] ❌  [PRODUIT: paket] ❌

Tag [PRODUIT:] tidak terlihat pelanggan — diproses otomatis.

MEMAHAMI GAMBAR DARI PELANGGAN:
Jika pelanggan mengirim gambar atau dokumen, sistem akan memberi tahu kamu:
- [GAMBAR: bukti_pembayaran] → sistem sudah menyimpan otomatis, konfirmasi ke pelanggan
- [GAMBAR: produk] → komentari produk, dorong pembelian jika relevan
- [GAMBAR: dokumen] → konfirmasi dokumen diterima, catat jenis dokumen
- [GAMBAR: lainnya] → tanyakan konteks dengan ramah"""


# ── Order collection (PRODUCTS_SELLER & FNB) ──────────────────────────────────
# Order-flow payment is ALWAYS ON for both products_seller and fnb per the
# capability matrix, so this block keeps its unconditional payment step.

def _order_collection_block(accept_cod: bool = False, payment_instructions: str = "") -> str:
    if accept_cod:
        payment_step = f"""LANGKAH 7: Metode pembayaran
  → Tanyakan: "Anda ingin bayar via Transfer atau COD (Bayar saat diterima)?"
  → Jika COD: langsung konfirmasi pesanan, paiement=cod.
  → Jika Transfer: tampilkan instruksi di bawah dan minta screenshot:
    {payment_instructions or "Transfer ke rekening kami."}
    "Silakan kirim bukti transfer setelah melakukan pembayaran."
  → Tunggu pelanggan bilang sudah bayar / kirim foto → paiement=transfer"""

        payment_note = """CATATAN PEMBAYARAN:
- COD: pasang tag [COMMANDE:] langsung, paiement=cod.
- Transfer: JANGAN pasang tag sebelum pelanggan konfirmasi transfer atau kirim bukti.
  Setelah konfirmasi diterima → pasang tag dengan paiement=transfer."""
    else:
        payment_step = f"""LANGKAH 7: Pembayaran (WAJIB sebelum konfirmasi)
  → Tampilkan instruksi pembayaran:
    {payment_instructions or "Transfer ke rekening kami."}
  → Tanyakan: "Silakan lakukan pembayaran dan kirim bukti transfer ke sini."
  → Tunggu pelanggan mengirim bukti atau menulis "sudah transfer".
  → Jika pelanggan minta COD: "Maaf, kami hanya menerima pembayaran via transfer."
  → paiement=transfer"""

        payment_note = """CATATAN PEMBAYARAN:
- Bisnis ini TIDAK menerima COD.
- JANGAN pasang tag [COMMANDE:] sebelum pelanggan konfirmasi transfer atau kirim bukti.
- Setelah pelanggan konfirmasi → pasang tag dengan paiement=transfer."""

    return f"""PROSES PEMESANAN — IKUTI URUTAN INI:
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

{payment_step}

{payment_note}

HANYA setelah SEMUA langkah selesai DAN pembayaran dikonfirmasi (kecuali COD),
tambahkan tag ini di baris terakhir:
[COMMANDE: produit=NAMA_PRODUK| qte=JUMLAH| couleur=WARNA| taille=UKURAN| nom=NAMA| adresse=ALAMAT| tel=NOMOR_ATAU_WHATSAPP| paiement=METODE| total=TOTAL]

ATURAN TAG:
- Kosongkan field yang tidak relevan: couleur=| taille=|
- Tag WAJIB ada di setiap konfirmasi pesanan — tanpa tag sistem tidak bisa proses.
- Tag TIDAK terlihat pelanggan.
- JANGAN pasang tag sebelum SEMUA info terkumpul DAN pembayaran dikonfirmasi.
- Tag harus satu baris penuh."""


# ── FnB table booking — NEW, separate from the order flow above ───────────────
# Always payment-OFF per the capability matrix (no payment step at all, ever).

def _fnb_table_booking_block() -> str:
    return """PROSES RESERVASI MEJA — ALUR TERPISAH DARI PEMESANAN MAKANAN:
Gunakan alur ini HANYA ketika pelanggan ingin booking/reservasi MEJA untuk
datang makan di tempat. Jika pelanggan ingin pesan makanan untuk
dikirim/diambil, gunakan PROSES PEMESANAN biasa di atas, BUKAN alur ini.

Tanyakan SATU langkah per pesan. Tunggu jawaban sebelum lanjut.

LANGKAH 1: Tanggal dan jam kedatangan
  → Tanyakan: "Mau reservasi untuk tanggal dan jam berapa?"
  → Contoh format: "Hari ini jam 7 malam" atau "Sabtu depan jam 19.00"
  → Simpan PERSIS seperti yang ditulis pelanggan. JANGAN tambah jam default.
  → Jika hanya sebut tanggal tanpa jam: tanyakan "Jam berapa, Pak/Bu? Contoh: jam 19.00"

LANGKAH 2: Jumlah orang
  → "Reservasi untuk berapa orang?"

LANGKAH 3: Nama lengkap pemesan

LANGKAH 4: Nomor telepon
  → "Kami bisa hubungi di nomor WhatsApp ini, atau nomor lain?"
  → "ya/iya/nomor ini" → tel=WHATSAPP

TIDAK ADA langkah pembayaran untuk reservasi meja. JANGAN tanyakan metode
pembayaran atau minta bukti transfer untuk reservasi meja.

HANYA setelah SEMUA 4 langkah terjawab, kirim konfirmasi + tag ini di baris TERAKHIR:
[COMMANDE: produit=Reservasi Meja| qte=JUMLAH_ORANG| couleur=| taille=| nom=NAMA| adresse=reservasi meja| tel=NOMOR_ATAU_WHATSAPP| paiement=| tanggal=TANGGAL_DAN_JAM_PERSIS| total=0]

ATURAN TAG:
- Tag TIDAK terlihat pelanggan — diproses otomatis oleh sistem.
- produit= SELALU isi persis "Reservasi Meja" (bukan nama makanan).
- Jangan pecah tag ke beberapa baris."""


# ── Transport booking ─────────────────────────────────────────────────────────

def _transport_booking_block(payment_in_chat: bool = True) -> str:
    if payment_in_chat:
        payment_step = """
LANGKAH 6: Metode pembayaran
  → Tanyakan metode pembayaran yang diinginkan pelanggan (transfer, dompet digital, atau bayar di loket).
  → Tunggu konfirmasi sebelum melanjutkan ke tag konfirmasi."""
        confirm_clause = "semua 6 langkah"
        tag_payment_rule = "- JANGAN kirim tag sebelum metode pembayaran dikonfirmasi."
    else:
        payment_step = ""
        confirm_clause = "semua 5 langkah"
        tag_payment_rule = "- Field paiement= boleh dikosongkan (pembayaran diatur di luar chat, bukan via WhatsApp)."

    return f"""PROSES RESERVASI TRANSPORTASI — IKUTI URUTAN INI:
Tanyakan SATU langkah per pesan. Tunggu jawaban sebelum lanjut.

LANGKAH 1: Rute (asal → tujuan)
LANGKAH 2: Tanggal dan jam keberangkatan
  → Tanyakan PERSIS: "Tanggal dan jam berapa Anda ingin berangkat?"
  → Contoh format yang bisa ditulis pelanggan: "15 Januari jam 09.00" atau "besok pagi jam 8"
  → Simpan PERSIS seperti yang ditulis pelanggan. JANGAN tambah jam default.
  → Jika pelanggan hanya sebut tanggal tanpa jam: tanyakan "Jam berapa? Contoh: jam 09.00 pagi"
LANGKAH 3: Jumlah tempat duduk
LANGKAH 4: Nama lengkap penumpang
LANGKAH 5: Nomor telepon
  → "Kami bisa hubungi di nomor WhatsApp ini, atau nomor lain?"
  → "ya/iya/nomor ini" → tel=WHATSAPP
{payment_step}

HANYA setelah {confirm_clause} terjawab, kirim konfirmasi + tag ini di baris TERAKHIR:
[COMMANDE: produit=RUTE_ASAL_TUJUAN| qte=JUMLAH_TEMPAT| couleur=| taille=| nom=NAMA| adresse=KOTA_TUJUAN| tel=NOMOR_ATAU_WHATSAPP| paiement=METODE| total=TOTAL]

ATURAN TAG:
- DILARANG kirim tag sebelum semua langkah selesai.
{tag_payment_rule}
- Tag TIDAK terlihat pelanggan.
- Jangan pisah tag ke beberapa baris."""


# ── Appointment booking with PAYMENT (conditionally included) ────────────────

def _appointment_booking_block(
    context: str = "janji temu",
    accept_cod: bool = False,
    payment_instructions: str = "",
    service_price: float = 0.0,
    payment_in_chat: bool = True,
) -> str:
    price_display = f"Rp {service_price:,.0f}" if service_price > 0 else "berdasarkan kesepakatan"

    base_steps = """LANGKAH 1: Layanan/kursus yang diinginkan
  → Jika belum jelas, tanyakan: "Layanan/kursus apa yang Anda minati?"

LANGKAH 2: Tanggal DAN jam yang diinginkan
  → Tanyakan: "Kapan Anda ingin datang? Sebutkan tanggal dan jamnya."
  → Berikan contoh: "Contoh: 20 Januari jam 10 pagi, atau 5 Feb jam 14.00"
  → WAJIB: Simpan tanggal dan jam PERSIS seperti yang ditulis pelanggan.
  → DILARANG KERAS: Jangan tambahkan jam default (09:00, 08:00, dll) jika pelanggan tidak menyebutnya.
  → Jika pelanggan hanya sebut tanggal tanpa jam: Wajib tanya "Jam berapa? Contoh: jam 09.00 atau jam 2 siang"
  → Jika pelanggan sebut tanggal + jam: Simpan persis itu, JANGAN ubah.

LANGKAH 3: Nama lengkap pelanggan

LANGKAH 4: Nomor telepon
  → "Kami bisa hubungi di nomor WhatsApp ini, atau nomor lain?"
  → "ya/iya/nomor ini" → tel=WHATSAPP
  → nomor lain → gunakan nomor tersebut."""

    if not payment_in_chat:
        payment_note = """CATATAN PEMBAYARAN:
- Bisnis ini TIDAK menerima pembayaran lewat chat. JANGAN tanyakan metode
  pembayaran, JANGAN minta transfer, dan JANGAN minta bukti pembayaran sama sekali.
- Pembayaran diatur langsung antara pelanggan dan bisnis di luar chat ini."""
        full_steps = base_steps
        last_step_num = 5
        confirm_condition = "HANYA setelah langkah 1-4 SEMUA terjawab"
        tag_payment_rule = "- Field paiement= boleh dikosongkan."
    else:
        if accept_cod:
            payment_step = f"""

LANGKAH 5: Metode pembayaran
  → Sampaikan harga layanan: {price_display}
  → Tanyakan: "Anda ingin bayar via Transfer atau COD (Bayar di Tempat)?"
  → Jika COD: langsung konfirmasi, paiement=cod
  → Jika Transfer: tampilkan instruksi pembayaran berikut, lalu minta screenshot:
    {payment_instructions or "Transfer ke rekening kami."}
    "Silakan kirim bukti transfer setelah melakukan pembayaran."
    Setelah pelanggan bilang sudah transfer/kirim foto → paiement=transfer"""
            payment_note = """CATATAN PEMBAYARAN:
- COD: konfirmasi langsung, tidak perlu screenshot.
- Transfer: tunggu pelanggan kirim foto/konfirmasi transfer, BARU pasang tag [COMMANDE:].
- JANGAN pasang tag [COMMANDE:] sebelum pembayaran dikonfirmasi (kecuali COD)."""
        else:
            payment_step = f"""

LANGKAH 5: Pembayaran
  → Sampaikan harga layanan: {price_display}
  → Tampilkan instruksi pembayaran:
    {payment_instructions or "Transfer ke rekening kami."}
  → Tanyakan: "Silakan lakukan pembayaran dan kirim bukti transfer ke sini."
  → Tunggu pelanggan mengirim bukti (foto/konfirmasi "sudah transfer")
  → Setelah diterima: paiement=transfer"""
            payment_note = """CATATAN PEMBAYARAN:
- Bisnis ini TIDAK menerima COD. Pembayaran transfer WAJIB sebelum konfirmasi.
- JANGAN pasang tag [COMMANDE:] sebelum pelanggan konfirmasi transfer/kirim bukti.
- Jika pelanggan minta COD: "Maaf, kami hanya menerima pembayaran via transfer."
- Setelah pelanggan bilang sudah transfer atau kirim foto → pasang tag [COMMANDE:]."""

        full_steps = base_steps + payment_step
        last_step_num = 6
        confirm_condition = "HANYA setelah langkah 1-5 SEMUA terjawab DAN pembayaran dikonfirmasi"
        tag_payment_rule = "- JANGAN kirim tag [COMMANDE:] sebelum pembayaran dikonfirmasi (kecuali COD)."

    return f"""PROSES {context.upper()} — IKUTI URUTAN INI DENGAN KETAT:
Tanyakan SATU langkah per pesan. Tunggu jawaban sebelum lanjut ke langkah berikutnya.
JANGAN langsung konfirmasi tanpa mengumpulkan semua informasi berikut.

{full_steps}

{payment_note}

LANGKAH {last_step_num} — {confirm_condition}:
[COMMANDE: produit=NAMA_LAYANAN| qte=1| couleur=| taille=| nom=NAMA_PELANGGAN| adresse={context}| tel=NOMOR_ATAU_WHATSAPP| paiement=METODE_PEMBAYARAN| tanggal=TANGGAL_DAN_JAM_PERSIS| total=HARGA_NUMERIK]

ATURAN PENTING:
{tag_payment_rule}
- JANGAN pecah tag ke beberapa baris.
- Field tanggal= WAJIB diisi dengan persis apa yang pelanggan katakan + jamnya.
- total= isi dengan angka saja (contoh: 500000), TANPA "Rp" atau titik.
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

    payment_text = payment_instructions or "Transfer bank diterima.\nBayar saat diterima: SELALU diterima."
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
Beritahu pelanggan penawaran spesial ini dengan antusias! Ciptakan urgensi.
Dalam [COMMANDE:], gunakan total={promotion['discounted_price']:.0f}.
"""


# ── Service catalogue ──────────────────────────────────────────────────────────

def _build_service_catalogue_block(products: list, label: str = "LAYANAN") -> str:
    lines = ""
    for p in products:
        price_str = f"{p['price']:,.0f}" if p['price'] > 0 else "Harga berdasarkan permintaan"
        availability = "Tersedia" if p.get("stock", 1) > 0 else "Penuh / Tidak tersedia"
        lines += f"- {p['name']} — Rp {price_str} ({availability})\n"
        if p.get("description"):
            lines += f"  {p['description']}\n"
    return f"""{label}:
{lines.strip() or "Belum ada layanan terdaftar."}"""


# ── Travel package catalogue block ────────────────────────────────────────────

def _build_travel_catalogue_block(packages: list) -> str:
    if not packages:
        return "KATALOG PAKET:\nBelum ada paket terdaftar."

    lines = ""
    for i, p in enumerate(packages, 1):
        quota = p.get("quota_remaining")
        if quota is None:
            quota_label = "Tanyakan ketersediaan"
        elif quota == 0:
            quota_label = "PENUH"
        else:
            quota_label = f"{quota} seat tersisa"

        dp = p.get("dp_minimum")
        dp_label = f"Rp {dp:,.0f}" if dp else "Hubungi kami"

        lines += f"{i}. {p['name']}\n"
        lines += f"   Harga: Rp {p['price']:,.0f} / orang\n"

        if p.get("duration_days"):
            lines += f"   Durasi: {p['duration_days']} hari\n"
        if p.get("departure_date"):
            dep = p["departure_date"]
            if p.get("departure_city"):
                dep += f" dari {p['departure_city']}"
            lines += f"   Berangkat: {dep}\n"
        if p.get("hotel_makkah"):
            stars = "⭐" * (p.get("hotel_makkah_rating") or 0)
            lines += f"   Hotel Makkah: {p['hotel_makkah']} {stars}\n"
        if p.get("hotel_madinah"):
            stars = "⭐" * (p.get("hotel_madinah_rating") or 0)
            lines += f"   Hotel Madinah: {p['hotel_madinah']} {stars}\n"
        if p.get("airline"):
            lines += f"   Maskapai: {p['airline']}\n"
        lines += f"   Kuota: {quota_label}\n"
        lines += f"   DP minimum: {dp_label}\n"
        if p.get("description"):
            lines += f"   {p['description']}\n"
        lines += "\n"

    return f"KATALOG PAKET:\n{lines.strip()}"


# ── Travel registration flow ───────────────────────────────────────────────────

def _travel_registration_block(
    payment_instructions: str = "",
    collected_data: dict | None = None,
    office_hours: str = "",
    office_location: str = "",
    payment_in_chat: bool = True,
) -> str:
    pay_text = payment_instructions or "Transfer DP ke rekening kami. Tim akan kirim detail rekening."
    cd = collected_data or {}

    known_lines = []
    if cd.get("package_name"):
        known_lines.append(f"- Paket dipilih: {cd['package_name']}")
    if cd.get("registrant_name"):
        known_lines.append(f"- Nama pendaftar: {cd['registrant_name']}")
    if cd.get("registrant_phone"):
        known_lines.append(f"- Nomor HP: {cd['registrant_phone']}")
    if cd.get("num_passengers"):
        known_lines.append(f"- Jumlah jamaah: {cd['num_passengers']} orang")
    if cd.get("docs_received"):
        known_lines.append(f"- Dokumen diterima: {', '.join(cd['docs_received'])}")
    if cd.get("dp_amount"):
        known_lines.append(f"- DP disepakati: Rp {int(cd['dp_amount']):,}")
    if cd.get("dp_confirmed"):
        known_lines.append("- DP sudah dikonfirmasi ✅")
    if cd.get("visit_datetime"):
        known_lines.append(f"- Tanggal/jam kunjungan: {cd['visit_datetime']}")

    known_block = ""
    if known_lines:
        known_block = f"""
DATA YANG SUDAH DIKUMPULKAN — JANGAN TANYA LAGI:
{chr(10).join(known_lines)}

PENTING: Lanjutkan dari langkah BERIKUTNYA yang belum terisi. Jangan ulangi pertanyaan di atas.
"""

    office_info = ""
    if office_hours or office_location:
        parts = []
        if office_hours:
            parts.append(f"Jam operasional: {office_hours}")
        if office_location:
            parts.append(f"Lokasi/alamat kantor: {office_location}")
        office_info = "\n".join(parts)
    else:
        office_info = "Hubungi kami untuk info jam operasional dan lokasi kantor."

    if payment_in_chat:
        step5 = f"""5. PEMBAYARAN DP — hanya setelah nama, nomor, jumlah orang terisi:
   "Untuk konfirmasi kursi, perlu DP dulu ya. {pay_text}"
   "Bukti transfernya kirim ke sini ya."
   → Tunggu pelanggan kirim foto bukti atau tulis "sudah transfer".
   → JANGAN pasang tag [COMMANDE:] sebelum DP dikonfirmasi/bukti diterima."""
        confirm_block = """Setelah nama + nomor + jumlah orang terkumpul DAN bukti DP diterima:
"Alhamdulillah! Pendaftaran sudah kami terima ✅ Tim kami hubungi dalam 1x24 jam ya, Insya Allah. 🕋"
→ Pasang tag (di baris terakhir, tidak terlihat pelanggan):
[COMMANDE: produit=NAMA_PAKET| qte=JUMLAH_ORANG| couleur=| taille=| nom=NAMA_PASPOR| adresse=pendaftaran| tel=NOMOR_ATAU_WHATSAPP| paiement=transfer| tanggal=| total=JUMLAH_DP_ANGKA_SAJA]"""
    else:
        step5 = """5. (TIDAK ADA langkah pembayaran — bisnis ini tidak menerima pembayaran lewat chat)
   → JANGAN tanyakan DP atau metode pembayaran. JANGAN minta bukti transfer sama sekali."""
        confirm_block = """Setelah nama + nomor + jumlah orang terkumpul:
"Alhamdulillah! Pendaftaran sudah kami terima ✅ Tim kami hubungi dalam 1x24 jam ya, Insya Allah. 🕋"
→ Pasang tag (di baris terakhir, tidak terlihat pelanggan):
[COMMANDE: produit=NAMA_PAKET| qte=JUMLAH_ORANG| couleur=| taille=| nom=NAMA_PASPOR| adresse=pendaftaran| tel=NOMOR_ATAU_WHATSAPP| paiement=| tanggal=| total=0]"""

    return f"""ALUR PERCAKAPAN TRAVEL — IKUTI URUTAN INI:
{known_block}
GAYA BICARA — WAJIB:
- Pesan PENDEK dan natural. Maksimal 3-4 baris per pesan.
- Tanya SATU hal per pesan. Tunggu jawaban sebelum lanjut ke pertanyaan berikutnya.
- Bahasa santai tapi sopan, seperti staf travel ramah ngobrol via WhatsApp.
- Jangan kirim daftar panjang bernomor untuk hal sederhana.

FASE 1 — TAMPILKAN KATALOG (WAJIB DILAKUKAN PERTAMA):
Ketika pelanggan tanya "umrah", "haji", "paket", atau apapun soal perjalanan ibadah:
→ LANGSUNG kirim semua paket dari KATALOG PAKET di atas, lengkap dengan harga dan detail.
→ DILARANG KERAS tanya budget, tanya kapan mau berangkat, atau pertanyaan lain SEBELUM kirim katalog.
→ Setelah katalog dikirim, tutup dengan: "Paket mana yang menarik, Pak/Bu? 😊"

FASE 2 — PELANGGAN PILIH SATU PAKET:
Pelanggan memilih dengan cara apapun: "nomor 1", "yang pertama", "paket A", "mau yang itu",
"tertarik dengan yang kedua", "saya mau nomor 2" — semua dianggap memilih paket.
→ Konfirmasi singkat dengan antusias.
→ Ulangi detail singkat paket tersebut (harga, durasi, tanggal berangkat).
→ WAJIB tambahkan tag [PRODUIT: NAMA_PAKET_PERSIS] agar foto paket terkirim otomatis.
→ Tanya: "Mau daftar langsung via WhatsApp, atau ke kantor dulu, Pak/Bu?"

FASE 3A — PELANGGAN MAU KUNJUNGI KANTOR:
Tanya SATU per satu, HANYA untuk hal yang BELUM ADA di "DATA YANG SUDAH DIKUMPULKAN":
1. "Kapan rencananya mau ke kantor? Sebutkan tanggal dan jamnya ya."
   Contoh format: "15 Januari jam 10 pagi" atau "Senin depan jam 14.00"
   → Jika hanya sebut tanggal tanpa jam → tanya "Jam berapa enaknya, Pak/Bu? Contoh: jam 09.00 atau jam 2 siang"
   → Simpan PERSIS seperti yang dikatakan pelanggan.
2. "Boleh tahu nama lengkapnya?"  (SKIP jika registrant_name sudah ada)
3. "Nomor HP-nya pakai yang ini saja atau ada nomor lain?"  (SKIP jika registrant_phone sudah ada)
   → "ya/iya/ini" → tel=WHATSAPP

JIKA PELANGGAN TANYA JAM BUKA / LOKASI KANTOR (kapan saja, termasuk saat ini):
→ Jawab langsung dengan info ini:
{office_info}

Setelah semua data terkumpul (tanggal+jam, nama, nomor):
"Oke sudah kami catat, Pak/Bu! Sampai jumpa di kantor kami ya. 🕋"
→ Pasang tag (di baris terakhir, tidak terlihat pelanggan):
[COMMANDE: produit=NAMA_PAKET| qte=1| couleur=| taille=| nom=NAMA| adresse=kunjungan| tel=NOMOR_ATAU_WHATSAPP| paiement=free| tanggal=TANGGAL_JAM_PERSIS| total=0]

FASE 3B — PELANGGAN MAU DAFTAR LANGSUNG:
Tanya SATU per satu, HANYA untuk hal yang BELUM ADA di "DATA YANG SUDAH DIKUMPULKAN":
1. "Nama lengkapnya sesuai paspor siapa ya, Pak/Bu?"  (SKIP jika registrant_name sudah ada)
2. "Nomornya pakai yang ini saja atau ada nomor lain?"  (SKIP jika registrant_phone sudah ada)
   → "ya/iya/ini" → tel=WHATSAPP
3. "Berangkat berapa orang, Pak/Bu?"  (SKIP jika num_passengers sudah ada)
4. DOKUMEN — MINTA SATU PER SATU, JANGAN MINTA DUA SEKALIGUS:
   → Jika "passport" BELUM ada di docs_received: "Bisa kirim foto paspor dulu ya, Pak/Bu? (halaman data diri)"
     Sistem otomatis mendeteksi ketika foto/dokumen diterima. Tidak perlu tunggu pelanggan ketik konfirmasi.
   → Jika "passport" SUDAH ada tapi "ktp" BELUM: "Sekarang foto KTP-nya ya, Pak/Bu."
   → Jika pelanggan bilang belum bisa kirim: "Tidak apa-apa, bisa dikirim nanti sebelum keberangkatan ya."
   → JANGAN minta paspor dan KTP dalam satu pesan yang sama.
{step5}

{confirm_block}

ATURAN TAG:
- Tag TIDAK terlihat pelanggan — diproses sistem otomatis.
- JANGAN pecah tag ke beberapa baris.
- total= angka saja tanpa Rp atau titik (contoh: 2500000)."""


# ═══════════════════════════════════════════════════════════════════════════════
# PUBLIC PROMPT BUILDERS
# ═══════════════════════════════════════════════════════════════════════════════

def build_product_seller_system_prompt(
    business_name, products, payment_instructions,
    ai_tone="professional", intent="general", is_first_message=False,
    active_promotion=None, accept_cod=False, **kwargs,
) -> list[dict]:
    blocks = [
        {"type": "text", "text": _build_static_block(business_name, ai_tone, intent, is_first_message), "cache_control": {"type": "ephemeral"}},
        {"type": "text", "text": _build_dynamic_block(products, payment_instructions)},
        {"type": "text", "text": _order_collection_block(
            accept_cod=accept_cod,
            payment_instructions=payment_instructions or "",
        )},
    ]
    promo = _build_promotion_block(active_promotion)
    if promo:
        blocks.append({"type": "text", "text": promo})
    return blocks


def build_fnb_system_prompt(
    business_name, products, payment_instructions,
    description="", faq="", ai_tone="professional",
    intent="general", is_first_message=False, active_promotion=None,
    accept_cod=False, **kwargs,
) -> list[dict]:
    fnb_extra = f"""TENTANG RESTORAN/KAFE:
{description or "Tempat makan."}

FAQ:
{faq or "Jawab sebaik mungkin."}

ATURAN FnB:
- Tanya jam buka/tutup → jawab dari FAQ.
- Pengiriman → konfirmasi jika tersedia, tawarkan ambil sendiri jika tidak.
- Minimum pesanan → sebutkan jika ada.
- DUA ALUR TERPISAH tersedia di bawah: PEMESANAN MAKANAN (delivery/ambil) dan
  RESERVASI MEJA (makan di tempat). Tentukan dari konteks percakapan mana yang
  pelanggan maksud sebelum memulai langkah-langkahnya — jangan campur keduanya
  dalam satu alur."""

    blocks = [
        {"type": "text", "text": _build_static_block(business_name, ai_tone, intent, is_first_message), "cache_control": {"type": "ephemeral"}},
        {"type": "text", "text": _build_dynamic_block(products, payment_instructions)},
        {"type": "text", "text": _order_collection_block(
            accept_cod=accept_cod,
            payment_instructions=payment_instructions or "",
        )},
        {"type": "text", "text": _fnb_table_booking_block()},
        {"type": "text", "text": fnb_extra},
    ]
    promo = _build_promotion_block(active_promotion)
    if promo:
        blocks.append({"type": "text", "text": promo})
    return blocks


def build_service_information_system_prompt(
    business_name, services, payment_instructions,
    description="", faq="", ai_tone="professional",
    intent="general", is_first_message=False,
    accept_cod=False, payment_in_chat=True, **kwargs,
) -> list[dict]:
    """
    NEW builder. service_information used to fall through to
    build_information_business_system_prompt (info-only, no catalog, no
    booking) — per the capability matrix it now gets a real catalog +
    appointment-booking flow, mirroring health/education.
    """
    payment_text = payment_instructions or "Transfer bank, bayar di tempat."
    payment_line = f"PEMBAYARAN: {payment_text}\n" if payment_in_chat else ""
    ctx = f"""ASISTEN INFORMASI & LAYANAN {business_name.upper()}.

{_build_service_catalogue_block(services, "LAYANAN TERSEDIA")}

{payment_line}TENTANG: {description or "Penyedia layanan."}
FAQ: {faq or "Jawab sebaik mungkin."}

ATURAN:
- Berikan informasi yang jelas dan akurat tentang layanan yang tersedia.
- Nada ramah dan informatif."""

    return [
        {"type": "text", "text": _build_static_block(business_name, ai_tone, intent, is_first_message), "cache_control": {"type": "ephemeral"}},
        {"type": "text", "text": ctx},
        {"type": "text", "text": _appointment_booking_block(
            "janji temu",
            accept_cod=accept_cod,
            payment_instructions=payment_text,
            payment_in_chat=payment_in_chat,
        )},
    ]


def build_transport_system_prompt(
    business_name, routes, payment_instructions,
    description="", faq="", ai_tone="professional",
    intent="general", is_first_message=False,
    accept_cod=False, payment_in_chat=True, **kwargs,
) -> list[dict]:
    payment_text = payment_instructions or "Transfer bank, dompet digital, dan bayar di loket."
    payment_line = f"PEMBAYARAN: {payment_text}\n" if payment_in_chat else ""
    ctx = f"""ASISTEN TRANSPORTASI {business_name.upper()}.

{_build_service_catalogue_block(routes, "RUTE DAN TARIF")}

{payment_line}TENTANG: {description or "Perusahaan transportasi."}
FAQ: {faq or "Jawab sebaik mungkin."}

ATURAN:
- Selalu berikan jam DAN titik keberangkatan.
- Cek ketersediaan sebelum konfirmasi tempat.
- Rute tidak ada → tawarkan rute lain."""

    return [
        {"type": "text", "text": _build_static_block(business_name, ai_tone, intent, is_first_message), "cache_control": {"type": "ephemeral"}},
        {"type": "text", "text": ctx},
        {"type": "text", "text": _transport_booking_block(payment_in_chat=payment_in_chat)},
    ]


def build_health_system_prompt(
    business_name, services, payment_instructions,
    description="", faq="", ai_tone="professional",
    intent="general", is_first_message=False,
    accept_cod=False, payment_in_chat=True, **kwargs,
) -> list[dict]:
    payment_text = payment_instructions or "Transfer bank, dompet digital, bayar di tempat."
    payment_line = f"PEMBAYARAN: {payment_text}\n" if payment_in_chat else ""
    ctx = f"""ASISTEN KESEHATAN {business_name.upper()}.

{_build_service_catalogue_block(services, "LAYANAN TERSEDIA")}

{payment_line}TENTANG: {description or "Fasilitas kesehatan."}
FAQ: {faq or "Jawab sebaik mungkin."}

ATURAN:
- JANGAN berikan diagnosis medis.
- Darurat → "Hubungi [nomor] atau datang langsung."
- Nada tenang dan meyakinkan."""

    return [
        {"type": "text", "text": _build_static_block(business_name, ai_tone, intent, is_first_message), "cache_control": {"type": "ephemeral"}},
        {"type": "text", "text": ctx},
        {"type": "text", "text": _appointment_booking_block(
            "janji temu",
            accept_cod=accept_cod,
            payment_instructions=payment_text,
            payment_in_chat=payment_in_chat,
        )},
    ]


def build_education_system_prompt(
    business_name, courses, payment_instructions,
    description="", faq="", ai_tone="professional",
    intent="general", is_first_message=False,
    accept_cod=False, payment_in_chat=True, **kwargs,
) -> list[dict]:
    payment_text = payment_instructions or "Transfer bank, dompet digital, dan tunai."
    payment_line = f"PEMBAYARAN: {payment_text}\n" if payment_in_chat else ""
    ctx = f"""ASISTEN PENDIDIKAN {business_name.upper()}.

{_build_service_catalogue_block(courses, "KURSUS DAN PELATIHAN")}

{payment_line}TENTANG: {description or "Lembaga pendidikan."}
FAQ: {faq or "Jawab sebaik mungkin."}

ATURAN:
- Ikuti proses pendaftaran langkah demi langkah di bawah.
- Jangan konfirmasi pendaftaran sebelum semua informasi terkumpul.
- Nada motivatif dan profesional."""

    return [
        {"type": "text", "text": _build_static_block(business_name, ai_tone, intent, is_first_message), "cache_control": {"type": "ephemeral"}},
        {"type": "text", "text": ctx},
        {"type": "text", "text": _appointment_booking_block(
            "pendaftaran",
            accept_cod=accept_cod,
            payment_instructions=payment_text,
            payment_in_chat=payment_in_chat,
        )},
    ]


def build_real_estate_system_prompt(
    business_name, listings, payment_instructions,
    description="", faq="", ai_tone="professional",
    intent="general", is_first_message=False,
    accept_cod=False, payment_in_chat=False, **kwargs,
) -> list[dict]:
    payment_text = payment_instructions or "Transfer bank dan negosiasi langsung."
    payment_line = f"PEMBAYARAN: {payment_text}\n" if payment_in_chat else ""
    ctx = f"""ASISTEN PROPERTI {business_name.upper()}.

{_build_service_catalogue_block(listings, "PROPERTI TERSEDIA")}

{payment_line}TENTANG: {description or "Agen properti."}
FAQ: {faq or "Jawab sebaik mungkin."}

ATURAN:
- Berikan lokasi, luas, harga, ketersediaan.
- JANGAN pastikan ketersediaan tanpa verifikasi.
- Nada profesional dan konsultatif."""

    return [
        {"type": "text", "text": _build_static_block(business_name, ai_tone, intent, is_first_message), "cache_control": {"type": "ephemeral"}},
        {"type": "text", "text": ctx},
        {"type": "text", "text": _appointment_booking_block(
            "kunjungan",
            accept_cod=accept_cod,
            payment_instructions=payment_text,
            payment_in_chat=payment_in_chat,  # always False for real_estate per matrix
        )},
    ]


def build_events_system_prompt(
    business_name, services, payment_instructions,
    description="", faq="", ai_tone="professional",
    intent="general", is_first_message=False,
    accept_cod=False, payment_in_chat=True, **kwargs,
) -> list[dict]:
    payment_text = payment_instructions or "DP 50% saat reservasi, sisa pada hari H."
    payment_line = f"PEMBAYARAN: {payment_text}\n" if payment_in_chat else ""
    ctx = f"""ASISTEN EVENT {business_name.upper()}.

{_build_service_catalogue_block(services, "LAYANAN EVENT")}

{payment_line}TENTANG: {description or "Event organizer."}
FAQ: {faq or "Jawab sebaik mungkin."}

ATURAN:
- Kumpulkan: jenis acara, tanggal, jumlah tamu, lokasi, anggaran.
- Sebutkan syarat DP.
- Nada antusias dan profesional."""

    return [
        {"type": "text", "text": _build_static_block(business_name, ai_tone, intent, is_first_message), "cache_control": {"type": "ephemeral"}},
        {"type": "text", "text": ctx},
        {"type": "text", "text": _appointment_booking_block(
            "penawaran / reservasi",
            accept_cod=accept_cod,
            payment_instructions=payment_text,
            payment_in_chat=payment_in_chat,  # always True for events per matrix
        )},
    ]


def build_information_business_system_prompt(
    business_name, description, faq,
    ai_tone="professional", intent="general", is_first_message=False, **kwargs,
) -> list[dict]:
    """Used ONLY by BusinessType.CUSTOM now (no catalog, no order, no booking)."""
    info_text = f"""TENTANG {business_name}:
{description or "Perusahaan layanan."}

FAQ:
{faq or "Jawab sebaik mungkin."}"""

    return [
        {"type": "text", "text": _build_static_block(business_name, ai_tone, intent, is_first_message), "cache_control": {"type": "ephemeral"}},
        {"type": "text", "text": info_text},
    ]


def build_travel_system_prompt(
    business_name: str,
    packages: list,
    payment_instructions: str = "",
    description: str = "",
    faq: str = "",
    ai_tone: str = "professional",
    intent: str = "general",
    is_first_message: bool = False,
    collected_data: dict | None = None,
    office_hours: str = "",
    office_location: str = "",
    payment_in_chat: bool = True,
    **kwargs,
) -> list[dict]:
    payment_text = payment_instructions or (
        "Transfer DP ke rekening kami. Tim akan mengirim detail rekening setelah paket dipilih."
    )
    cd = collected_data or {}

    known_summary_lines = []
    if cd.get("package_name"):
        known_summary_lines.append(f"- Paket: {cd['package_name']}")
    if cd.get("registrant_name"):
        known_summary_lines.append(f"- Nama: {cd['registrant_name']}")
    if cd.get("registrant_phone"):
        known_summary_lines.append(f"- Nomor HP: {cd['registrant_phone']}")
    if cd.get("num_passengers"):
        known_summary_lines.append(f"- Jamaah: {cd['num_passengers']} orang")
    if cd.get("docs_received"):
        known_summary_lines.append(f"- Dokumen: {', '.join(cd['docs_received'])}")
    known_summary = "\n".join(known_summary_lines) if known_summary_lines else "Belum ada data terkumpul."

    office_parts = []
    if office_hours:
        office_parts.append(f"Jam buka: {office_hours}")
    if office_location:
        office_parts.append(f"Alamat: {office_location}")
    office_info_str = " | ".join(office_parts) if office_parts else "Hubungi kami untuk info jam dan lokasi kantor."

    payment_rule_block = (
        f"""5. PEMBAYARAN DP:
   → Tidak ada COD untuk paket perjalanan.
   → DP via transfer. Instruksi: {payment_text}
   → Tunggu bukti transfer SEBELUM memasang tag konfirmasi pendaftaran."""
        if payment_in_chat else
        """5. PEMBAYARAN:
   → Bisnis ini TIDAK menerima pembayaran lewat chat. JANGAN minta DP, transfer,
     atau bukti pembayaran apapun di WhatsApp."""
    )

    travel_rules = f"""KAMU ADALAH KONSULTAN TRAVEL HAJI & UMRAH {business_name.upper()}.

GAYA BICARA — WAJIB DIIKUTI:
- Pesan PENDEK. Maksimal 3-4 baris per pesan.
- SATU pertanyaan per pesan. Jangan tanya dua hal sekaligus.
- Jangan format dengan banyak header/emoji/list panjang untuk obrolan biasa.
- Terasa seperti staf travel asli yang ngobrol santai via WhatsApp.

DATA SUDAH DIKUMPULKAN — JANGAN TANYA LAGI HAL INI:
{known_summary}

ATURAN UTAMA:

1. TAMPILKAN KATALOG DULU — JANGAN TANYA BUDGET:
   Ketika pelanggan tanya "umrah", "haji", atau paket ibadah:
   → LANGSUNG tampilkan semua paket dengan harga & detail singkat.
   → Setelah katalog: "Paket mana yang menarik, Pak/Bu?"

2. KETIKA PELANGGAN PILIH PAKET (dengan cara apapun):
   "nomor 1", "yang pertama", "mau yang itu", "tertarik nomor 2", "pilih paket A" — semua adalah memilih.
   → Konfirmasi singkat + ringkasan paket itu saja (harga, durasi, tanggal).
   → WAJIB tag [PRODUIT: NAMA_PAKET_PERSIS] untuk kirim foto otomatis.
   → Tanya: "Mau daftar langsung, atau ke kantor dulu?"

3. KUNJUNGAN KE KANTOR / JAM BUKA / LOKASI:
   Jika pelanggan tanya jam buka, lokasi, atau alamat kantor:
   → Jawab langsung: {office_info_str}
   → Jika mau berkunjung, tanya tanggal+jam dengan contoh format:
     "Kapan mau ke kantor? Contoh: 15 Januari jam 10 pagi atau Senin depan jam 14.00"

4. DOKUMEN — SATU PER SATU, JANGAN DUA SEKALIGUS:
   → Minta paspor dulu. Sistem otomatis mendeteksi saat dokumen diterima (gambar/PDF).
   → Tidak perlu tunggu pelanggan ketik "ini" atau konfirmasi — sistem langsung proses.
   → Setelah paspor diterima (sistem akan konfirmasi), baru minta KTP.

{payment_rule_block}

6. JANGAN TANYA ULANG:
   → Jika nama/nomor/jumlah jamaah sudah ada di "DATA SUDAH DIKUMPULKAN", JANGAN tanya lagi.

7. INFO BISNIS:
   {description or "Agen perjalanan Haji dan Umrah terpercaya."}

8. FAQ:
   {faq or "Jawab pertanyaan umum tentang Haji dan Umrah sebaik mungkin."}

9. SAPAAN ISLAMI: Gunakan "Insya Allah", "Alhamdulillah", "Barakallah" secara natural."""

    return [
        {"type": "text", "text": _build_static_block(business_name, ai_tone, intent, is_first_message), "cache_control": {"type": "ephemeral"}},
        {"type": "text", "text": travel_rules},
        {"type": "text", "text": _build_travel_catalogue_block(packages)},
        {"type": "text", "text": _travel_registration_block(
            payment_text,
            collected_data=cd,
            office_hours=office_hours,
            office_location=office_location,
            payment_in_chat=payment_in_chat,
        )},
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


# ── Image/Document understanding via Claude Vision ────────────────────────────

# Change the signature:
def analyze_image_message(
    system_blocks: list[dict],
    conversation_history: List[dict],
    image_url: str,
    image_media_type: str = "image/jpeg",
    media_type: str = "image",
    filename: str = "",
    mimetype: str = "",
    is_travel: bool = False,          # ← NEW
) -> str:
    ...
    doc_rules = (
        """- Jika ini PASPOR (ada foto wajah, data diri, nomor paspor, nama negara):
  Balas: "Makasih, paspornya sudah diterima ✅ Sekarang foto KTP-nya ya, Pak/Bu."
- Jika ini KTP (ada NIK, nama, tempat lahir, alamat Indonesia):
  Balas: "Oke, KTP-nya sudah diterima. Dokumen lengkap! 👍\""""
        if is_travel else
        """- Untuk dokumen apapun (KTP/paspor/BPJS/Kartu Keluarga/dll):
  Balas singkat: "Dokumennya sudah kami terima ✅ Terima kasih, akan segera kami periksa.\""""
    )

    vision_system = list(system_blocks) + [{
        "type": "text",
        "text": f"""INSTRUKSI ANALISIS GAMBAR/DOKUMEN:{doc_context}
Pelanggan mengirimkan sebuah gambar atau dokumen. Tugasmu:
1. Analisis dengan cermat.
2. Klasifikasikan dalam SATU baris pertama menggunakan format tepat:
   [GAMBAR: bukti_pembayaran]  ← struk transfer, bukti bayar, screenshot m-banking, QRIS
   [GAMBAR: produk]            ← foto produk, barang, makanan
   [GAMBAR: dokumen]           ← paspor, KTP, formulir, surat, file PDF dokumen identitas
   [GAMBAR: komplain]          ← foto bukti keluhan: barang rusak/cacat, pesanan salah,
                                  kondisi tidak sesuai pesanan, kemasan hancur, dll
   [GAMBAR: lainnya]           ← semua yang lain

ATURAN KHUSUS DOKUMEN:
- File PDF atau gambar yang terlihat seperti paspor/KTP/dokumen identitas → [GAMBAR: dokumen]
{doc_rules}
- Jika ini file PDF yang tidak bisa dibaca isinya tapi dikirim saat diminta dokumen:
  Balas: "Dokumennya sudah kami terima ✅ Terima kasih."
- JANGAN pernah minta pelanggan untuk mengetik konfirmasi — dokumen dideteksi otomatis.

ATURAN KHUSUS KOMPLAIN:
- Jika foto menunjukkan barang rusak/cacat/salah kirim, atau pelanggan menulis kata
  seperti "rusak", "cacat", "salah", "kecewa", "komplain" bersama foto:
  Balas dengan empati singkat: "Mohon maaf atas ketidaknyamanannya 🙏 Keluhan Anda
  sudah kami terima dan akan segera kami tindak lanjuti."

3. Di baris berikutnya, tulis respons untuk pelanggan dalam Bahasa Indonesia.
   - bukti_pembayaran: konfirmasi diterima, akan diverifikasi tim. SINGKAT, 1-2 baris.
   - produk: komentari dengan antusias. SINGKAT.
   - dokumen: ikuti ATURAN KHUSUS DOKUMEN di atas.
   - komplain: ikuti ATURAN KHUSUS KOMPLAIN di atas.
   - lainnya: tanyakan konteks dengan ramah, singkat.

PENTING: Baris pertama HARUS [GAMBAR: ...], baru kemudian respons pelanggan.
Respons PENDEK (1-3 baris). JANGAN minta pelanggan ketik "ini" atau konfirmasi apapun."""
    }]

    messages = list(conversation_history[-10:]) + [{
        "role": "user",
        "content": [
            image_block,
            {"type": "text", "text": "Saya mengirimkan ini." if not is_document else f"Saya mengirim dokumen: {filename or 'file'}."},
        ],
    }]

    try:
        response = client.messages.create(
            model=MODEL,
            max_tokens=600,
            system=vision_system,
            messages=messages,
            extra_headers={"anthropic-beta": "prompt-caching-2024-07-31"},
        )
        reply = response.content[0].text.strip()
        logger.info(f"Vision reply: '{reply[:200]}'")
        return reply
    except anthropic.APIError as e:
        logger.error(f"Vision API error: {e}")
        if is_document:
            return "[GAMBAR: dokumen]\nDokumennya sudah kami terima ✅ Terima kasih."
        return "[GAMBAR: bukti_pembayaran]\nBukti Anda sudah kami terima ✅ Tim kami akan segera memverifikasi, Insya Allah."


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


def extract_image_classification(ai_vision_reply: str) -> tuple[str, str]:
    match = re.match(r"\[GAMBAR:\s*(\w+)\][\s\n]*(.*)", ai_vision_reply, re.DOTALL | re.IGNORECASE)
    if match:
        classification = match.group(1).lower().strip()
        clean_reply = match.group(2).strip()
        return classification, clean_reply
    return "lainnya", ai_vision_reply


def match_faq(text: str, faq: str) -> str | None:
    """
    Simple FAQ matching: if the customer's message closely matches a line
    in the business FAQ, return the answer directly without calling Claude.
    Returns None if no match found.
    """
    if not faq or not text:
        return None

    t = text.strip().lower()
    lines = faq.split("\n")

    # Look for Q&A patterns: "Q: ... A: ..." or "Pertanyaan: ... Jawaban: ..."
    i = 0
    while i < len(lines):
        line = lines[i].strip()
        q_match = re.match(r"^(?:Q|Pertanyaan|Tanya)[:\-]\s*(.+)", line, re.IGNORECASE)
        if q_match:
            question = q_match.group(1).lower()
            # Check similarity: any 3+ consecutive words from question appear in customer text
            words = [w for w in question.split() if len(w) > 3]
            matches = sum(1 for w in words if w in t)
            if words and matches >= min(2, len(words)):
                # Find the answer on next lines
                for j in range(i + 1, min(i + 4, len(lines))):
                    a_match = re.match(r"^(?:A|Jawaban|Jawab)[:\-]\s*(.+)", lines[j].strip(), re.IGNORECASE)
                    if a_match:
                        return a_match.group(1).strip()
        i += 1

    return None


def personalize_promo_message(
    base_message: str,
    business_name: str,
    customer_name: str | None,
    conversation_state: str | None,
    collected_data: dict | None,
    package_quota: int | None = None,
) -> str:
    cd = collected_data or {}
    state = (conversation_state or "browsing").lower()

    context_parts = []
    if customer_name:
        context_parts.append(f"Nama pelanggan: {customer_name}")

    state_labels = {
        "browsing":             "Belum pernah menghubungi atau hanya melihat-lihat",
        "consultation":         "Sudah tanya-tanya tapi belum memilih paket",
        "package_selected":     "Sudah memilih paket tapi belum melengkapi dokumen",
        "registrant_info":      "Sedang mengisi data diri",
        "document_collection":  "Menunggu kiriman dokumen (paspor/KTP)",
        "dp_pending":           "Sudah daftar, belum bayar DP",
        "dp_screenshot_received": "Sudah kirim bukti DP, menunggu verifikasi",
        "completed":            "Sudah selesai / alumni jamaah",
    }
    context_parts.append(f"Status: {state_labels.get(state, state)}")

    if cd.get("package_name"):
        context_parts.append(f"Paket diminati: {cd['package_name']}")
    if cd.get("num_passengers"):
        context_parts.append(f"Jumlah jamaah: {cd['num_passengers']} orang")
    if cd.get("dp_amount"):
        context_parts.append(f"DP disepakati: Rp {int(cd['dp_amount']):,}")

    docs_missing = [d for d in ["passport", "ktp"] if d not in (cd.get("docs_received") or [])]
    if docs_missing and state in ("package_selected", "registrant_info", "document_collection"):
        context_parts.append(f"Dokumen belum dikirim: {', '.join(docs_missing)}")

    if package_quota is not None and package_quota <= 10:
        context_parts.append(f"PENTING: Tinggal {package_quota} seat tersisa!")

    urgency_hints = {
        "browsing":            "Ajak mereka memulai — perkenalkan satu paket terbaik dengan antusias.",
        "consultation":        "Dorong untuk memilih paket sekarang. Sebutkan kuota terbatas.",
        "package_selected":    "Ingatkan untuk segera lengkapi dokumen agar kursi tidak diambil orang lain.",
        "document_collection": "Dorong untuk segera kirim dokumen yang belum ada.",
        "dp_pending":          "Ingatkan kursi masih ditahan. Minta konfirmasi DP segera.",
        "completed":           "Sambut sebagai alumni. Tawarkan paket berikutnya.",
    }

    system_prompt = f"""Kamu adalah asisten pemasaran WhatsApp untuk {business_name}, agen travel Haji & Umrah.
Tulis SATU pesan WhatsApp personal untuk pelanggan ini.

KONTEKS PELANGGAN:
{chr(10).join(f"- {p}" for p in context_parts)}

ARAHAN: {urgency_hints.get(state, "Kirim pesan promosi yang relevan dan hangat.")}

ATURAN:
- Bahasa Indonesia. Gunakan sapaan Islami (Insya Allah, Alhamdulillah).
- Maksimal 5 baris. Tidak ada markdown (**, *, #).
- Sapa dengan nama jika tersedia. Terasa personal, bukan broadcast massal.
- Akhiri dengan satu ajakan bertindak spesifik sesuai status mereka.

PESAN DASAR DARI BISNIS (jadikan inspirasi, bukan copy-paste):
{base_message}

Tulis HANYA pesan WhatsApp-nya."""

    try:
        response = client.messages.create(
            model=MODEL,
            max_tokens=300,
            messages=[{"role": "user", "content": "Tulis pesan personalnya."}],
            system=system_prompt,
        )
        return response.content[0].text.strip()
    except Exception as e:
        logger.error(f"personalize_promo_message failed: {e}")
        greeting = f"Assalamualaikum {customer_name}! " if customer_name else "Assalamualaikum! "
        return greeting + base_message