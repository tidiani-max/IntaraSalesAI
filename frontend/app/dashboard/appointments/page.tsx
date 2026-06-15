"use client";
import { useEffect, useState, useRef } from "react";
import { appointmentsApi, authApi } from "@/lib/api";
import { Appointment, AppointmentStatus, PaymentStatus, AppointmentType, Business } from "@/types";
import toast from "react-hot-toast";
import Cookies from "js-cookie";

const G    = "#1B4332";
const GOLD = "#D4AF37";
const NAVY = "#1B2A6B";
const TEAL = "#2A9D8F";
const C = { border: "#E5E7EB", bg: "#F9FAFB", muted: "#6B7280", text: "#111827", white: "#FFFFFF" };

const STATUS: Record<AppointmentStatus, { label: string; color: string; bg: string; border: string }> = {
  pending:   { label: "⏳ Menunggu",     color: "#92400E", bg: "#FFFBEB", border: "#FDE68A" },
  confirmed: { label: "✅ Dikonfirmasi", color: "#065F46", bg: "#ECFDF5", border: "#6EE7B7" },
  done:      { label: "🏁 Selesai",      color: "#1E40AF", bg: "#EFF6FF", border: "#BFDBFE" },
  cancelled: { label: "❌ Dibatalkan",   color: "#991B1B", bg: "#FEF2F2", border: "#FECACA" },
};

const PAYMENT_STATUS: Record<PaymentStatus, { label: string; color: string; bg: string; border: string }> = {
  pending:             { label: "⏳ Menunggu Bayar",  color: "#92400E", bg: "#FFFBEB", border: "#FDE68A" },
  screenshot_received: { label: "📷 Bukti Diterima",  color: "#1E40AF", bg: "#EFF6FF", border: "#BFDBFE" },
  paid:                { label: "✅ Lunas",            color: "#065F46", bg: "#ECFDF5", border: "#6EE7B7" },
  free:                { label: "🆓 Gratis",           color: "#6D28D9", bg: "#F5F3FF", border: "#C4B5FD" },
  cod:                 { label: "🤝 COD",              color: "#065F46", bg: "#ECFDF5", border: "#6EE7B7" },
};

const SOURCE_BADGE: Record<string, { label: string; color: string; bg: string }> = {
  whatsapp:    { label: "💬 WhatsApp",        color: "#065F46", bg: "#DCFCE7" },
  walk_in:     { label: "🏢 Kunjungan Kantor", color: "#1E40AF", bg: "#DBEAFE" },
  pendaftaran: { label: "📝 Pendaftaran",      color: "#6D28D9", bg: "#F5F3FF" },
};

function getAppointmentSource(appt: Appointment): string {
  if (appt.appointment_type === "walk_in") return "walk_in";
  const notes = (appt.notes || "").toLowerCase();
  if (
    notes.includes("pendaftaran") ||
    appt.service_name.toLowerCase().includes("umrah") ||
    appt.service_name.toLowerCase().includes("haji")
  ) {
    return "pendaftaran";
  }
  return "whatsapp";
}

const MAIN_TABS = [
  { key: "all",       label: "Semua" },
  { key: "pending",   label: "⏳ Menunggu" },
  { key: "confirmed", label: "✅ Dikonfirmasi" },
  { key: "done",      label: "🏁 Selesai" },
];

// ── Helpers ───────────────────────────────────────────────────────────────────
function getBusinessId(): string | null {
  try {
    const token = Cookies.get("access_token");
    if (!token) return null;
    return JSON.parse(atob(token.split(".")[1])).sub || null;
  } catch { return null; }
}
function logoKey(id: string | null) { return id ? `intara_logo_${id}` : "intara_logo_unknown"; }

function formatPhone(raw: string | null | undefined): string {
  if (!raw) return "—";
  return raw.split("@")[0].split(":")[0];
}
function waLink(raw: string | null | undefined): string {
  return formatPhone(raw).replace(/[^0-9]/g, "");
}
function timeAgo(d: string): string {
  const diff = Date.now() - new Date(d).getTime();
  const m = Math.floor(diff / 60000), h = Math.floor(diff / 3600000), day = Math.floor(diff / 86400000);
  if (m < 1) return "Baru saja";
  if (m < 60) return `${m} menit lalu`;
  if (h < 24) return `${h} jam lalu`;
  if (day === 1) return "Kemarin";
  return new Date(d).toLocaleDateString("id-ID", { day: "2-digit", month: "short" });
}
function formatScheduled(d?: string | null): string {
  if (!d) return "—";
  const dt = new Date(d);
  if (dt.getHours() === 0 && dt.getMinutes() === 0) {
    return dt.toLocaleDateString("id-ID", { weekday: "short", day: "2-digit", month: "long" }) + " (jam belum dikonfirmasi)";
  }
  return dt.toLocaleDateString("id-ID", { weekday: "short", day: "2-digit", month: "long", hour: "2-digit", minute: "2-digit" });
}
function formatAmount(amount?: number | null): string {
  if (!amount || amount === 0) return "—";
  return `Rp ${Number(amount).toLocaleString("id-ID")}`;
}

// ── Logo uploader ─────────────────────────────────────────────────────────────
function LogoUploader({ current, onLogo }: { current?: string; onLogo: (url: string) => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return;
    if (file.size > 2 * 1024 * 1024) { toast.error("Gambar terlalu besar (maks 2 MB)"); return; }
    setUploading(true);
    const reader = new FileReader();
    reader.onload = (ev) => { onLogo(ev.target?.result as string); setUploading(false); toast.success("Logo tersimpan!"); };
    reader.readAsDataURL(file);
  };
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
      <input ref={inputRef} type="file" accept="image/*" onChange={handleFile} style={{ display: "none" }} />
      {current && <img src={current} alt="logo" style={{ height: 32, width: 32, borderRadius: 6, objectFit: "cover", border: `1px solid ${C.border}` }} />}
      <button onClick={() => inputRef.current?.click()} disabled={uploading}
        style={{ background: C.bg, border: `1px solid ${C.border}`, borderRadius: 8, padding: "6px 12px", fontSize: 12, fontWeight: 600, cursor: "pointer", color: C.muted }}>
        {uploading ? "..." : current ? "✏️ Ganti Logo" : "📷 Logo"}
      </button>
    </div>
  );
}

// ── Invoice builder ───────────────────────────────────────────────────────────
function buildInvoiceHtml(appt: Appointment, business: Business, logoDataUrl?: string): string {
  const date = new Date(appt.created_at).toLocaleDateString("id-ID", {
    day: "2-digit", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit",
  });
  const scheduled = appt.scheduled_at ? formatScheduled(appt.scheduled_at) : "Akan dikonfirmasi";
  const statusLabel: Record<string, string> = { pending: "Menunggu", confirmed: "Dikonfirmasi", done: "Selesai", cancelled: "Dibatalkan" };
  const payLabel: Record<string, string> = { pending: "Menunggu Pembayaran", screenshot_received: "Bukti Diterima", paid: "Lunas", free: "Gratis", cod: "COD (Bayar di Tempat)" };
  const sourceLabel = appt.appointment_type === "walk_in" ? "🏢 Kunjungan Kantor" : "💬 WhatsApp";
  const logoSection = logoDataUrl
    ? `<img src="${logoDataUrl}" alt="${business.name}" style="height:64px;width:auto;object-fit:contain;display:block;margin:0 auto 10px;" />`
    : `<div style="width:64px;height:64px;background:#1B2A6B;border-radius:12px;display:flex;align-items:center;justify-content:center;margin:0 auto 10px;font-size:28px;font-weight:900;color:#2A9D8F;line-height:64px;text-align:center;">${business.name.charAt(0).toUpperCase()}</div>`;

  return `<!DOCTYPE html><html lang="id"><head><meta charset="UTF-8"/>
  <title>Konfirmasi — ${appt.service_name}</title>
  <link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700&family=Outfit:wght@400;600;700;800;900&display=swap" rel="stylesheet">
  <style>*{margin:0;padding:0;box-sizing:border-box;}body{font-family:'Outfit',sans-serif;background:#F3F4F6;display:flex;justify-content:center;padding:24px 16px;}@media print{body{background:white;padding:0;}.no-print{display:none!important;}}.card{background:white;max-width:420px;width:100%;border-radius:20px;overflow:hidden;box-shadow:0 8px 40px rgba(0,0,0,.12);}.header{background:linear-gradient(135deg,#1B2A6B,#2A9D8F);padding:28px 24px 24px;text-align:center;}.biz{font-family:'Playfair Display',serif;font-size:26px;color:white;margin-bottom:4px;}.body{padding:24px;}.row{display:flex;justify-content:space-between;padding:10px 0;border-bottom:1px solid #F3F4F6;font-size:13px;}.label{color:#6B7280;}.val{font-weight:700;color:#111827;text-align:right;max-width:60%;}.total-bar{display:flex;justify-content:space-between;align-items:center;background:#EEF2FF;border:1px solid #C7D2FE;border-radius:12px;padding:14px 16px;margin:20px 0;}.total-val{font-family:'Playfair Display',serif;font-size:22px;color:#1B2A6B;}hr{border:none;border-top:1px dashed #E5E7EB;margin:20px 0;}.footer{text-align:center;font-size:12px;color:#D1D5DB;padding-bottom:4px;}.print-btn{display:block;width:calc(100% - 48px);margin:0 24px 24px;background:#1B2A6B;color:white;border:none;padding:14px;border-radius:12px;font-size:15px;font-weight:700;cursor:pointer;}</style></head><body>
  <div class="card">
    <div class="header">${logoSection}<div class="biz">${business.name}</div><div style="font-size:13px;color:rgba(255,255,255,.7);margin-top:4px;">${appt.appointment_type === "walk_in" ? "Jadwal Kunjungan Kantor" : "Konfirmasi Pendaftaran"}</div></div>
    <div class="body">
      <div class="row"><span class="label">Sumber</span><span class="val">${sourceLabel}</span></div>
      <div class="row"><span class="label">Layanan</span><span class="val">${appt.service_name}</span></div>
      <div class="row"><span class="label">Tanggal</span><span class="val">${scheduled}</span></div>
      ${appt.customer_name ? `<div class="row"><span class="label">Nama</span><span class="val">${appt.customer_name}</span></div>` : ""}
      ${appt.customer_phone ? `<div class="row"><span class="label">Telepon</span><span class="val">${formatPhone(appt.customer_phone)}</span></div>` : ""}
      <div class="row"><span class="label">Status</span><span class="val">${statusLabel[appt.status] || appt.status}</span></div>
      <div class="row"><span class="label">Pembayaran</span><span class="val">${payLabel[appt.payment_status] || appt.payment_status}</span></div>
      ${appt.payment_method ? `<div class="row"><span class="label">Metode</span><span class="val" style="text-transform:capitalize;">${appt.payment_method === "cod" ? "COD (Bayar di Tempat)" : appt.payment_method}</span></div>` : ""}
      ${appt.notes ? `<div class="row"><span class="label">Catatan</span><span class="val">${appt.notes.replace("Via WhatsApp.", "").replace(/\[.*?\]/g, "").trim()}</span></div>` : ""}
      ${Number(appt.payment_amount) > 0 ? `
      <div class="total-bar">
        <span style="font-weight:700;font-size:14px;">Total</span>
        <span class="total-val">Rp ${Number(appt.payment_amount).toLocaleString("id-ID")}</span>
      </div>` : ""}
      <div class="row" style="border:none;"><span class="label">Dibuat</span><span class="val">${date}</span></div>
      <hr/><div class="footer">Didukung oleh <strong style="color:#2A9D8F;">Intara Sales AI</strong></div>
    </div>
    <button class="print-btn no-print" onclick="window.print()">🖨️ Cetak</button>
  </div></body></html>`;
}

function openInvoice(appt: Appointment, business: Business, logoDataUrl?: string) {
  const win = window.open("", "_blank", "width=520,height=800,scrollbars=yes");
  if (win) { win.document.write(buildInvoiceHtml(appt, business, logoDataUrl)); win.document.close(); }
}

// ── Walk-in booking form ──────────────────────────────────────────────────────
interface WalkInForm {
  service_name: string;
  customer_name: string;
  customer_phone: string;
  scheduled_at: string;
  payment_amount: string;
  payment_method: string;
  notes: string;
  staff_notes: string;
}

function WalkInModal({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: (appt: Appointment) => void;
}) {
  const [form, setForm] = useState<WalkInForm>({
    service_name: "",
    customer_name: "",
    customer_phone: "",
    scheduled_at: "",
    payment_amount: "",
    payment_method: "transfer",
    notes: "",
    staff_notes: "",
  });
  const [saving, setSaving] = useState(false);

  const set = (k: keyof WalkInForm, v: string) => setForm(prev => ({ ...prev, [k]: v }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.service_name.trim() || !form.customer_name.trim() || !form.customer_phone.trim()) {
      toast.error("Layanan, nama, dan nomor telepon wajib diisi.");
      return;
    }
    setSaving(true);
    try {
      const payload: any = {
        appointment_type: "walk_in",
        service_name: form.service_name.trim(),
        customer_name: form.customer_name.trim(),
        customer_phone: form.customer_phone.trim(),
        notes: form.notes.trim() || undefined,
        staff_notes: form.staff_notes.trim() || undefined,
        payment_method: form.payment_method || undefined,
      };
      if (form.scheduled_at) payload.scheduled_at = new Date(form.scheduled_at).toISOString();
      if (form.payment_amount) payload.payment_amount = parseFloat(form.payment_amount.replace(/[^0-9.]/g, ""));
      const res = await appointmentsApi.create(payload);
      toast.success("✅ Janji kunjungan berhasil dibuat!");
      onCreated(res.data);
      onClose();
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || "Gagal membuat janji.");
    } finally {
      setSaving(false);
    }
  };

  const inputStyle: React.CSSProperties = {
    width: "100%", padding: "10px 14px", borderRadius: 10,
    border: `1.5px solid ${C.border}`, fontSize: 14,
    outline: "none", boxSizing: "border-box", fontFamily: "inherit",
  };
  const labelStyle: React.CSSProperties = {
    display: "block", fontSize: 12, fontWeight: 700,
    color: C.muted, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 6,
  };

  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.55)", zIndex: 2000, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
      <div onClick={e => e.stopPropagation()} style={{ background: C.white, borderRadius: 24, width: "100%", maxWidth: 540, maxHeight: "92vh", overflowY: "auto", boxShadow: "0 20px 60px rgba(0,0,0,0.25)" }}>
        {/* Header */}
        <div style={{ padding: "22px 28px 18px", borderBottom: `1px solid ${C.border}`, background: "#EEF2FF", borderRadius: "24px 24px 0 0", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <p style={{ fontSize: 11, color: "#6366F1", fontWeight: 700, textTransform: "uppercase", letterSpacing: 1, margin: 0 }}>Kunjungan Kantor</p>
            <h2 style={{ fontSize: 20, fontWeight: 900, color: NAVY, margin: "4px 0 0" }}>🏢 Buat Janji Temu Baru</h2>
          </div>
          <button onClick={onClose} style={{ background: C.border, border: "none", borderRadius: "50%", width: 34, height: 34, cursor: "pointer", fontSize: 16, color: C.muted }}>✕</button>
        </div>

        <form onSubmit={handleSubmit} style={{ padding: 28, display: "flex", flexDirection: "column", gap: 20 }}>
          {/* Info banner */}
          <div style={{ background: "#EEF2FF", border: "1px solid #C7D2FE", borderRadius: 12, padding: "12px 16px" }}>
            <p style={{ fontSize: 13, color: NAVY, margin: 0, lineHeight: 1.6 }}>
              <strong>Untuk pelanggan yang ingin berkunjung ke kantor.</strong><br />
              Setelah dikonfirmasi, pelanggan akan menerima pesan WhatsApp otomatis.
            </p>
          </div>

          {/* Service */}
          <div>
            <label style={labelStyle}>Layanan / Tujuan Kunjungan *</label>
            <input value={form.service_name} onChange={e => set("service_name", e.target.value)}
              placeholder="Contoh: Konsultasi Paket Umrah Reguler"
              style={inputStyle} required />
          </div>

          {/* Customer */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
            <div>
              <label style={labelStyle}>Nama Lengkap *</label>
              <input value={form.customer_name} onChange={e => set("customer_name", e.target.value)}
                placeholder="Budi Santoso" style={inputStyle} required />
            </div>
            <div>
              <label style={labelStyle}>Nomor WhatsApp *</label>
              <input value={form.customer_phone} onChange={e => set("customer_phone", e.target.value)}
                placeholder="08123456789" style={inputStyle} required />
            </div>
          </div>

          {/* Scheduled */}
          <div>
            <label style={labelStyle}>Tanggal & Jam Kunjungan</label>
            <input type="datetime-local" value={form.scheduled_at} onChange={e => set("scheduled_at", e.target.value)}
              style={inputStyle} />
            <p style={{ fontSize: 11, color: C.muted, marginTop: 4 }}>Kosongkan jika belum ditentukan — bisa diubah nanti.</p>
          </div>

          {/* Payment */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
            <div>
              <label style={labelStyle}>Biaya Konsultasi (Rp)</label>
              <input value={form.payment_amount} onChange={e => set("payment_amount", e.target.value)}
                placeholder="0 = gratis" style={inputStyle} />
            </div>
            <div>
              <label style={labelStyle}>Metode Pembayaran</label>
              <select value={form.payment_method} onChange={e => set("payment_method", e.target.value)}
                style={{ ...inputStyle, background: C.white }}>
                <option value="transfer">Transfer Bank</option>
                <option value="cod">COD (Bayar di Kantor)</option>
                <option value="cash">Tunai</option>
              </select>
            </div>
          </div>

          {/* Notes */}
          <div>
            <label style={labelStyle}>Catatan untuk Pelanggan</label>
            <textarea value={form.notes} onChange={e => set("notes", e.target.value)}
              placeholder="Catatan yang akan dikirim ke pelanggan via WhatsApp…"
              style={{ ...inputStyle, minHeight: 80, resize: "vertical" }} />
          </div>

          <div>
            <label style={labelStyle}>Catatan Internal (tidak dikirim ke pelanggan)</label>
            <textarea value={form.staff_notes} onChange={e => set("staff_notes", e.target.value)}
              placeholder="Catatan internal staf…"
              style={{ ...inputStyle, minHeight: 64, resize: "vertical", background: "#FFFBEB", borderColor: "#FDE68A" }} />
          </div>

          {/* Submit */}
          <div style={{ display: "flex", gap: 12 }}>
            <button type="button" onClick={onClose}
              style={{ flex: 1, padding: 14, borderRadius: 12, background: C.white, border: `2px solid ${C.border}`, fontWeight: 700, cursor: "pointer", fontSize: 14, color: C.muted }}>
              Batal
            </button>
            <button type="submit" disabled={saving}
              style={{ flex: 2, padding: 14, borderRadius: 12, background: saving ? "#9CA3AF" : NAVY, color: C.white, border: "none", fontWeight: 900, cursor: saving ? "not-allowed" : "pointer", fontSize: 15 }}>
              {saving ? "Menyimpan…" : "🏢 Buat Janji Kunjungan"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Screenshot modal ──────────────────────────────────────────────────────────
function ScreenshotModal({ url, onClose }: { url: string; onClose: () => void }) {
  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.85)", zIndex: 2000, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
      <div onClick={e => e.stopPropagation()} style={{ background: C.white, borderRadius: 20, overflow: "hidden", maxWidth: 520, width: "100%", boxShadow: "0 20px 60px rgba(0,0,0,0.5)" }}>
        <div style={{ padding: "16px 20px", borderBottom: `1px solid ${C.border}`, display: "flex", justifyContent: "space-between", alignItems: "center", background: "#EFF6FF" }}>
          <span style={{ fontWeight: 800, fontSize: 15, color: "#1E40AF" }}>📷 Bukti Pembayaran</span>
          <button onClick={onClose} style={{ background: C.border, border: "none", borderRadius: "50%", width: 30, height: 30, cursor: "pointer", fontSize: 16, color: C.muted }}>✕</button>
        </div>
        <div style={{ padding: 20 }}>
          <div style={{ background: "#DBEAFE", borderRadius: 12, padding: "40px 20px", textAlign: "center", marginBottom: 12 }}>
            <div style={{ fontSize: 56, marginBottom: 12 }}>📄</div>
            <p style={{ color: "#1E40AF", fontWeight: 800, fontSize: 15, marginBottom: 6 }}>File WhatsApp Terenkripsi</p>
            <p style={{ color: "#6B7280", fontSize: 12, lineHeight: 1.6 }}>Klik tombol di bawah untuk membuka file aslinya.</p>
          </div>
          <a href={url} target="_blank" rel="noopener noreferrer"
            style={{ display: "block", marginTop: 12, textAlign: "center", padding: 10, background: NAVY, color: C.white, borderRadius: 10, fontWeight: 700, fontSize: 13, textDecoration: "none" }}>
            🔗 Buka di Tab Baru
          </a>
        </div>
      </div>
    </div>
  );
}

function EmptyState({ onNew }: { onNew: () => void }) {
  return (
    <div style={{ background: C.white, borderRadius: 20, border: `1px solid ${C.border}`, padding: "80px 40px", textAlign: "center" }}>
      <div style={{ fontSize: 64, marginBottom: 16 }}>📅</div>
      <h2 style={{ fontSize: 20, fontWeight: 800, color: NAVY, marginBottom: 8 }}>Belum ada janji temu</h2>
      <p style={{ color: C.muted, maxWidth: 400, margin: "0 auto 24px", lineHeight: 1.6 }}>
        Janji dari WhatsApp muncul otomatis di sini. Atau buat janji kunjungan kantor secara manual.
      </p>
      <button onClick={onNew}
        style={{ background: NAVY, color: C.white, border: "none", borderRadius: 12, padding: "14px 28px", fontWeight: 800, fontSize: 15, cursor: "pointer" }}>
        🏢 Buat Janji Kunjungan Kantor
      </button>
    </div>
  );
}

// ── Detail panel ──────────────────────────────────────────────────────────────
function DetailPanel({
  appt, business, logoDataUrl, onClose,
  onConfirmPayment, onConfirm, onDone, onCancel, acting,
}: {
  appt: Appointment; business: Business | null; logoDataUrl?: string;
  onClose: () => void;
  onConfirmPayment: (id: string) => Promise<void>;
  onConfirm: (id: string) => Promise<void>;
  onDone: (id: string) => Promise<void>;
  onCancel: (id: string) => Promise<void>;
  acting: string | null;
}) {
  const [showScreenshot, setShowScreenshot] = useState(false);
  const st  = STATUS[appt.status];
  const pst = PAYMENT_STATUS[appt.payment_status] ?? PAYMENT_STATUS.pending;
  const src = SOURCE_BADGE[getAppointmentSource(appt)];
  const isActing    = acting === appt.id;
  const isWalkIn    = appt.appointment_type === "walk_in";
  const canConfirm  = appt.status === "pending";
  const canDone     = appt.status === "confirmed";
  const canCancel   = appt.status === "pending" || appt.status === "confirmed";
  const hasProof    = !!appt.payment_screenshot_url;
  const canConfirmPayment = appt.payment_status === "screenshot_received" ||
    (appt.payment_status === "pending" && appt.payment_amount && Number(appt.payment_amount) > 0);
  const paymentBlocked = appt.status === "pending" && (appt.payment_status === "pending" || appt.payment_status === "screenshot_received");

  return (
    <>
      {showScreenshot && appt.payment_screenshot_url && (
        <ScreenshotModal url={appt.payment_screenshot_url} onClose={() => setShowScreenshot(false)} />
      )}
      <div style={{ width: 400, flexShrink: 0, background: C.white, border: `1px solid ${C.border}`, borderRadius: 20, boxShadow: "0 8px 32px rgba(0,0,0,0.08)", position: "sticky", top: 20, maxHeight: "calc(100vh - 40px)", display: "flex", flexDirection: "column", overflowY: "auto", overflowX: "hidden" }}>
        {/* Header */}
        <div style={{ padding: "18px 22px", borderBottom: `1px solid ${C.border}`, background: isWalkIn ? "#EEF2FF" : "#FFFCF5", flexShrink: 0, display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <div>
            <p style={{ fontSize: 11, color: isWalkIn ? "#6366F1" : C.muted, fontWeight: 700, textTransform: "uppercase", letterSpacing: 1, margin: 0 }}>
              {isWalkIn ? "🏢 Kunjungan Kantor" : "💬 Via WhatsApp"}
            </p>
            <h3 style={{ fontSize: 17, fontWeight: 900, color: isWalkIn ? NAVY : G, marginTop: 2 }}>{appt.service_name}</h3>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            {business && (
              <button onClick={() => openInvoice(appt, business, logoDataUrl)}
                style={{ background: GOLD, color: C.white, border: "none", borderRadius: 8, padding: "7px 12px", cursor: "pointer", fontSize: 13, fontWeight: 700 }}>
                🖨️ Struk
              </button>
            )}
            <button onClick={onClose} style={{ background: C.border, border: "none", borderRadius: "50%", width: 30, height: 30, cursor: "pointer", fontSize: 14, display: "flex", alignItems: "center", justifyContent: "center", color: C.muted }}>✕</button>
          </div>
        </div>

        <div style={{ padding: 22, flex: 1, display: "flex", flexDirection: "column", gap: 16 }}>
          {/* Status badges */}
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <span style={{ padding: "5px 12px", borderRadius: 100, fontSize: 11, fontWeight: 700, color: src.color, background: src.bg }}>{src.label}</span>
            <span style={{ padding: "5px 12px", borderRadius: 100, fontSize: 11, fontWeight: 700, color: st.color, background: st.bg, border: `1px solid ${st.border}` }}>{st.label}</span>
            <span style={{ padding: "5px 12px", borderRadius: 100, fontSize: 11, fontWeight: 700, color: pst.color, background: pst.bg, border: `1px solid ${pst.border}` }}>{pst.label}</span>
          </div>

          {/* Walk-in callout */}
          {isWalkIn && (
            <div style={{ background: "#EEF2FF", border: "1px solid #C7D2FE", borderRadius: 12, padding: "12px 16px" }}>
              <p style={{ fontSize: 13, color: NAVY, margin: 0, fontWeight: 700 }}>🏢 Pelanggan akan datang ke kantor</p>
              <p style={{ fontSize: 12, color: "#6366F1", margin: "4px 0 0" }}>
                Pastikan staf siap menyambut pada waktu yang ditentukan.
              </p>
            </div>
          )}

          {/* Payment proof */}
          {hasProof && (
            <div style={{ border: "2px solid #3B82F6", borderRadius: 16, overflow: "hidden", background: "#EFF6FF" }}>
              <div style={{ padding: "12px 16px", background: "#3B82F6", display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ fontSize: 18 }}>📷</span>
                <div style={{ flex: 1 }}>
                  <p style={{ margin: 0, fontWeight: 800, color: "white", fontSize: 13 }}>Bukti Pembayaran Diterima</p>
                  <p style={{ margin: 0, fontSize: 11, color: "rgba(255,255,255,0.8)" }}>Dikirim pelanggan via WhatsApp</p>
                </div>
                {appt.payment_status === "screenshot_received" && (
                  <span style={{ background: "#FCD34D", color: "#92400E", fontSize: 10, fontWeight: 800, padding: "3px 8px", borderRadius: 100 }}>PERLU KONFIRMASI</span>
                )}
              </div>
              <a href={appt.payment_screenshot_url!} target="_blank" rel="noopener noreferrer"
                style={{ margin: "12px 12px 0", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 10, background: "#DBEAFE", borderRadius: 12, border: "2px dashed #93C5FD", padding: "28px 20px", textDecoration: "none", cursor: "pointer" }}>
                <span style={{ fontSize: 52 }}>📄</span>
                <div style={{ textAlign: "center" }}>
                  <p style={{ margin: 0, fontSize: 13, fontWeight: 800, color: "#1E40AF" }}>Lihat Bukti Pembayaran</p>
                </div>
              </a>
              <div style={{ padding: "0 12px 12px", display: "flex", gap: 8 }}>
                <button onClick={() => setShowScreenshot(true)}
                  style={{ flex: 1, padding: "9px", background: C.white, color: "#1E40AF", border: "1px solid #BFDBFE", borderRadius: 10, fontWeight: 700, fontSize: 12, cursor: "pointer" }}>
                  🔍 Lihat Penuh
                </button>
                {canConfirmPayment && (
                  <button onClick={() => onConfirmPayment(appt.id)} disabled={isActing}
                    style={{ flex: 1, padding: "9px", background: isActing ? "#9CA3AF" : "#059669", color: "white", border: "none", borderRadius: 10, fontWeight: 800, fontSize: 12, cursor: isActing ? "not-allowed" : "pointer" }}>
                    {isActing ? "Memproses…" : "✅ Konfirmasi Bayar"}
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Customer */}
          <div style={{ background: C.bg, borderRadius: 14, padding: 16 }}>
            <p style={{ fontSize: 11, fontWeight: 700, color: C.muted, textTransform: "uppercase", letterSpacing: 1, marginBottom: 10 }}>Pelanggan</p>
            <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
              {appt.customer_name && (
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span>👤</span>
                  <span style={{ fontSize: 14, fontWeight: 700, color: NAVY }}>{appt.customer_name}</span>
                </div>
              )}
              {appt.customer_phone && (
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span>📞</span>
                  <a href={`https://wa.me/${waLink(appt.customer_phone)}`} target="_blank" rel="noopener noreferrer"
                    style={{ fontSize: 14, color: TEAL, fontWeight: 700, textDecoration: "none" }}>
                    {formatPhone(appt.customer_phone)}
                  </a>
                </div>
              )}
              {!appt.customer_name && !appt.customer_phone && (
                <p style={{ fontSize: 13, color: C.muted, fontStyle: "italic" }}>Data tidak tersedia</p>
              )}
            </div>
          </div>

          {/* Details */}
          <div style={{ background: C.bg, borderRadius: 14, padding: 16 }}>
            <p style={{ fontSize: 11, fontWeight: 700, color: C.muted, textTransform: "uppercase", letterSpacing: 1, marginBottom: 10 }}>Detail</p>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <div style={{ display: "flex", gap: 8 }}><span>🛠️</span><span style={{ fontSize: 14, fontWeight: 700, color: NAVY }}>{appt.service_name}</span></div>
              <div style={{ display: "flex", gap: 8 }}><span>📅</span><span style={{ fontSize: 14, color: C.text }}>{formatScheduled(appt.scheduled_at)}</span></div>
              {appt.duration_minutes && (
                <div style={{ display: "flex", gap: 8 }}><span>⏱️</span><span style={{ fontSize: 14, color: C.text }}>{appt.duration_minutes} menit</span></div>
              )}
              {appt.notes && (
                <div style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
                  <span>📝</span>
                  <span style={{ fontSize: 13, color: C.muted, lineHeight: 1.5 }}>
                    {appt.notes.replace("Via WhatsApp.", "").replace(/\[.*?\]/g, "").trim()}
                  </span>
                </div>
              )}
              {appt.staff_notes && (
                <div style={{ background: "#FFFBEB", border: "1px solid #FDE68A", borderRadius: 10, padding: "10px 14px", marginTop: 4 }}>
                  <p style={{ fontSize: 11, fontWeight: 700, color: "#92400E", textTransform: "uppercase", letterSpacing: 0.5, margin: "0 0 4px" }}>🔒 Catatan Internal</p>
                  <p style={{ fontSize: 13, color: "#78350F", margin: 0, lineHeight: 1.5 }}>{appt.staff_notes}</p>
                </div>
              )}
            </div>
          </div>

          {/* Payment */}
          <div style={{
            background: appt.payment_status === "paid" || appt.payment_status === "cod" ? "#F0FDF4"
              : appt.payment_status === "screenshot_received" ? "#EFF6FF" : "#FFFBEB",
            border: `1px solid ${appt.payment_status === "paid" || appt.payment_status === "cod" ? "#BBF7D0"
              : appt.payment_status === "screenshot_received" ? "#BFDBFE" : "#FDE68A"}`,
            borderRadius: 14, padding: 16,
          }}>
            <p style={{ fontSize: 11, fontWeight: 700, color: C.muted, textTransform: "uppercase", letterSpacing: 1, marginBottom: 12 }}>Pembayaran</p>
            <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 14 }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ fontSize: 13, color: C.muted }}>Jumlah</span>
                <span style={{ fontSize: 14, fontWeight: 800, color: NAVY }}>{formatAmount(appt.payment_amount)}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ fontSize: 13, color: C.muted }}>Metode</span>
                <span style={{ fontSize: 13, fontWeight: 700, color: C.text, textTransform: "capitalize" }}>
                  {appt.payment_method === "cod" ? "COD (Bayar di Tempat)" : appt.payment_method || "—"}
                </span>
              </div>
              {appt.payment_confirmed_at && (
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ fontSize: 13, color: C.muted }}>Dikonfirmasi</span>
                  <span style={{ fontSize: 12, color: "#065F46", fontWeight: 600 }}>
                    {new Date(appt.payment_confirmed_at).toLocaleDateString("id-ID", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}
                  </span>
                </div>
              )}
            </div>
            {!hasProof && canConfirmPayment && (
              <button onClick={() => onConfirmPayment(appt.id)} disabled={isActing}
                style={{ width: "100%", padding: 12, borderRadius: 10, background: isActing ? "#9CA3AF" : "#059669", color: "white", border: "none", fontWeight: 800, fontSize: 14, cursor: isActing ? "not-allowed" : "pointer" }}>
                {isActing ? "Memproses…" : "💳 Konfirmasi Pembayaran Diterima"}
              </button>
            )}
            {appt.payment_status === "paid" && (<div style={{ display: "flex", alignItems: "center", gap: 8 }}><span>✅</span><span style={{ fontSize: 13, fontWeight: 700, color: "#065F46" }}>Pembayaran sudah dikonfirmasi</span></div>)}
            {appt.payment_status === "cod" && (<div style={{ display: "flex", alignItems: "center", gap: 8 }}><span>🤝</span><span style={{ fontSize: 13, fontWeight: 700, color: "#065F46" }}>COD — bayar saat bertemu</span></div>)}
            {appt.payment_status === "free" && (<div style={{ display: "flex", alignItems: "center", gap: 8 }}><span>🆓</span><span style={{ fontSize: 13, fontWeight: 700, color: "#6D28D9" }}>Tidak ada biaya</span></div>)}
          </div>

          {/* Confirm booking */}
          {canConfirm && (
            <div style={{ background: paymentBlocked ? "#FEF2F2" : "#F0FDF4", border: `1px solid ${paymentBlocked ? "#FECACA" : "#BBF7D0"}`, borderRadius: 14, padding: 16 }}>
              {paymentBlocked ? (
                <div>
                  <p style={{ fontSize: 13, color: "#991B1B", fontWeight: 700, marginBottom: 6 }}>⛔ Pembayaran belum dikonfirmasi</p>
                  <p style={{ fontSize: 12, color: "#7F1D1D", lineHeight: 1.5, margin: 0 }}>
                    {appt.payment_status === "screenshot_received"
                      ? "Pelanggan sudah kirim bukti di atas. Konfirmasi pembayaran untuk lanjut."
                      : "Belum ada bukti pembayaran. Tunggu pelanggan kirim screenshot transfer."}
                  </p>
                  {appt.payment_status === "screenshot_received" && (
                    <button onClick={() => onConfirmPayment(appt.id)} disabled={isActing}
                      style={{ marginTop: 12, width: "100%", padding: "11px", borderRadius: 10, background: isActing ? "#9CA3AF" : "#059669", color: "white", border: "none", fontWeight: 800, fontSize: 13, cursor: isActing ? "not-allowed" : "pointer" }}>
                      {isActing ? "Memproses…" : "✅ Konfirmasi Bayar Sekarang"}
                    </button>
                  )}
                </div>
              ) : (
                <>
                  <p style={{ fontSize: 13, color: "#065F46", marginBottom: 12, fontWeight: 600, lineHeight: 1.5 }}>
                    {isWalkIn
                      ? "📲 Pelanggan akan menerima konfirmasi jadwal kunjungan via WhatsApp."
                      : "📲 Pelanggan akan menerima pesan konfirmasi WhatsApp."}
                  </p>
                  <button onClick={() => onConfirm(appt.id)} disabled={isActing}
                    style={{ width: "100%", padding: 14, borderRadius: 12, background: isActing ? "#9CA3AF" : NAVY, color: "white", border: "none", fontWeight: 900, fontSize: 15, cursor: isActing ? "not-allowed" : "pointer" }}>
                    {isActing ? "Memproses…" : isWalkIn ? "✅ Konfirmasi Kunjungan" : "✅ Konfirmasi Janji Temu"}
                  </button>
                </>
              )}
            </div>
          )}

          {canDone && (
            <button onClick={() => onDone(appt.id)} disabled={isActing}
              style={{ width: "100%", padding: 14, borderRadius: 12, background: isActing ? "#9CA3AF" : "#1E40AF", color: "white", border: "none", fontWeight: 900, fontSize: 14, cursor: isActing ? "not-allowed" : "pointer" }}>
              {isActing ? "Memproses…" : isWalkIn ? "🏁 Kunjungan Selesai" : "🏁 Tandai Selesai"}
            </button>
          )}

          {canCancel && (
            <button onClick={() => onCancel(appt.id)} disabled={isActing}
              style={{ width: "100%", padding: 12, borderRadius: 12, background: C.white, color: "#991B1B", border: "2px solid #FECACA", fontWeight: 700, fontSize: 14, cursor: isActing ? "not-allowed" : "pointer" }}>
              {isActing ? "Memproses…" : "❌ Batalkan"}
            </button>
          )}

          <p style={{ fontSize: 12, color: C.muted, textAlign: "center" }}>
            Diterima {new Date(appt.created_at).toLocaleDateString("id-ID", { day: "2-digit", month: "long", hour: "2-digit", minute: "2-digit" })}
          </p>
        </div>
      </div>
    </>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// MAIN PAGE
// ══════════════════════════════════════════════════════════════════════════════
export default function AppointmentsPage() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [business, setBusiness]         = useState<Business | null>(null);
  const [logoDataUrl, setLogoDataUrl]   = useState<string | undefined>(undefined);
  const [loading, setLoading]           = useState(true);
  const [selected, setSelected]         = useState<Appointment | null>(null);
  const [filter, setFilter]             = useState("all");
  const [sourceFilter, setSourceFilter] = useState<"all" | "whatsapp" | "walk_in">("all");
  const [acting, setActing]             = useState<string | null>(null);
  const [search, setSearch]             = useState("");
  const [showWalkInModal, setShowWalkInModal] = useState(false);

  const bizId = getBusinessId();
  const handleLogo = (url: string) => { setLogoDataUrl(url); localStorage.setItem(logoKey(bizId), url); };

  useEffect(() => {
    const saved = localStorage.getItem(logoKey(bizId));
    if (saved) setLogoDataUrl(saved);
    Promise.all([appointmentsApi.list(), authApi.me()])
      .then(([apptRes, bizRes]) => {
        setAppointments(apptRes.data);
        setBusiness(bizRes.data);
        const serverLogo = bizRes.data?.logo_url;
        if (serverLogo && !saved) {
          setLogoDataUrl(serverLogo);
          localStorage.setItem(logoKey(bizId), serverLogo);
        }
      })
      .catch(() => toast.error("Tidak dapat memuat janji temu."))
      .finally(() => setLoading(false));
  }, []); // eslint-disable-line

  const handleConfirmPayment = async (id: string) => {
    setActing(id);
    try {
      const res = await appointmentsApi.confirmPayment(id);
      toast.success("💳 Pembayaran dikonfirmasi!");
      setAppointments(prev => prev.map(a => a.id === id ? res.data : a));
      setSelected(res.data);
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || "Gagal konfirmasi pembayaran.");
    } finally { setActing(null); }
  };

  const handleConfirm = async (id: string) => {
    setActing(id);
    try {
      const res = await appointmentsApi.confirm(id);
      const isWalkIn = res.data.appointment_type === "walk_in";
      toast.success(isWalkIn ? "✅ Kunjungan dikonfirmasi! WhatsApp dikirim." : "✅ Dikonfirmasi! WhatsApp dikirim.");
      setAppointments(prev => prev.map(a => a.id === id ? res.data : a));
      setSelected(res.data);
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || "Gagal mengkonfirmasi.");
    } finally { setActing(null); }
  };

  const handleDone = async (id: string) => {
    setActing(id);
    try {
      const res = await appointmentsApi.markDone(id);
      toast.success("🏁 Selesai!");
      setAppointments(prev => prev.map(a => a.id === id ? res.data : a));
      setSelected(res.data);
    } catch { toast.error("Terjadi kesalahan."); }
    finally { setActing(null); }
  };

  const handleCancel = async (id: string) => {
    if (!confirm("Batalkan janji temu ini?")) return;
    setActing(id);
    try {
      const res = await appointmentsApi.cancel(id);
      toast.success("❌ Dibatalkan.");
      setAppointments(prev => prev.map(a => a.id === id ? res.data : a));
      setSelected(res.data);
    } catch { toast.error("Terjadi kesalahan."); }
    finally { setActing(null); }
  };

  const handleCreated = (appt: Appointment) => {
    setAppointments(prev => [appt, ...prev]);
    setSelected(appt);
  };

  const pendingCount    = appointments.filter(a => a.status === "pending").length;
  const screenshotCount = appointments.filter(a => a.payment_status === "screenshot_received").length;
  const walkInCount     = appointments.filter(a => a.appointment_type === "walk_in").length;

  const q = search.trim().toLowerCase();
  let filtered = appointments.filter(a =>
    !q ||
    (a.customer_name || "").toLowerCase().includes(q) ||
    formatPhone(a.customer_phone).includes(q) ||
    a.service_name.toLowerCase().includes(q)
  );
  if (filter !== "all")       filtered = filtered.filter(a => a.status === filter);
  if (sourceFilter !== "all") filtered = filtered.filter(a => (a.appointment_type ?? "whatsapp") === sourceFilter);

  const tabCounts: Record<string, number> = {
    all:       appointments.length,
    pending:   appointments.filter(a => a.status === "pending").length,
    confirmed: appointments.filter(a => a.status === "confirmed").length,
    done:      appointments.filter(a => a.status === "done").length,
  };

  return (
    <div style={{ maxWidth: 1360, margin: "0 auto", padding: "24px 20px" }}>
      {showWalkInModal && (
        <WalkInModal onClose={() => setShowWalkInModal(false)} onCreated={handleCreated} />
      )}

      <style>{`
        .appt-row { transition: background 0.15s; cursor: pointer; }
        .appt-row:hover { background: #F8FAFF !important; }
        .appt-row.sel { background: #F8FAFF !important; }
        .ftab { padding: 8px 16px; border-radius: 100px; border: 1px solid #E5E7EB; background: white; cursor: pointer; font-size: 13px; font-weight: 600; color: #6B7280; transition: all 0.2s; }
        .ftab:hover { border-color: ${TEAL}; color: ${TEAL}; }
        .ftab.on { background: ${NAVY}; color: white; border-color: ${NAVY}; }
        .src-tab { padding: 6px 14px; border-radius: 100px; border: 1px solid #E5E7EB; background: white; cursor: pointer; font-size: 12px; font-weight: 600; color: #6B7280; transition: all 0.2s; }
        .src-tab.on-wa { background: #DCFCE7; color: #065F46; border-color: #6EE7B7; }
        .src-tab.on-wi { background: #DBEAFE; color: #1E40AF; border-color: #93C5FD; }
      `}</style>

      {/* Header */}
      <div style={{ marginBottom: 24 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 12 }}>
          <div>
            <h1 style={{ fontSize: 28, fontWeight: 900, color: NAVY, marginBottom: 4 }}>📅 Janji Temu</h1>
            <p style={{ color: C.muted, fontSize: 14 }}>
              {walkInCount > 0 && <span style={{ color: "#1E40AF", fontWeight: 700 }}>{walkInCount} kunjungan kantor</span>}
              {walkInCount > 0 && " · "}
              Kelola semua janji dari pelanggan Anda.
            </p>
          </div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
            <LogoUploader current={logoDataUrl} onLogo={handleLogo} />
            <div style={{ display: "flex", alignItems: "center", gap: 8, background: C.white, border: `1px solid ${C.border}`, borderRadius: 10, padding: "8px 14px" }}>
              <span style={{ fontSize: 14 }}>🔍</span>
              <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Cari nama, telepon..."
                style={{ border: "none", outline: "none", fontSize: 13, background: "transparent", width: 160 }} />
            </div>
            {/* New walk-in button */}
            <button onClick={() => setShowWalkInModal(true)}
              style={{ background: NAVY, color: C.white, border: "none", borderRadius: 12, padding: "10px 20px", fontWeight: 800, fontSize: 14, cursor: "pointer", display: "flex", alignItems: "center", gap: 8 }}>
              <span>🏢</span> Buat Janji Kunjungan
            </button>
          </div>
        </div>

        {/* Alert banners */}
        <div style={{ display: "flex", gap: 10, marginTop: 12, flexWrap: "wrap" }}>
          {screenshotCount > 0 && (
            <div style={{ background: "#EFF6FF", border: "2px solid #3B82F6", borderRadius: 12, padding: "10px 16px", cursor: "pointer" }}
              onClick={() => setFilter("pending")}>
              <span style={{ fontSize: 13, color: "#1E40AF", fontWeight: 800 }}>📷 {screenshotCount} bukti bayar menunggu konfirmasi →</span>
            </div>
          )}
          {pendingCount > 0 && screenshotCount === 0 && (
            <div style={{ background: "#FFFBEB", border: "1px solid #FDE68A", borderRadius: 12, padding: "10px 16px" }}>
              <span style={{ fontSize: 13, color: "#92400E", fontWeight: 700 }}>⏳ {pendingCount} perlu dikonfirmasi</span>
            </div>
          )}
          {walkInCount > 0 && (
            <div style={{ background: "#EEF2FF", border: "1px solid #C7D2FE", borderRadius: 12, padding: "10px 16px", cursor: "pointer" }}
              onClick={() => setSourceFilter(sourceFilter === "walk_in" ? "all" : "walk_in")}>
              <span style={{ fontSize: 13, color: NAVY, fontWeight: 700 }}>
                🏢 {walkInCount} kunjungan kantor {sourceFilter === "walk_in" ? "— klik untuk hapus filter" : "→ klik untuk filter"}
              </span>
            </div>
          )}
        </div>

        {/* Filter row */}
        <div style={{ display: "flex", gap: 8, marginTop: 16, flexWrap: "wrap", alignItems: "center" }}>
          {/* Status tabs */}
          {MAIN_TABS.map(tab => (
            <button key={tab.key} className={`ftab${filter === tab.key ? " on" : ""}`} onClick={() => setFilter(tab.key)}>
              {tab.label}
              {tabCounts[tab.key] > 0 && (
                <span style={{ marginLeft: 6, borderRadius: 100, padding: "1px 7px", fontSize: 11, fontWeight: 800, background: filter === tab.key ? "rgba(255,255,255,0.25)" : "#F3F4F6", color: filter === tab.key ? "white" : "#6B7280" }}>
                  {tabCounts[tab.key]}
                </span>
              )}
            </button>
          ))}
          {/* Divider */}
          <span style={{ color: C.border, fontSize: 20 }}>|</span>
          {/* Source filter */}
          <button className={`src-tab${sourceFilter === "all" ? " ftab on" : ""}`}
            onClick={() => setSourceFilter("all")}
            style={{ padding: "8px 14px", borderRadius: 100, border: `1px solid ${C.border}`, background: sourceFilter === "all" ? NAVY : C.white, color: sourceFilter === "all" ? "white" : C.muted, cursor: "pointer", fontSize: 12, fontWeight: 600 }}>
            Semua Sumber
          </button>
          <button className={`src-tab${sourceFilter === "whatsapp" ? " on-wa" : ""}`}
            onClick={() => setSourceFilter(sourceFilter === "whatsapp" ? "all" : "whatsapp")}>
            💬 WhatsApp
          </button>
          <button className={`src-tab${sourceFilter === "walk_in" ? " on-wi" : ""}`}
            onClick={() => setSourceFilter(sourceFilter === "walk_in" ? "all" : "walk_in")}>
            🏢 Kunjungan Kantor
          </button>
        </div>
      </div>

      {loading ? (
        <div style={{ textAlign: "center", padding: "100px 0", color: C.muted }}><div style={{ fontSize: 32, marginBottom: 12 }}>⏳</div>Memuat...</div>
      ) : appointments.length === 0 ? <EmptyState onNew={() => setShowWalkInModal(true)} /> : (
        <div style={{ display: "flex", gap: 24, alignItems: "flex-start" }}>
          {/* Table */}
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ background: C.white, borderRadius: 20, border: `1px solid ${C.border}`, overflow: "hidden" }}>
              {filtered.length === 0 ? (
                <div style={{ padding: "60px 40px", textAlign: "center", color: C.muted }}>Tidak ada janji temu dalam kategori ini.</div>
              ) : (
                <table style={{ width: "100%", borderCollapse: "collapse" }}>
                  <thead>
                    <tr style={{ background: C.bg, borderBottom: `1px solid ${C.border}` }}>
                      {["Sumber", "Layanan", "Pelanggan", "Tanggal", "Bayar", "Bukti", "Pembayaran", "Status", "Diterima"].map(h => (
                        <th key={h} style={{ padding: "13px 14px", textAlign: "left", fontSize: 11, color: C.muted, fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.5 }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map(a => {
                      const st  = STATUS[a.status];
                      const pst = PAYMENT_STATUS[a.payment_status] ?? PAYMENT_STATUS.pending;
                      const src = SOURCE_BADGE[a.appointment_type ?? "whatsapp"];
                      const isSel   = selected?.id === a.id;
                      const isWI    = a.appointment_type === "walk_in";
                      const hasProof = !!a.payment_screenshot_url;
                      return (
                        <tr key={a.id} className={`appt-row${isSel ? " sel" : ""}`} onClick={() => setSelected(isSel ? null : a)}
                          style={{ borderBottom: `1px solid ${C.border}`, background: hasProof && a.payment_status === "screenshot_received" ? "#F0F9FF" : isWI ? "#F8FAFF" : "transparent" }}>
                          <td style={{ padding: "14px 14px" }}>
                            <span style={{ padding: "4px 10px", borderRadius: 100, fontSize: 11, fontWeight: 700, color: src.color, background: src.bg, whiteSpace: "nowrap" }}>
                              {isWI ? "🏢 Kantor" : "💬 WA"}
                            </span>
                          </td>
                          <td style={{ padding: "14px 14px" }}><p style={{ fontWeight: 800, color: NAVY, fontSize: 14 }}>{a.service_name}</p></td>
                          <td style={{ padding: "14px 14px" }}>
                            {a.customer_name ? (
                              <div>
                                <p style={{ fontWeight: 700, color: C.text, fontSize: 14 }}>{a.customer_name}</p>
                                {a.customer_phone && <p style={{ color: TEAL, fontSize: 12, marginTop: 2, fontWeight: 600 }}>{formatPhone(a.customer_phone)}</p>}
                              </div>
                            ) : <span style={{ color: C.muted, fontStyle: "italic", fontSize: 13 }}>—</span>}
                          </td>
                          <td style={{ padding: "14px 14px" }}><p style={{ fontSize: 13, color: C.text }}>{formatScheduled(a.scheduled_at)}</p></td>
                          <td style={{ padding: "14px 14px" }}><p style={{ fontWeight: 700, color: a.payment_amount ? NAVY : C.muted, fontSize: 13 }}>{formatAmount(a.payment_amount)}</p></td>
                          <td style={{ padding: "14px 14px" }}>
                            {hasProof ? (
                              <a href={a.payment_screenshot_url!} target="_blank" rel="noopener noreferrer" onClick={e => e.stopPropagation()}
                                style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 40, height: 40, background: "#DBEAFE", borderRadius: 6, border: "2px solid #3B82F6", textDecoration: "none", fontSize: 20 }}>📄</a>
                            ) : <span style={{ color: C.muted, fontSize: 13 }}>—</span>}
                          </td>
                          <td style={{ padding: "14px 14px" }}>
                            <span style={{ display: "inline-block", padding: "4px 10px", borderRadius: 100, fontSize: 11, fontWeight: 700, color: pst.color, background: pst.bg, border: `1px solid ${pst.border}` }}>
                              {pst.label}{a.payment_status === "screenshot_received" && " 🔔"}
                            </span>
                          </td>
                          <td style={{ padding: "14px 14px" }}>
                            <span style={{ display: "inline-block", padding: "4px 12px", borderRadius: 100, fontSize: 11, fontWeight: 700, color: st.color, background: st.bg, border: `1px solid ${st.border}` }}>{st.label}</span>
                          </td>
                          <td style={{ padding: "14px 14px", color: C.muted, fontSize: 13 }}>{timeAgo(a.created_at)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>

          {selected && (
            <DetailPanel
              appt={selected}
              business={business}
              logoDataUrl={logoDataUrl}
              onClose={() => setSelected(null)}
              onConfirmPayment={handleConfirmPayment}
              onConfirm={handleConfirm}
              onDone={handleDone}
              onCancel={handleCancel}
              acting={acting}
            />
          )}
        </div>
      )}
    </div>
  );
}