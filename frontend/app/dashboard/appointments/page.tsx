"use client";
import { useEffect, useState, useRef, ReactNode } from "react";
import { appointmentsApi, authApi } from "@/lib/api";
import { Appointment, AppointmentStatus, PaymentStatus, AppointmentType, Business } from "@/types";
import toast from "react-hot-toast";
import Cookies from "js-cookie";
import {
  Clock, CheckCircle, CheckSquare, XCircle, Camera, Gift, Handshake,
  MessageCircle, Building, FileText, Search, User, Phone, Briefcase, Calendar,
  Lock, CreditCard, Edit2, Printer, ChevronRight, X, AlertCircle, Plus, Info, Image as ImageIcon, MapPin, Loader2, ArrowRight
} from "lucide-react";

// ── Color Palette ────────────────────────────────────────────────────────────
const C = {
  text: "#0F172A", muted: "#64748B", border: "#E2E8F0",
  bg: "#F8FAFC", white: "#FFFFFF",
  teal: "#0D9488", tealLight: "#F0FDFA", tealBorder: "#CCFBF1",
  navy: "#1E293B", navyLight: "#F1F5F9", navyBorder: "#E2E8F0",
  blue: "#3B82F6", blueLight: "#EFF6FF", blueBorder: "#BFDBFE",
  purple: "#8B5CF6", purpleLight: "#F5F3FF", purpleBorder: "#DDD6FE",
  red: "#DC2626", redLight: "#FEF2F2", redBorder: "#FECACA",
  orange: "#D97706", orangeLight: "#FFFBEB", orangeBorder: "#FDE68A",
  emerald: "#10B981", emeraldLight: "#ECFDF5", emeraldBorder: "#A7F3D0",
};

const STATUS: Record<AppointmentStatus, { label: string; icon: ReactNode; color: string; bg: string; border: string }> = {
  pending:   { label: "Menunggu",     icon: <Clock size={12} />,       color: C.orange, bg: C.orangeLight, border: C.orangeBorder },
  confirmed: { label: "Dikonfirmasi", icon: <CheckCircle size={12} />, color: C.emerald, bg: C.emeraldLight, border: C.emeraldBorder },
  done:      { label: "Selesai",      icon: <CheckSquare size={12} />, color: C.blue, bg: C.blueLight, border: C.blueBorder },
  cancelled: { label: "Dibatalkan",   icon: <XCircle size={12} />,     color: C.red, bg: C.redLight, border: C.redBorder },
};

const PAYMENT_STATUS: Record<PaymentStatus, { label: string; icon: ReactNode; color: string; bg: string; border: string }> = {
  pending:             { label: "Menunggu Bayar",  icon: <Clock size={12} />,       color: C.orange, bg: C.orangeLight, border: C.orangeBorder },
  screenshot_received: { label: "Bukti Diterima",  icon: <Camera size={12} />,      color: C.blue, bg: C.blueLight, border: C.blueBorder },
  paid:                { label: "Lunas",           icon: <CheckCircle size={12} />, color: C.emerald, bg: C.emeraldLight, border: C.emeraldBorder },
  free:                { label: "Gratis",          icon: <Gift size={12} />,        color: C.purple, bg: C.purpleLight, border: C.purpleBorder },
  cod:                 { label: "COD",             icon: <Handshake size={12} />,   color: C.emerald, bg: C.emeraldLight, border: C.emeraldBorder },
};

const SOURCE_BADGE: Record<string, { label: string; icon: ReactNode; color: string; bg: string }> = {
  whatsapp:    { label: "WhatsApp",         icon: <MessageCircle size={12} />, color: C.emerald, bg: C.emeraldLight },
  walk_in:     { label: "Kunjungan Kantor", icon: <Building size={12} />,      color: C.blue, bg: C.blueLight },
  pendaftaran: { label: "Pendaftaran",      icon: <FileText size={12} />,      color: C.purple, bg: C.purpleLight },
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
  { key: "pending",   label: "Menunggu" },
  { key: "confirmed", label: "Dikonfirmasi" },
  { key: "done",      label: "Selesai" },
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
    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
      <input ref={inputRef} type="file" accept="image/*" onChange={handleFile} style={{ display: "none" }} />
      {current && <img src={current} alt="logo" style={{ height: 36, width: 36, borderRadius: 8, objectFit: "cover", border: `1px solid ${C.border}`, boxShadow: "0 2px 4px rgba(0,0,0,0.05)" }} />}
      <button onClick={() => inputRef.current?.click()} disabled={uploading}
        style={{ background: C.bg, border: `1px solid ${C.border}`, borderRadius: 10, padding: "8px 14px", fontSize: 13, fontWeight: 700, cursor: "pointer", color: C.muted, display: "flex", alignItems: "center", gap: 6, transition: "background 0.2s" }}
        onMouseEnter={e => e.currentTarget.style.background = C.border} onMouseLeave={e => e.currentTarget.style.background = C.bg}>
        {uploading ? <Loader2 size={16} className="animate-spin" /> : current ? <Edit2 size={16} /> : <Camera size={16} />}
        {uploading ? "Menyimpan..." : current ? "Ganti Logo" : "Upload Logo"}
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
  const sourceLabel = appt.appointment_type === "walk_in" ? "Kunjungan Kantor" : "WhatsApp";
  const logoSection = logoDataUrl
    ? `<img src="${logoDataUrl}" alt="${business.name}" style="height:64px;width:auto;object-fit:contain;display:block;margin:0 auto 10px;" />`
    : `<div style="width:64px;height:64px;background:#1E293B;border-radius:12px;display:flex;align-items:center;justify-content:center;margin:0 auto 10px;font-size:28px;font-weight:900;color:#0D9488;line-height:64px;text-align:center;">${business.name.charAt(0).toUpperCase()}</div>`;

  return `<!DOCTYPE html><html lang="id"><head><meta charset="UTF-8"/>
  <title>Konfirmasi — ${appt.service_name}</title>
  <link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700&family=Plus+Jakarta+Sans:wght@400;600;700;800;900&display=swap" rel="stylesheet">
  <style>*{margin:0;padding:0;box-sizing:border-box;}body{font-family:'Plus Jakarta Sans',sans-serif;background:#F8FAFC;display:flex;justify-content:center;padding:24px 16px;}@media print{body{background:white;padding:0;}.no-print{display:none!important;}}.card{background:white;max-width:420px;width:100%;border-radius:24px;overflow:hidden;box-shadow:0 12px 48px rgba(15,23,42,.08);}.header{background:linear-gradient(135deg,#1E293B,#0D9488);padding:32px 24px 24px;text-align:center;}.biz{font-family:'Playfair Display',serif;font-size:26px;color:white;margin-bottom:4px;}.body{padding:28px;}.row{display:flex;justify-content:space-between;padding:12px 0;border-bottom:1px solid #F1F5F9;font-size:14px;}.label{color:#64748B;font-weight:600;}.val{font-weight:800;color:#0F172A;text-align:right;max-width:60%;}.total-bar{display:flex;justify-content:space-between;align-items:center;background:#F0FDFA;border:1px solid #CCFBF1;border-radius:16px;padding:16px 20px;margin:24px 0;}.total-val{font-family:'Playfair Display',serif;font-size:24px;color:#0D9488;}hr{border:none;border-top:1px dashed #E2E8F0;margin:24px 0;}.footer{text-align:center;font-size:12px;color:#94A3B8;padding-bottom:4px;font-weight:600;}.print-btn{display:block;width:calc(100% - 48px);margin:0 24px 24px;background:#1E293B;color:white;border:none;padding:16px;border-radius:16px;font-size:15px;font-weight:800;cursor:pointer;}</style></head><body>
  <div class="card">
    <div class="header">${logoSection}<div class="biz">${business.name}</div><div style="font-size:13px;color:rgba(255,255,255,.8);margin-top:4px;font-weight:600;">${appt.appointment_type === "walk_in" ? "Jadwal Kunjungan Kantor" : "Konfirmasi Pendaftaran"}</div></div>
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
        <span style="font-weight:700;font-size:15px;color:#0F172A;">Total Tagihan</span>
        <span class="total-val">Rp ${Number(appt.payment_amount).toLocaleString("id-ID")}</span>
      </div>` : ""}
      <div class="row" style="border:none;padding-top:20px;"><span class="label">Dibuat</span><span class="val">${date}</span></div>
      <hr/><div class="footer">Didukung oleh <strong style="color:#0D9488;">Intara Sales AI</strong></div>
    </div>
    <button class="print-btn no-print" onclick="window.print()">Cetak Konfirmasi</button>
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
      toast.success("Janji kunjungan berhasil dibuat!");
      onCreated(res.data);
      onClose();
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || "Gagal membuat janji.");
    } finally {
      setSaving(false);
    }
  };

  const inputStyle: React.CSSProperties = {
    width: "100%", padding: "12px 16px", borderRadius: 12,
    border: `1px solid ${C.border}`, fontSize: 14, color: C.text,
    outline: "none", boxSizing: "border-box", fontFamily: "inherit",
    transition: "border-color 0.2s ease, box-shadow 0.2s ease"
  };
  const labelStyle: React.CSSProperties = {
    display: "block", fontSize: 12, fontWeight: 800,
    color: C.muted, textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 8,
  };

  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,0.6)", backdropFilter: "blur(4px)", zIndex: 2000, display: "flex", alignItems: "center", justifyContent: "center", padding: 20, animation: "fadeIn 0.2s ease" }}>
      <div onClick={e => e.stopPropagation()} style={{ background: C.white, borderRadius: 24, width: "100%", maxWidth: 540, maxHeight: "92vh", overflowY: "auto", boxShadow: "0 24px 64px rgba(0,0,0,0.2)", display: "flex", flexDirection: "column", animation: "fadeIn 0.3s ease", position: "relative" }}>
        {/* Header */}
        <div style={{ padding: "24px 32px", borderBottom: `1px solid ${C.border}`, background: C.white, display: "flex", justifyContent: "space-between", alignItems: "center", flexShrink: 0 }}>
          <div>
            <p style={{ fontSize: 12, color: C.blue, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.05em", margin: "0 0 4px", display: "flex", alignItems: "center", gap: 6 }}><Building size={14} /> Kunjungan Kantor</p>
            <h2 style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 22, fontWeight: 800, color: C.text, margin: 0, letterSpacing: "-0.02em" }}>Buat Janji Temu Baru</h2>
          </div>
          <button onClick={onClose} style={{ background: C.bg, border: `1px solid ${C.border}`, borderRadius: "50%", width: 40, height: 40, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: C.muted, transition: "background 0.2s" }} onMouseEnter={e => e.currentTarget.style.background = C.border} onMouseLeave={e => e.currentTarget.style.background = C.bg}>
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ padding: "32px", display: "flex", flexDirection: "column", gap: 24, flex: 1 }}>
          {/* Info banner */}
          <div style={{ background: C.blueLight, border: `1px solid ${C.blueBorder}`, borderRadius: 16, padding: "16px 20px", display: "flex", gap: 12, alignItems: "flex-start" }}>
            <Info size={24} color={C.blue} style={{ flexShrink: 0, marginTop: 2 }} />
            <p style={{ fontSize: 13, color: "#1E3A8A", margin: 0, lineHeight: 1.6 }}>
              <strong style={{ fontWeight: 800, color: C.blue }}>Untuk pelanggan yang ingin berkunjung ke kantor.</strong><br />
              Setelah dikonfirmasi, pelanggan akan otomatis menerima pesan konfirmasi via WhatsApp.
            </p>
          </div>

          {/* Service */}
          <div>
            <label style={labelStyle}>Layanan / Tujuan Kunjungan <span style={{ color: C.orange }}>*</span></label>
            <input className="inp" value={form.service_name} onChange={e => set("service_name", e.target.value)}
              placeholder="Contoh: Konsultasi Paket Umrah Reguler"
              style={{ ...inputStyle, borderColor: form.service_name ? C.tealBorder : C.border }} required />
          </div>

          {/* Customer */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
            <div>
              <label style={labelStyle}>Nama Lengkap <span style={{ color: C.orange }}>*</span></label>
              <input className="inp" value={form.customer_name} onChange={e => set("customer_name", e.target.value)}
                placeholder="Budi Santoso" style={inputStyle} required />
            </div>
            <div>
              <label style={labelStyle}>Nomor WhatsApp <span style={{ color: C.orange }}>*</span></label>
              <input className="inp" value={form.customer_phone} onChange={e => set("customer_phone", e.target.value)}
                placeholder="08123456789" style={inputStyle} required />
            </div>
          </div>

          {/* Scheduled */}
          <div>
            <label style={labelStyle}>Tanggal & Jam Kunjungan</label>
            <input className="inp" type="datetime-local" value={form.scheduled_at} onChange={e => set("scheduled_at", e.target.value)}
              style={inputStyle} />
            <p style={{ fontSize: 12, color: C.muted, marginTop: 8, fontWeight: 500 }}>Kosongkan jika belum ditentukan — bisa diatur ulang nanti.</p>
          </div>

          {/* Payment */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
            <div>
              <label style={labelStyle}>Biaya Tagihan (Rp)</label>
              <div style={{ position: "relative" }}>
                <input className="inp" value={form.payment_amount} onChange={e => set("payment_amount", e.target.value)}
                  placeholder="0 = gratis" style={{ ...inputStyle, paddingRight: 50, fontWeight: 700 }} />
                <span style={{ position: "absolute", right: 16, top: "50%", transform: "translateY(-50%)", fontSize: 13, fontWeight: 800, color: C.muted }}>IDR</span>
              </div>
            </div>
            <div>
              <label style={labelStyle}>Metode Pembayaran</label>
              <select className="inp" value={form.payment_method} onChange={e => set("payment_method", e.target.value)}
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
            <textarea className="inp" value={form.notes} onChange={e => set("notes", e.target.value)}
              placeholder="Catatan yang akan dikirim ke pelanggan via WhatsApp..."
              style={{ ...inputStyle, minHeight: 80, resize: "vertical" }} />
          </div>

          <div>
            <label style={labelStyle}>Catatan Internal (Rahasia)</label>
            <textarea className="inp" value={form.staff_notes} onChange={e => set("staff_notes", e.target.value)}
              placeholder="Catatan staf yang tidak akan dikirim ke pelanggan..."
              style={{ ...inputStyle, minHeight: 64, resize: "vertical", background: C.orangeLight, borderColor: C.orangeBorder }} />
          </div>

          {/* Submit */}
          <div style={{ display: "flex", gap: 12, borderTop: `1px solid ${C.border}`, paddingTop: 24, marginTop: 8 }}>
            <button type="button" onClick={onClose}
              style={{ flex: 1, padding: "14px", borderRadius: 100, background: C.white, border: `1px solid ${C.border}`, fontWeight: 700, cursor: "pointer", fontSize: 15, color: C.text, fontFamily: "inherit" }}>
              Batal
            </button>
            <button type="submit" disabled={saving}
              style={{ flex: 2, padding: "14px", borderRadius: 100, background: saving ? C.muted : C.text, color: C.white, border: "none", fontWeight: 800, cursor: saving ? "not-allowed" : "pointer", fontSize: 15, display: "flex", alignItems: "center", justifyContent: "center", gap: 10, fontFamily: "inherit", boxShadow: saving ? "none" : "0 8px 16px rgba(15,23,42,0.15)" }}>
              {saving ? <><Loader2 size={18} className="animate-spin" /> Menyimpan...</> : <><Building size={18} /> Buat Janji Kunjungan</>}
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
    <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,0.85)", backdropFilter: "blur(4px)", zIndex: 2000, display: "flex", alignItems: "center", justifyContent: "center", padding: 20, animation: "fadeIn 0.2s ease" }}>
      <div onClick={e => e.stopPropagation()} style={{ background: C.white, borderRadius: 24, overflow: "hidden", maxWidth: 520, width: "100%", boxShadow: "0 24px 64px rgba(0,0,0,0.5)", animation: "fadeIn 0.3s ease" }}>
        <div style={{ padding: "20px 24px", borderBottom: `1px solid ${C.border}`, display: "flex", justifyContent: "space-between", alignItems: "center", background: C.white }}>
          <span style={{ fontWeight: 800, fontSize: 16, color: C.text, display: "flex", alignItems: "center", gap: 8 }}><ImageIcon size={18} /> Bukti Pembayaran</span>
          <button onClick={onClose} style={{ background: C.bg, border: `1px solid ${C.border}`, borderRadius: "50%", width: 36, height: 36, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: C.muted, transition: "background 0.2s" }} onMouseEnter={e => e.currentTarget.style.background = C.border} onMouseLeave={e => e.currentTarget.style.background = C.bg}>
            <X size={18} />
          </button>
        </div>
        <div style={{ padding: 32 }}>
          <div style={{ background: C.blueLight, border: `1px solid ${C.blueBorder}`, borderRadius: 16, padding: "48px 24px", textAlign: "center", marginBottom: 16 }}>
            <div style={{ display: "inline-flex", padding: 16, background: C.white, borderRadius: "50%", marginBottom: 16, boxShadow: "0 4px 12px rgba(59,130,246,0.1)" }}>
              <FileText size={40} color={C.blue} strokeWidth={1.5} />
            </div>
            <p style={{ color: C.blue, fontWeight: 800, fontSize: 16, margin: "0 0 8px" }}>File WhatsApp Terenkripsi</p>
            <p style={{ color: "#1E3A8A", fontSize: 14, margin: 0, lineHeight: 1.6 }}>Klik tombol di bawah untuk membuka file gambar aslinya di tab baru.</p>
          </div>
          <a href={url} target="_blank" rel="noopener noreferrer"
            style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8, padding: "14px", background: C.text, color: C.white, borderRadius: 100, fontWeight: 800, fontSize: 15, textDecoration: "none", boxShadow: "0 8px 16px rgba(15,23,42,0.15)", transition: "transform 0.2s" }}
            onMouseEnter={e => e.currentTarget.style.transform = "translateY(-2px)"} onMouseLeave={e => e.currentTarget.style.transform = "none"}>
            Buka di Tab Baru <ArrowRight size={18} />
          </a>
        </div>
      </div>
    </div>
  );
}

function EmptyState({ onNew }: { onNew: () => void }) {
  return (
    <div style={{ background: C.white, borderRadius: 24, border: `1px solid ${C.border}`, padding: "100px 40px", textAlign: "center", boxShadow: "0 4px 20px rgba(0,0,0,0.02)" }}>
      <div style={{ display: "inline-flex", padding: 24, background: C.bg, borderRadius: "50%", marginBottom: 24, color: C.muted }}>
        <Calendar size={48} strokeWidth={1} style={{ margin: "0 auto 16px", display: "block" }} />
      </div>
      <h2 style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 22, fontWeight: 800, color: C.text, margin: "0 0 10px", letterSpacing: "-0.02em" }}>Belum ada janji temu</h2>
      <p style={{ color: C.muted, maxWidth: 420, margin: "0 auto 32px", lineHeight: 1.6, fontSize: 15 }}>
        Janji dari pelanggan via WhatsApp akan muncul otomatis di sini. Anda juga bisa menambahkan kunjungan kantor secara manual.
      </p>
      <button onClick={onNew}
        style={{ background: C.text, color: C.white, border: "none", borderRadius: 100, padding: "14px 32px", fontWeight: 700, fontSize: 15, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 10, boxShadow: "0 8px 16px rgba(15,23,42,0.15)" }}>
        <Building size={18} /> Buat Janji Kunjungan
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
      <div style={{ width: 420, flexShrink: 0, background: C.white, border: `1px solid ${C.border}`, borderRadius: 24, boxShadow: "0 12px 48px rgba(15,23,42,0.06)", position: "sticky", top: 24, maxHeight: "calc(100vh - 48px)", display: "flex", flexDirection: "column", overflowY: "auto", overflowX: "hidden", animation: "fadeIn 0.3s ease" }}>
        {/* Header */}
        <div style={{ padding: "24px 28px", borderBottom: `1px solid ${C.border}`, background: isWalkIn ? C.blueLight : C.white, flexShrink: 0, display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <div>
            <p style={{ fontSize: 12, color: isWalkIn ? C.blue : C.muted, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.05em", margin: "0 0 6px", display: "flex", alignItems: "center", gap: 6 }}>
              {isWalkIn ? <><Building size={14} /> Kunjungan Kantor</> : <><MessageCircle size={14} /> Via WhatsApp</>}
            </p>
            <h3 style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 20, fontWeight: 900, color: C.text, margin: 0, letterSpacing: "-0.01em", lineHeight: 1.3 }}>{appt.service_name}</h3>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            {business && (
              <button onClick={() => openInvoice(appt, business, logoDataUrl)}
                style={{ background: C.bg, border: `1px solid ${C.border}`, borderRadius: "50%", width: 36, height: 36, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: C.text, transition: "all 0.2s" }} onMouseEnter={e => { e.currentTarget.style.borderColor = C.text; e.currentTarget.style.background = C.text; e.currentTarget.style.color = C.white; }} onMouseLeave={e => { e.currentTarget.style.borderColor = C.border; e.currentTarget.style.background = C.bg; e.currentTarget.style.color = C.text; }}>
                <Printer size={16} />
              </button>
            )}
            <button onClick={onClose} style={{ background: C.bg, border: `1px solid ${C.border}`, borderRadius: "50%", width: 36, height: 36, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: C.muted, transition: "background 0.2s" }} onMouseEnter={e => e.currentTarget.style.background = C.border} onMouseLeave={e => e.currentTarget.style.background = C.bg}>
              <X size={18} />
            </button>
          </div>
        </div>

        <div style={{ padding: 28, flex: 1, display: "flex", flexDirection: "column", gap: 24 }}>
          {/* Status badges */}
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "6px 14px", borderRadius: 100, fontSize: 12, fontWeight: 800, color: src.color, background: src.bg }}>{src.icon} {src.label}</span>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "6px 14px", borderRadius: 100, fontSize: 12, fontWeight: 800, color: st.color, background: st.bg, border: `1px solid ${st.border}` }}>{st.icon} {st.label}</span>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "6px 14px", borderRadius: 100, fontSize: 12, fontWeight: 800, color: pst.color, background: pst.bg, border: `1px solid ${pst.border}` }}>{pst.icon} {pst.label}</span>
          </div>

          {/* Walk-in callout */}
          {isWalkIn && (
            <div style={{ background: C.blueLight, border: `1px solid ${C.blueBorder}`, borderRadius: 16, padding: "16px 20px" }}>
              <p style={{ fontSize: 14, color: C.blue, margin: 0, fontWeight: 800, display: "flex", alignItems: "center", gap: 8 }}><Building size={16} /> Pelanggan akan datang</p>
              <p style={{ fontSize: 13, color: "#1E3A8A", margin: "6px 0 0", lineHeight: 1.5 }}>Pastikan staf siap menyambut pada waktu yang telah ditentukan.</p>
            </div>
          )}

          {/* Payment proof */}
          {hasProof && (
            <div style={{ border: `1px solid ${C.blueBorder}`, borderRadius: 20, overflow: "hidden", background: C.white, boxShadow: "0 4px 12px rgba(59,130,246,0.05)" }}>
              <div style={{ padding: "16px 20px", background: C.blueLight, display: "flex", alignItems: "center", gap: 12, borderBottom: `1px solid ${C.blueBorder}` }}>
                <ImageIcon size={24} color={C.blue} strokeWidth={1.5} />
                <div style={{ flex: 1 }}>
                  <p style={{ margin: 0, fontWeight: 800, color: C.blue, fontSize: 14 }}>Bukti Transfer Diterima</p>
                  <p style={{ margin: 0, fontSize: 12, color: "#1E3A8A", marginTop: 2 }}>Dikirim pelanggan via WhatsApp</p>
                </div>
                {appt.payment_status === "screenshot_received" && (
                  <span style={{ background: C.orangeLight, color: C.orange, border: `1px solid ${C.orangeBorder}`, fontSize: 10, fontWeight: 800, padding: "4px 10px", borderRadius: 100 }}>PERLU CEK</span>
                )}
              </div>
              <div style={{ padding: 20 }}>
                <a href={appt.payment_screenshot_url!} target="_blank" rel="noopener noreferrer"
                  style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 12, background: C.bg, borderRadius: 16, border: `2px dashed ${C.border}`, padding: "32px 20px", textDecoration: "none", cursor: "pointer", transition: "all 0.2s" }}
                  onMouseEnter={e => e.currentTarget.style.borderColor = C.blueBorder} onMouseLeave={e => e.currentTarget.style.borderColor = C.border}>
                  <FileText size={40} color={C.muted} strokeWidth={1} />
                  <p style={{ margin: 0, fontSize: 14, fontWeight: 800, color: C.text }}>Lihat Bukti Foto</p>
                </a>
                <div style={{ marginTop: 16, display: "flex", gap: 12 }}>
                  <button onClick={() => setShowScreenshot(true)}
                    style={{ flex: 1, padding: "12px", background: C.white, color: C.text, border: `1px solid ${C.border}`, borderRadius: 12, fontWeight: 800, fontSize: 13, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
                    <Search size={16} /> Pratinjau
                  </button>
                  {canConfirmPayment && (
                    <button onClick={() => onConfirmPayment(appt.id)} disabled={isActing}
                      style={{ flex: 1, padding: "12px", background: isActing ? C.muted : C.emerald, color: C.white, border: "none", borderRadius: 12, fontWeight: 800, fontSize: 13, cursor: isActing ? "not-allowed" : "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 6, boxShadow: "0 4px 12px rgba(16,185,129,0.2)" }}>
                      {isActing ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle size={16} />} 
                      {isActing ? "Proses..." : "Konfirmasi"}
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Customer */}
          <div style={{ background: C.bg, border: `1px solid ${C.border}`, borderRadius: 20, padding: 20 }}>
            <p style={{ fontSize: 12, fontWeight: 800, color: C.muted, textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 16, display: "flex", alignItems: "center", gap: 8 }}><User size={16} /> Data Pelanggan</p>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {appt.customer_name && (
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <div style={{ width: 36, height: 36, borderRadius: "50%", background: C.white, border: `1px solid ${C.border}`, display: "flex", alignItems: "center", justifyContent: "center", color: C.text }}><User size={16} /></div>
                  <span style={{ fontSize: 15, fontWeight: 800, color: C.text }}>{appt.customer_name}</span>
                </div>
              )}
              {appt.customer_phone && (
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <div style={{ width: 36, height: 36, borderRadius: "50%", background: C.emeraldLight, border: `1px solid ${C.emeraldBorder}`, display: "flex", alignItems: "center", justifyContent: "center", color: C.emerald }}><Phone size={16} /></div>
                  <a href={`https://wa.me/${waLink(appt.customer_phone)}`} target="_blank" rel="noopener noreferrer"
                    style={{ fontSize: 15, color: C.text, fontWeight: 700, textDecoration: "none" }}>
                    {formatPhone(appt.customer_phone)}
                  </a>
                </div>
              )}
              {!appt.customer_name && !appt.customer_phone && (
                <p style={{ fontSize: 14, color: C.muted, fontStyle: "italic", margin: 0 }}>Data tidak tersedia</p>
              )}
            </div>
          </div>

          {/* Details */}
          <div style={{ background: C.bg, border: `1px solid ${C.border}`, borderRadius: 20, padding: 20 }}>
            <p style={{ fontSize: 12, fontWeight: 800, color: C.muted, textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 16, display: "flex", alignItems: "center", gap: 8 }}><Briefcase size={16} /> Detail Pesanan</p>
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
                <Briefcase size={18} color={C.muted} style={{ marginTop: 2 }} />
                <span style={{ fontSize: 15, fontWeight: 800, color: C.text, lineHeight: 1.4 }}>{appt.service_name}</span>
              </div>
              <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
                <Calendar size={18} color={C.muted} style={{ marginTop: 2 }} />
                <span style={{ fontSize: 15, color: C.text, fontWeight: 600 }}>{formatScheduled(appt.scheduled_at)}</span>
              </div>
              {appt.duration_minutes && (
                <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
                  <Clock size={18} color={C.muted} style={{ marginTop: 2 }} />
                  <span style={{ fontSize: 15, color: C.text, fontWeight: 600 }}>{appt.duration_minutes} menit</span>
                </div>
              )}
              {appt.notes && (
                <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
                  <FileText size={18} color={C.muted} style={{ marginTop: 2 }} />
                  <span style={{ fontSize: 14, color: C.muted, lineHeight: 1.6, fontWeight: 500 }}>
                    {appt.notes.replace("Via WhatsApp.", "").replace(/\[.*?\]/g, "").trim()}
                  </span>
                </div>
              )}
              {appt.staff_notes && (
                <div style={{ background: C.orangeLight, border: `1px solid ${C.orangeBorder}`, borderRadius: 12, padding: "12px 16px", marginTop: 8 }}>
                  <p style={{ fontSize: 12, fontWeight: 800, color: C.orange, textTransform: "uppercase", letterSpacing: "0.05em", margin: "0 0 8px", display: "flex", alignItems: "center", gap: 6 }}><Lock size={14} /> Catatan Internal</p>
                  <p style={{ fontSize: 14, color: "#92400E", margin: 0, lineHeight: 1.6, fontWeight: 600 }}>{appt.staff_notes}</p>
                </div>
              )}
            </div>
          </div>

          {/* Payment Info */}
          <div style={{
            background: appt.payment_status === "paid" || appt.payment_status === "cod" ? C.emeraldLight
              : appt.payment_status === "screenshot_received" ? C.blueLight : C.white,
            border: `1px solid ${appt.payment_status === "paid" || appt.payment_status === "cod" ? C.emeraldBorder
              : appt.payment_status === "screenshot_received" ? C.blueBorder : C.border}`,
            borderRadius: 20, padding: 20,
          }}>
            <p style={{ fontSize: 12, fontWeight: 800, color: C.muted, textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 16, display: "flex", alignItems: "center", gap: 8 }}><CreditCard size={16} /> Informasi Tagihan</p>
            <div style={{ display: "flex", flexDirection: "column", gap: 12, marginBottom: 20 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: 14, color: C.muted, fontWeight: 600 }}>Total Tagihan</span>
                <span style={{ fontSize: 18, fontWeight: 900, color: C.text }}>{formatAmount(appt.payment_amount)}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingTop: 12, borderTop: `1px dashed ${C.border}` }}>
                <span style={{ fontSize: 14, color: C.muted, fontWeight: 600 }}>Metode</span>
                <span style={{ fontSize: 14, fontWeight: 800, color: C.text, textTransform: "capitalize" }}>
                  {appt.payment_method === "cod" ? "COD (Bayar di Tempat)" : appt.payment_method || "—"}
                </span>
              </div>
              {appt.payment_confirmed_at && (
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingTop: 12, borderTop: `1px dashed ${C.border}` }}>
                  <span style={{ fontSize: 14, color: C.muted, fontWeight: 600 }}>Waktu Dikonfirmasi</span>
                  <span style={{ fontSize: 13, color: C.emerald, fontWeight: 800 }}>
                    {new Date(appt.payment_confirmed_at).toLocaleDateString("id-ID", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}
                  </span>
                </div>
              )}
            </div>
            {!hasProof && canConfirmPayment && (
              <button onClick={() => onConfirmPayment(appt.id)} disabled={isActing}
                style={{ width: "100%", padding: "14px", borderRadius: 100, background: isActing ? C.muted : C.emerald, color: C.white, border: "none", fontWeight: 800, fontSize: 14, cursor: isActing ? "not-allowed" : "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 8, boxShadow: "0 8px 16px rgba(16,185,129,0.2)", transition: "transform 0.2s" }} onMouseEnter={e => e.currentTarget.style.transform = "translateY(-2px)"} onMouseLeave={e => e.currentTarget.style.transform = "none"}>
                {isActing ? <Loader2 size={18} className="animate-spin" /> : <CheckCircle size={18} />} 
                {isActing ? "Proses..." : "Konfirmasi Pembayaran Lunas"}
              </button>
            )}
            {appt.payment_status === "paid" && (<div style={{ display: "flex", alignItems: "center", gap: 8 }}><CheckCircle size={18} color={C.emerald} /><span style={{ fontSize: 14, fontWeight: 800, color: C.emerald }}>Pembayaran lunas terkonfirmasi</span></div>)}
            {appt.payment_status === "cod" && (<div style={{ display: "flex", alignItems: "center", gap: 8 }}><Handshake size={18} color={C.emerald} /><span style={{ fontSize: 14, fontWeight: 800, color: C.emerald }}>COD — tagih saat bertemu</span></div>)}
            {appt.payment_status === "free" && (<div style={{ display: "flex", alignItems: "center", gap: 8 }}><Gift size={18} color={C.purple} /><span style={{ fontSize: 14, fontWeight: 800, color: C.purple }}>Tidak ada biaya tagihan</span></div>)}
          </div>

          {/* Confirm booking */}
          {canConfirm && (
            <div style={{ background: paymentBlocked ? C.redLight : C.emeraldLight, border: `1px solid ${paymentBlocked ? C.redBorder : C.emeraldBorder}`, borderRadius: 20, padding: 20 }}>
              {paymentBlocked ? (
                <div>
                  <p style={{ fontSize: 14, color: C.red, fontWeight: 800, marginBottom: 8, display: "flex", alignItems: "center", gap: 8 }}><AlertCircle size={18} /> Pembayaran belum dikonfirmasi</p>
                  <p style={{ fontSize: 13, color: "#991B1B", lineHeight: 1.6, margin: 0, fontWeight: 500 }}>
                    {appt.payment_status === "screenshot_received"
                      ? "Pelanggan sudah kirim bukti transfer. Silakan konfirmasi pembayaran di atas untuk melanjutkan."
                      : "Sistem masih menunggu pelanggan mengirim screenshot bukti transfer."}
                  </p>
                  {appt.payment_status === "screenshot_received" && (
                    <button onClick={() => onConfirmPayment(appt.id)} disabled={isActing}
                      style={{ marginTop: 16, width: "100%", padding: "14px", borderRadius: 100, background: isActing ? C.muted : C.emerald, color: C.white, border: "none", fontWeight: 800, fontSize: 14, cursor: isActing ? "not-allowed" : "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 8, boxShadow: "0 8px 16px rgba(16,185,129,0.2)" }}>
                      {isActing ? <Loader2 size={18} className="animate-spin" /> : <CheckCircle size={18} />} Konfirmasi Bayar Sekarang
                    </button>
                  )}
                </div>
              ) : (
                <>
                  <p style={{ fontSize: 14, color: C.emerald, marginBottom: 16, fontWeight: 700, lineHeight: 1.5, display: "flex", alignItems: "flex-start", gap: 8 }}>
                    <MessageCircle size={18} style={{ marginTop: 2, flexShrink: 0 }} />
                    {isWalkIn
                      ? "Pelanggan akan menerima WhatsApp konfirmasi jadwal kunjungan."
                      : "Pelanggan akan menerima pesan WhatsApp konfirmasi reservasi."}
                  </p>
                  <button onClick={() => onConfirm(appt.id)} disabled={isActing}
                    style={{ width: "100%", padding: "14px", borderRadius: 100, background: isActing ? C.muted : C.text, color: C.white, border: "none", fontWeight: 800, fontSize: 15, cursor: isActing ? "not-allowed" : "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 8, boxShadow: "0 8px 16px rgba(15,23,42,0.15)", transition: "transform 0.2s" }} onMouseEnter={e => e.currentTarget.style.transform = "translateY(-2px)"} onMouseLeave={e => e.currentTarget.style.transform = "none"}>
                    {isActing ? <Loader2 size={18} className="animate-spin" /> : <CheckCircle size={18} />} 
                    {isWalkIn ? "Konfirmasi Kunjungan" : "Konfirmasi Janji Temu"}
                  </button>
                </>
              )}
            </div>
          )}

          <div style={{ display: "flex", gap: 12 }}>
            {canDone && (
              <button onClick={() => onDone(appt.id)} disabled={isActing}
                style={{ flex: 2, padding: "14px", borderRadius: 100, background: isActing ? C.muted : C.blue, color: C.white, border: "none", fontWeight: 800, fontSize: 14, cursor: isActing ? "not-allowed" : "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 8, boxShadow: "0 8px 16px rgba(59,130,246,0.2)" }}>
                {isActing ? <Loader2 size={18} className="animate-spin" /> : <CheckSquare size={18} />}
                {isWalkIn ? "Kunjungan Selesai" : "Tandai Selesai"}
              </button>
            )}

            {canCancel && (
              <button onClick={() => onCancel(appt.id)} disabled={isActing}
                style={{ flex: 1, padding: "14px", borderRadius: 100, background: C.white, color: C.red, border: `1px solid ${C.red}`, fontWeight: 800, fontSize: 14, cursor: isActing ? "not-allowed" : "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
                {isActing ? <Loader2 size={18} className="animate-spin" /> : <XCircle size={18} />} Batal
              </button>
            )}
          </div>

          <p style={{ fontSize: 13, color: C.muted, textAlign: "center", fontWeight: 600, marginTop: 8 }}>
            Masuk pada {new Date(appt.created_at).toLocaleDateString("id-ID", { day: "2-digit", month: "long", hour: "2-digit", minute: "2-digit" })}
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
      .catch(() => toast.error("Tidak dapat memuat data."))
      .finally(() => setLoading(false));
  }, []); // eslint-disable-line

  const handleConfirmPayment = async (id: string) => {
    setActing(id);
    try {
      const res = await appointmentsApi.confirmPayment(id);
      toast.success("Pembayaran dikonfirmasi!");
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
      toast.success(isWalkIn ? "Kunjungan dikonfirmasi! Pesan WhatsApp terkirim." : "Dikonfirmasi! Pesan WhatsApp terkirim.");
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
      toast.success("Ditandai selesai!");
      setAppointments(prev => prev.map(a => a.id === id ? res.data : a));
      setSelected(res.data);
    } catch { toast.error("Terjadi kesalahan."); }
    finally { setActing(null); }
  };

  const handleCancel = async (id: string) => {
    if (!confirm("Apakah Anda yakin ingin membatalkan janji temu ini?")) return;
    setActing(id);
    try {
      const res = await appointmentsApi.cancel(id);
      toast.success("Dibatalkan.");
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
    <div style={{ maxWidth: 1280, margin: "0 auto", padding: "24px 20px" }}>
      <style>{`
        .ftab { padding: 10px 18px; border-radius: 100px; font-size: 14px; font-weight: 700; cursor: pointer; border: 1px solid transparent; background: transparent; color: ${C.muted}; transition: all 0.2s; font-family: 'Plus Jakarta Sans', sans-serif; display: inline-flex; align-items: center; gap: 8px; }
        .ftab:hover { color: ${C.text}; background: ${C.bg}; border-color: ${C.border}; }
        .ftab.on { background: ${C.text}; color: white; border-color: ${C.text}; box-shadow: 0 4px 12px rgba(15,23,42,0.15); }
        .src-tab { padding: 10px 16px; border-radius: 100px; border: 1px solid ${C.border}; background: white; color: ${C.muted}; cursor: pointer; font-size: 13px; font-weight: 700; transition: all 0.2s; font-family: 'Plus Jakarta Sans', sans-serif; display: inline-flex; align-items: center; gap: 6px; }
        .src-tab:hover { background: ${C.bg}; }
        .src-tab.on-wa { background: ${C.emeraldLight}; color: ${C.emerald}; border-color: ${C.emeraldBorder}; }
        .src-tab.on-wi { background: ${C.blueLight}; color: ${C.blue}; border-color: ${C.blueBorder}; }
        .appt-row { transition: background 0.2s ease, transform 0.2s ease; cursor: pointer; }
        .appt-row:hover { background: ${C.bg} !important; }
        .appt-row.sel { background: ${C.tealLight} !important; border-color: ${C.tealBorder} !important; }
        .inp:focus { border-color: ${C.teal} !important; box-shadow: 0 0 0 4px ${C.tealLight} !important; }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
        @keyframes modalFadeIn { from { opacity: 0; transform: translate(-50%, -45%); } to { opacity: 1; transform: translate(-50%, -50%); } }
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>

      {showWalkInModal && <WalkInModal onClose={() => setShowWalkInModal(false)} onCreated={handleCreated} />}

      {/* Header section */}
      <div style={{ marginBottom: 32 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 16 }}>
          <div>
            <h1 style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 28, fontWeight: 800, color: C.text, margin: "0 0 6px", display: "flex", alignItems: "center", gap: 12, letterSpacing: "-0.02em" }}>
              <Calendar size={32} color={C.teal} /> Reservasi & Janji Temu
            </h1>
            <p style={{ color: C.muted, fontSize: 15, margin: 0, fontWeight: 500 }}>Kelola jadwal kunjungan dan pesanan dari pelanggan Anda.</p>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <LogoUploader current={logoDataUrl} onLogo={handleLogo} />
            <button onClick={() => setShowWalkInModal(true)} style={{ background: C.text, color: C.white, border: "none", borderRadius: 100, padding: "12px 24px", fontSize: 14, fontWeight: 800, cursor: "pointer", display: "flex", alignItems: "center", gap: 8, boxShadow: "0 8px 16px rgba(15,23,42,0.15)", transition: "transform 0.2s", fontFamily: "inherit" }} onMouseEnter={e => e.currentTarget.style.transform = "translateY(-2px)"} onMouseLeave={e => e.currentTarget.style.transform = "none"}>
              <Plus size={18} strokeWidth={2.5} /> Buat Janji Manual
            </button>
          </div>
        </div>

        {/* Action alerts */}
        <div style={{ display: "flex", gap: 12, marginTop: 24, flexWrap: "wrap" }}>
          <div style={{ position: "relative", width: "100%", maxWidth: 320 }}>
            <Search size={16} color={C.muted} style={{ position: "absolute", left: 16, top: "50%", transform: "translateY(-50%)" }} />
            <input type="text" placeholder="Cari nama, nomor, atau layanan..." value={search} onChange={e => setSearch(e.target.value)}
              style={{ width: "100%", padding: "12px 16px 12px 42px", borderRadius: 100, border: `1px solid ${C.border}`, fontSize: 14, outline: "none", fontFamily: "inherit", color: C.text, transition: "border-color 0.2s, box-shadow 0.2s" }}
              className="inp" />
          </div>

          {screenshotCount > 0 && (
            <div style={{ background: C.blueLight, border: `1px solid ${C.blueBorder}`, borderRadius: 100, padding: "10px 20px", display: "flex", alignItems: "center", gap: 8 }}>
              <Camera size={16} color={C.blue} />
              <span style={{ fontSize: 14, color: C.blue, fontWeight: 800 }}>{screenshotCount} bukti bayar menunggu konfirmasi</span>
            </div>
          )}
          {pendingCount > 0 && screenshotCount === 0 && (
            <div style={{ background: C.orangeLight, border: `1px solid ${C.orangeBorder}`, borderRadius: 100, padding: "10px 20px", display: "flex", alignItems: "center", gap: 8 }}>
              <Clock size={16} color={C.orange} />
              <span style={{ fontSize: 14, color: C.orange, fontWeight: 800 }}>{pendingCount} perlu dikonfirmasi</span>
            </div>
          )}
          {walkInCount > 0 && (
            <div style={{ background: C.blueLight, border: `1px solid ${C.blueBorder}`, borderRadius: 100, padding: "10px 20px", cursor: "pointer", display: "flex", alignItems: "center", gap: 8, transition: "background 0.2s" }}
              onClick={() => setSourceFilter(sourceFilter === "walk_in" ? "all" : "walk_in")} onMouseEnter={e => e.currentTarget.style.background = C.blueBorder} onMouseLeave={e => e.currentTarget.style.background = C.blueLight}>
              <Building size={16} color={C.blue} />
              <span style={{ fontSize: 14, color: C.blue, fontWeight: 800 }}>
                {walkInCount} kunjungan kantor {sourceFilter === "walk_in" ? "(hapus filter)" : "(filter)"}
              </span>
            </div>
          )}
        </div>

        {/* Filter row */}
        <div style={{ display: "flex", gap: 8, marginTop: 24, flexWrap: "wrap", alignItems: "center", paddingBottom: 16, borderBottom: `1px solid ${C.border}` }}>
          {/* Status tabs */}
          {MAIN_TABS.map(tab => (
            <button key={tab.key} className={`ftab${filter === tab.key ? " on" : ""}`} onClick={() => setFilter(tab.key)}>
              {tab.label}
              {tabCounts[tab.key] > 0 && (
                <span style={{ borderRadius: 100, padding: "2px 8px", fontSize: 11, fontWeight: 800, background: filter === tab.key ? "rgba(255,255,255,0.25)" : C.bg, color: filter === tab.key ? C.white : C.muted, border: filter === tab.key ? "none" : `1px solid ${C.border}` }}>
                  {tabCounts[tab.key]}
                </span>
              )}
            </button>
          ))}
          {/* Divider */}
          <span style={{ width: 1, height: 24, background: C.border, margin: "0 8px" }} />
          {/* Source filter */}
          <button className={`src-tab${sourceFilter === "all" ? " ftab on" : ""}`}
            onClick={() => setSourceFilter("all")}
            style={{ padding: "10px 18px", borderRadius: 100, border: `1px solid ${C.border}`, background: sourceFilter === "all" ? C.text : C.white, color: sourceFilter === "all" ? C.white : C.muted, cursor: "pointer", fontSize: 13, fontWeight: 700, display: "inline-flex", gap: 6 }}>
            Semua Sumber
          </button>
          <button className={`src-tab${sourceFilter === "whatsapp" ? " on-wa" : ""}`}
            onClick={() => setSourceFilter(sourceFilter === "whatsapp" ? "all" : "whatsapp")}>
            <MessageCircle size={14} /> WhatsApp
          </button>
          <button className={`src-tab${sourceFilter === "walk_in" ? " on-wi" : ""}`}
            onClick={() => setSourceFilter(sourceFilter === "walk_in" ? "all" : "walk_in")}>
            <Building size={14} /> Kunjungan Kantor
          </button>
        </div>
      </div>

      {loading ? (
        <div style={{ textAlign: "center", padding: "120px 0", color: C.muted, display: "flex", flexDirection: "column", alignItems: "center", gap: 16 }}>
          <Loader2 size={40} className="animate-spin" color={C.teal} />
          <span style={{ fontSize: 15, fontWeight: 700 }}>Memuat janji temu...</span>
        </div>
      ) : appointments.length === 0 ? <EmptyState onNew={() => setShowWalkInModal(true)} /> : (
        <div style={{ display: "flex", gap: 24, alignItems: "flex-start" }}>
          {/* Table */}
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ background: C.white, borderRadius: 24, border: `1px solid ${C.border}`, overflow: "hidden", boxShadow: "0 4px 24px rgba(0,0,0,0.03)" }}>
              {filtered.length === 0 ? (
                <div style={{ padding: "80px 40px", textAlign: "center", color: C.muted, fontSize: 15, fontWeight: 600 }}>Tidak ada janji temu yang sesuai filter.</div>
              ) : (
                <table style={{ width: "100%", borderCollapse: "collapse" }}>
                  <thead>
                    <tr style={{ background: C.bg, borderBottom: `1px solid ${C.border}` }}>
                      {["Sumber", "Layanan", "Pelanggan", "Tanggal", "Bayar", "Bukti", "Pembayaran", "Status", "Diterima"].map(h => (
                        <th key={h} style={{ padding: "16px 20px", textAlign: "left", fontSize: 12, color: C.muted, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.05em" }}>{h}</th>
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
                          style={{ borderBottom: `1px solid ${C.border}`, background: hasProof && a.payment_status === "screenshot_received" ? C.blueLight : isWI ? "#F8FAFF" : "transparent" }}>
                          <td style={{ padding: "16px 20px" }}>
                            <span style={{ padding: "6px 12px", borderRadius: 100, fontSize: 12, fontWeight: 800, color: src.color, background: src.bg, whiteSpace: "nowrap", display: "inline-flex", alignItems: "center", gap: 6 }}>
                              {src.icon} {isWI ? "Kantor" : "WA"}
                            </span>
                          </td>
                          <td style={{ padding: "16px 20px" }}><p style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontWeight: 800, color: C.text, fontSize: 15, margin: 0 }}>{a.service_name}</p></td>
                          <td style={{ padding: "16px 20px" }}>
                            {a.customer_name ? (
                              <div>
                                <p style={{ fontWeight: 800, color: C.text, fontSize: 14, margin: "0 0 4px" }}>{a.customer_name}</p>
                                {a.customer_phone && <p style={{ color: C.teal, fontSize: 13, margin: 0, fontWeight: 700 }}>{formatPhone(a.customer_phone)}</p>}
                              </div>
                            ) : <span style={{ color: C.muted, fontStyle: "italic", fontSize: 13 }}>—</span>}
                          </td>
                          <td style={{ padding: "16px 20px" }}><p style={{ fontSize: 14, color: C.text, fontWeight: 600, margin: 0 }}>{formatScheduled(a.scheduled_at)}</p></td>
                          <td style={{ padding: "16px 20px" }}><p style={{ fontWeight: 800, color: a.payment_amount ? C.text : C.muted, fontSize: 14, margin: 0 }}>{formatAmount(a.payment_amount)}</p></td>
                          <td style={{ padding: "16px 20px" }}>
                            {hasProof ? (
                              <a href={a.payment_screenshot_url!} target="_blank" rel="noopener noreferrer" onClick={e => e.stopPropagation()}
                                style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 44, height: 44, background: C.blueLight, borderRadius: 10, border: `2px solid ${C.blueBorder}`, textDecoration: "none", color: C.blue, transition: "all 0.2s" }} onMouseEnter={e => { e.currentTarget.style.borderColor = C.blue; e.currentTarget.style.background = C.white; }} onMouseLeave={e => { e.currentTarget.style.borderColor = C.blueBorder; e.currentTarget.style.background = C.blueLight; }}>
                                <ImageIcon size={20} strokeWidth={2} />
                              </a>
                            ) : <span style={{ color: C.muted, fontSize: 13, fontWeight: 600 }}>—</span>}
                          </td>
                          <td style={{ padding: "16px 20px" }}>
                            <span style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "6px 12px", borderRadius: 100, fontSize: 12, fontWeight: 800, color: pst.color, background: pst.bg, border: `1px solid ${pst.border}` }}>
                              {pst.icon} {pst.label}{a.payment_status === "screenshot_received" && " 🔔"}
                            </span>
                          </td>
                          <td style={{ padding: "16px 20px" }}>
                            <span style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "6px 12px", borderRadius: 100, fontSize: 12, fontWeight: 800, color: st.color, background: st.bg, border: `1px solid ${st.border}` }}>
                              {st.icon} {st.label}
                            </span>
                          </td>
                          <td style={{ padding: "16px 20px", color: C.muted, fontSize: 13, fontWeight: 600 }}>{timeAgo(a.created_at)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>
          
          {/* Detail Side Panel */}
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