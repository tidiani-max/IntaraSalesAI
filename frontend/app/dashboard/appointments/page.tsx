"use client";
import { useEffect, useState, useRef } from "react";
import { appointmentsApi, authApi } from "@/lib/api";
import { Appointment, AppointmentStatus, Business, BusinessType } from "@/types";
import toast from "react-hot-toast";
import Cookies from "js-cookie";

const NAVY = "#1B2A6B";
const TEAL = "#2A9D8F";
const C = { border: "#E5E7EB", bg: "#F9FAFB", muted: "#6B7280", text: "#111827", white: "#FFFFFF" };

// ── Per-type vocabulary ───────────────────────────────────────────────────────
interface TypeVocab {
  pageTitle: string;
  pageIcon: string;
  pageDesc: string;
  itemLabel: string;
  newButtonLabel: string;
  newButtonIcon: string;
  modalTitle: string;
  modalSubtitle: string;
  modalBanner: string;
  servicePlaceholder: string;
  emptyTitle: string;
  emptyDesc: string;
  confirmLabel: string;
  doneLabel: string;
  walkInBadge: string;
  waBadge: string;
  walkInAlert: string;
  confirmMsg: string;
}

const VOCAB: Record<BusinessType, TypeVocab> = {
  travel_packages: {
    pageTitle: "Pendaftaran Jamaah",
    pageIcon: "📋",
    pageDesc: "Kelola pendaftaran dan konsultasi calon jamaah Anda.",
    itemLabel: "pendaftaran",
    newButtonLabel: "Buat Janji Konsultasi",
    newButtonIcon: "🕌",
    modalTitle: "Buat Janji Konsultasi",
    modalSubtitle: "Kunjungan Kantor",
    modalBanner: "Untuk calon jamaah yang ingin berkonsultasi langsung ke kantor. Setelah dikonfirmasi, jamaah akan menerima pesan WhatsApp otomatis.",
    servicePlaceholder: "Contoh: Konsultasi Paket Umrah Reguler 9 Hari",
    emptyTitle: "Belum ada pendaftaran atau konsultasi",
    emptyDesc: "Pendaftaran dari WhatsApp muncul otomatis di sini. Atau buat janji konsultasi kantor secara manual.",
    confirmLabel: "✅ Konfirmasi Konsultasi",
    doneLabel: "🏁 Konsultasi Selesai",
    walkInBadge: "🕌 Kantor",
    waBadge: "💬 WA",
    walkInAlert: "🕌 Calon jamaah akan datang ke kantor untuk konsultasi.",
    confirmMsg: "📲 Jamaah akan menerima konfirmasi jadwal konsultasi via WhatsApp.",
  },
  health: {
    pageTitle: "Janji Temu Pasien",
    pageIcon: "🏥",
    pageDesc: "Kelola jadwal konsultasi dan pemeriksaan pasien Anda.",
    itemLabel: "janji",
    newButtonLabel: "Buat Janji Pasien",
    newButtonIcon: "🏥",
    modalTitle: "Buat Janji Pasien Baru",
    modalSubtitle: "Kunjungan Klinik",
    modalBanner: "Untuk pasien yang ingin membuat janji langsung ke klinik. Setelah dikonfirmasi, pasien akan menerima pesan WhatsApp otomatis.",
    servicePlaceholder: "Contoh: Konsultasi Umum, Pemeriksaan Gigi",
    emptyTitle: "Belum ada janji pasien",
    emptyDesc: "Janji dari WhatsApp muncul otomatis di sini. Atau buat janji klinik secara manual.",
    confirmLabel: "✅ Konfirmasi Janji",
    doneLabel: "🏁 Pemeriksaan Selesai",
    walkInBadge: "🏥 Klinik",
    waBadge: "💬 WA",
    walkInAlert: "🏥 Pasien akan datang langsung ke klinik.",
    confirmMsg: "📲 Pasien akan menerima konfirmasi jadwal via WhatsApp.",
  },
  education: {
    pageTitle: "Jadwal Belajar",
    pageIcon: "📚",
    pageDesc: "Kelola pendaftaran dan jadwal kelas siswa Anda.",
    itemLabel: "jadwal",
    newButtonLabel: "Buat Jadwal Baru",
    newButtonIcon: "📚",
    modalTitle: "Buat Jadwal Siswa Baru",
    modalSubtitle: "Pendaftaran Langsung",
    modalBanner: "Untuk siswa yang mendaftar langsung ke kantor. Setelah dikonfirmasi, siswa akan menerima konfirmasi via WhatsApp.",
    servicePlaceholder: "Contoh: Kursus Bahasa Inggris Pemula",
    emptyTitle: "Belum ada jadwal",
    emptyDesc: "Pendaftaran dari WhatsApp muncul otomatis di sini. Atau buat jadwal secara manual.",
    confirmLabel: "✅ Konfirmasi Jadwal",
    doneLabel: "🏁 Kelas Selesai",
    walkInBadge: "🏫 Kantor",
    waBadge: "💬 WA",
    walkInAlert: "🏫 Siswa mendaftar langsung ke kantor.",
    confirmMsg: "📲 Siswa akan menerima konfirmasi jadwal via WhatsApp.",
  },
  real_estate: {
    pageTitle: "Janji Survei Properti",
    pageIcon: "🏠",
    pageDesc: "Kelola jadwal kunjungan dan survei properti klien Anda.",
    itemLabel: "jadwal survei",
    newButtonLabel: "Buat Jadwal Survei",
    newButtonIcon: "🏠",
    modalTitle: "Buat Jadwal Survei Baru",
    modalSubtitle: "Survei Langsung",
    modalBanner: "Untuk klien yang ingin menjadwalkan survei properti. Setelah dikonfirmasi, klien akan menerima konfirmasi via WhatsApp.",
    servicePlaceholder: "Contoh: Survei Villa 3 Kamar Bali",
    emptyTitle: "Belum ada jadwal survei",
    emptyDesc: "Permintaan survei dari WhatsApp muncul otomatis di sini. Atau buat jadwal secara manual.",
    confirmLabel: "✅ Konfirmasi Jadwal Survei",
    doneLabel: "🏁 Survei Selesai",
    walkInBadge: "🏠 Survei",
    waBadge: "💬 WA",
    walkInAlert: "🏠 Klien akan melakukan kunjungan survei properti.",
    confirmMsg: "📲 Klien akan menerima konfirmasi jadwal survei via WhatsApp.",
  },
  events: {
    pageTitle: "Reservasi Acara",
    pageIcon: "🎉",
    pageDesc: "Kelola reservasi dan konsultasi acara klien Anda.",
    itemLabel: "reservasi",
    newButtonLabel: "Buat Reservasi Baru",
    newButtonIcon: "🎉",
    modalTitle: "Buat Reservasi Baru",
    modalSubtitle: "Kunjungan Langsung",
    modalBanner: "Untuk klien yang ingin berkonsultasi langsung. Setelah dikonfirmasi, klien akan menerima konfirmasi via WhatsApp.",
    servicePlaceholder: "Contoh: Konsultasi Paket DJ + Sound System",
    emptyTitle: "Belum ada reservasi",
    emptyDesc: "Reservasi dari WhatsApp muncul otomatis di sini. Atau buat reservasi secara manual.",
    confirmLabel: "✅ Konfirmasi Reservasi",
    doneLabel: "🎉 Acara Selesai",
    walkInBadge: "🎉 Kantor",
    waBadge: "💬 WA",
    walkInAlert: "🎉 Klien akan datang langsung untuk konsultasi acara.",
    confirmMsg: "📲 Klien akan menerima konfirmasi reservasi via WhatsApp.",
  },
  transport: {
    pageTitle: "Reservasi Perjalanan",
    pageIcon: "🚗",
    pageDesc: "Kelola reservasi dan pemesanan tiket pelanggan Anda.",
    itemLabel: "reservasi",
    newButtonLabel: "Buat Reservasi Baru",
    newButtonIcon: "🚗",
    modalTitle: "Buat Reservasi Baru",
    modalSubtitle: "Pemesanan Langsung",
    modalBanner: "Untuk pelanggan yang memesan tiket atau kursi langsung. Setelah dikonfirmasi, pelanggan akan menerima konfirmasi via WhatsApp.",
    servicePlaceholder: "Contoh: Jakarta → Bandung, Bus Eksekutif",
    emptyTitle: "Belum ada reservasi",
    emptyDesc: "Reservasi dari WhatsApp muncul otomatis di sini. Atau buat reservasi secara manual.",
    confirmLabel: "✅ Konfirmasi Reservasi",
    doneLabel: "🏁 Perjalanan Selesai",
    walkInBadge: "🚗 Loket",
    waBadge: "💬 WA",
    walkInAlert: "🚗 Pelanggan memesan langsung di loket.",
    confirmMsg: "📲 Pelanggan akan menerima konfirmasi tiket via WhatsApp.",
  },
  service_information: {
    pageTitle: "Janji Temu",
    pageIcon: "📅",
    pageDesc: "Kelola semua janji temu pelanggan Anda.",
    itemLabel: "janji",
    newButtonLabel: "Buat Janji Kunjungan",
    newButtonIcon: "🏢",
    modalTitle: "Buat Janji Temu Baru",
    modalSubtitle: "Kunjungan Kantor",
    modalBanner: "Untuk pelanggan yang ingin berkunjung langsung. Setelah dikonfirmasi, pelanggan akan menerima pesan WhatsApp otomatis.",
    servicePlaceholder: "Contoh: Potong Rambut, Konsultasi, Servis HP",
    emptyTitle: "Belum ada janji temu",
    emptyDesc: "Janji dari WhatsApp muncul otomatis di sini. Atau buat janji kunjungan secara manual.",
    confirmLabel: "✅ Konfirmasi Janji",
    doneLabel: "🏁 Layanan Selesai",
    walkInBadge: "🏢 Kantor",
    waBadge: "💬 WA",
    walkInAlert: "🏢 Pelanggan akan datang langsung ke tempat Anda.",
    confirmMsg: "📲 Pelanggan akan menerima konfirmasi via WhatsApp.",
  },
  products_seller: {
    pageTitle: "Janji Temu",
    pageIcon: "📅",
    pageDesc: "Kelola janji temu pelanggan Anda.",
    itemLabel: "janji",
    newButtonLabel: "Buat Janji Baru",
    newButtonIcon: "🏢",
    modalTitle: "Buat Janji Baru",
    modalSubtitle: "Kunjungan",
    modalBanner: "Buat janji temu manual. Pelanggan akan menerima konfirmasi via WhatsApp.",
    servicePlaceholder: "Contoh: Konsultasi produk",
    emptyTitle: "Belum ada janji temu",
    emptyDesc: "Janji dari WhatsApp muncul otomatis di sini.",
    confirmLabel: "✅ Konfirmasi",
    doneLabel: "🏁 Selesai",
    walkInBadge: "🏢 Kantor",
    waBadge: "💬 WA",
    walkInAlert: "Pelanggan akan datang langsung.",
    confirmMsg: "📲 Pelanggan akan menerima konfirmasi via WhatsApp.",
  },
  fnb: {
    pageTitle: "Janji Temu",
    pageIcon: "📅",
    pageDesc: "Kelola janji temu pelanggan Anda.",
    itemLabel: "janji",
    newButtonLabel: "Buat Janji Baru",
    newButtonIcon: "🏢",
    modalTitle: "Buat Janji Baru",
    modalSubtitle: "Kunjungan",
    modalBanner: "Buat janji temu manual. Pelanggan akan menerima konfirmasi via WhatsApp.",
    servicePlaceholder: "Contoh: Konsultasi katering",
    emptyTitle: "Belum ada janji temu",
    emptyDesc: "Janji dari WhatsApp muncul otomatis di sini.",
    confirmLabel: "✅ Konfirmasi",
    doneLabel: "🏁 Selesai",
    walkInBadge: "🏢 Kantor",
    waBadge: "💬 WA",
    walkInAlert: "Pelanggan akan datang langsung.",
    confirmMsg: "📲 Pelanggan akan menerima konfirmasi via WhatsApp.",
  },
  custom: {
    pageTitle: "Janji Temu",
    pageIcon: "📅",
    pageDesc: "Kelola janji temu pelanggan Anda.",
    itemLabel: "janji",
    newButtonLabel: "Buat Janji Baru",
    newButtonIcon: "🏢",
    modalTitle: "Buat Janji Baru",
    modalSubtitle: "Kunjungan",
    modalBanner: "Buat janji temu manual. Pelanggan akan menerima konfirmasi via WhatsApp.",
    servicePlaceholder: "Layanan / tujuan kunjungan",
    emptyTitle: "Belum ada janji temu",
    emptyDesc: "Janji dari WhatsApp muncul otomatis di sini.",
    confirmLabel: "✅ Konfirmasi",
    doneLabel: "🏁 Selesai",
    walkInBadge: "🏢 Kantor",
    waBadge: "💬 WA",
    walkInAlert: "Pelanggan akan datang langsung.",
    confirmMsg: "📲 Pelanggan akan menerima konfirmasi via WhatsApp.",
  },
};

const SHOW_PAYMENT_APPOINTMENT_TYPES = new Set<BusinessType>([
  "health",
  "education",
  "events",
]);

function shouldShowAppointmentPayment(type: BusinessType | null): boolean {
  return !!type && SHOW_PAYMENT_APPOINTMENT_TYPES.has(type);
}

function getVocab(type: BusinessType | null): TypeVocab {
  return VOCAB[type ?? "service_information"] ?? VOCAB.service_information;
}

// ── Status maps (PAYMENT REMOVED) ─────────────────────────────────────────────
const STATUS: Record<AppointmentStatus, { label: string; color: string; bg: string; border: string }> = {
  pending:   { label: "⏳ Menunggu",     color: "#92400E", bg: "#FFFBEB", border: "#FDE68A" },
  confirmed: { label: "✅ Dikonfirmasi", color: "#065F46", bg: "#ECFDF5", border: "#6EE7B7" },
  done:      { label: "🏁 Selesai",      color: "#1E40AF", bg: "#EFF6FF", border: "#BFDBFE" },
  cancelled: { label: "❌ Dibatalkan",   color: "#991B1B", bg: "#FEF2F2", border: "#FECACA" },
};

// ── Helpers ───────────────────────────────────────────────────────────────────
function getBusinessId(): string | null {
  try {
    const token = Cookies.get("access_token");
    if (!token) return null;
    return JSON.parse(atob(token.split(".")[1])).sub || null;
  } catch { return null; }
}
function logoKey(id: string | null) { return id ? `intara_logo_${id}` : "intara_logo_unknown"; }
function formatPhone(raw?: string | null) {
  if (!raw) return "—";
  return raw.split("@")[0].split(":")[0];
}
function waLink(raw?: string | null) { return formatPhone(raw).replace(/[^0-9]/g, ""); }
function timeAgo(d: string) {
  const diff = Date.now() - new Date(d).getTime();
  const m = Math.floor(diff / 60000), h = Math.floor(diff / 3600000), day = Math.floor(diff / 86400000);
  if (m < 1) return "Baru saja";
  if (m < 60) return `${m} menit lalu`;
  if (h < 24) return `${h} jam lalu`;
  if (day === 1) return "Kemarin";
  return new Date(d).toLocaleDateString("id-ID", { day: "2-digit", month: "short" });
}
function formatScheduled(d?: string | null) {
  if (!d) return "—";
  const dt = new Date(d);
  if (dt.getHours() === 0 && dt.getMinutes() === 0)
    return dt.toLocaleDateString("id-ID", { weekday: "short", day: "2-digit", month: "long" }) + " (jam belum dikonfirmasi)";
  return dt.toLocaleDateString("id-ID", { weekday: "short", day: "2-digit", month: "long", hour: "2-digit", minute: "2-digit" });
}

// ── Logo uploader ─────────────────────────────────────────────────────────────
function LogoUploader({ current, onLogo }: { current?: string; onLogo: (url: string) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return;
    if (file.size > 2 * 1024 * 1024) { toast.error("Maks 2 MB"); return; }
    setUploading(true);
    const reader = new FileReader();
    reader.onload = ev => { onLogo(ev.target?.result as string); setUploading(false); toast.success("Logo tersimpan!"); };
    reader.readAsDataURL(file);
  };
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
      <input ref={ref} type="file" accept="image/*" onChange={handleFile} style={{ display: "none" }} />
      {current && <img src={current} alt="logo" style={{ height: 32, width: 32, borderRadius: 6, objectFit: "cover", border: `1px solid ${C.border}` }} />}
      <button onClick={() => ref.current?.click()} disabled={uploading}
        style={{ background: C.bg, border: `1px solid ${C.border}`, borderRadius: 8, padding: "6px 12px", fontSize: 12, fontWeight: 600, cursor: "pointer", color: C.muted }}>
        {uploading ? "..." : current ? "✏️ Ganti Logo" : "📷 Logo"}
      </button>
    </div>
  );
}

// ── Invoice (payment info REMOVED) ────────────────────────────────────────────
function buildInvoiceHtml(appt: Appointment, business: Business, v: TypeVocab, logoDataUrl?: string) {
  const date = new Date(appt.created_at).toLocaleDateString("id-ID", { day: "2-digit", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" });
  const scheduled = appt.scheduled_at ? formatScheduled(appt.scheduled_at) : "Akan dikonfirmasi";
  const statusLabel: Record<string, string> = { pending: "Menunggu", confirmed: "Dikonfirmasi", done: "Selesai", cancelled: "Dibatalkan" };
  const srcLabel = appt.appointment_type === "walk_in" ? v.walkInBadge : v.waBadge;
  const logoSection = logoDataUrl
    ? `<img src="${logoDataUrl}" alt="${business.name}" style="height:64px;width:auto;object-fit:contain;display:block;margin:0 auto 10px;" />`
    : `<div style="width:64px;height:64px;background:#1B2A6B;border-radius:12px;display:flex;align-items:center;justify-content:center;margin:0 auto 10px;font-size:28px;font-weight:900;color:#2A9D8F;line-height:64px;text-align:center;">${business.name.charAt(0).toUpperCase()}</div>`;
  return `<!DOCTYPE html><html lang="id"><head><meta charset="UTF-8"/><title>Konfirmasi — ${appt.service_name}</title>
  <link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700&family=Outfit:wght@400;600;700;800;900&display=swap" rel="stylesheet">
  <style>*{margin:0;padding:0;box-sizing:border-box;}body{font-family:'Outfit',sans-serif;background:#F3F4F6;display:flex;justify-content:center;padding:24px 16px;}@media print{body{background:white;padding:0;}.no-print{display:none!important;}}.card{background:white;max-width:420px;width:100%;border-radius:20px;overflow:hidden;box-shadow:0 8px 40px rgba(0,0,0,.12);}.header{background:linear-gradient(135deg,#1B2A6B,#2A9D8F);padding:28px 24px 24px;text-align:center;}.biz{font-family:'Playfair Display',serif;font-size:26px;color:white;margin-bottom:4px;}.body{padding:24px;}.row{display:flex;justify-content:space-between;padding:10px 0;border-bottom:1px solid #F3F4F6;font-size:13px;}.label{color:#6B7280;}.val{font-weight:700;color:#111827;text-align:right;max-width:60%;}.footer{text-align:center;font-size:12px;color:#D1D5DB;padding-bottom:4px;padding-top:20px;}.print-btn{display:block;width:calc(100% - 48px);margin:0 24px 24px;background:#1B2A6B;color:white;border:none;padding:14px;border-radius:12px;font-size:15px;font-weight:700;cursor:pointer;}</style></head><body>
  <div class="card">
    <div class="header">${logoSection}<div class="biz">${business.name}</div><div style="font-size:13px;color:rgba(255,255,255,.7);margin-top:4px;">${v.pageTitle}</div></div>
    <div class="body">
      <div class="row"><span class="label">Sumber</span><span class="val">${srcLabel}</span></div>
      <div class="row"><span class="label">Layanan</span><span class="val">${appt.service_name}</span></div>
      <div class="row"><span class="label">Tanggal</span><span class="val">${scheduled}</span></div>
      ${appt.customer_name ? `<div class="row"><span class="label">Nama</span><span class="val">${appt.customer_name}</span></div>` : ""}
      ${appt.customer_phone ? `<div class="row"><span class="label">Telepon</span><span class="val">${formatPhone(appt.customer_phone)}</span></div>` : ""}
      <div class="row"><span class="label">Status</span><span class="val">${statusLabel[appt.status] || appt.status}</span></div>
      ${appt.notes ? `<div class="row"><span class="label">Catatan</span><span class="val">${appt.notes.trim()}</span></div>` : ""}
      <div class="row" style="border:none;"><span class="label">Dibuat</span><span class="val">${date}</span></div>
      <div class="footer">Didukung oleh <strong style="color:#2A9D8F;">Intara Sales AI</strong></div>
    </div>
    <button class="print-btn no-print" onclick="window.print()">🖨️ Cetak</button>
  </div></body></html>`;
}
function openInvoice(appt: Appointment, business: Business, v: TypeVocab, logoDataUrl?: string) {
  const win = window.open("", "_blank", "width=520,height=800,scrollbars=yes");
  if (win) { win.document.write(buildInvoiceHtml(appt, business, v, logoDataUrl)); win.document.close(); }
}

// ── Walk-in modal (PAYMENT FIELDS REMOVED) ────────────────────────────────────
function WalkInModal({ v, onClose, onCreated }: { v: TypeVocab; onClose: () => void; onCreated: (a: Appointment) => void }) {
  const [form, setForm] = useState({ service_name: "", customer_name: "", customer_phone: "", scheduled_at: "", notes: "", staff_notes: "" });
  const [saving, setSaving] = useState(false);
  const set = (k: string, val: string) => setForm(p => ({ ...p, [k]: val }));

  const inp: React.CSSProperties = { width: "100%", padding: "10px 14px", borderRadius: 10, border: `1.5px solid ${C.border}`, fontSize: 14, outline: "none", boxSizing: "border-box", fontFamily: "inherit" };
  const lbl: React.CSSProperties = { display: "block", fontSize: 12, fontWeight: 700, color: C.muted, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 6 };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.service_name.trim() || !form.customer_name.trim() || !form.customer_phone.trim()) {
      toast.error("Layanan, nama, dan nomor telepon wajib diisi."); return;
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
      };
      if (form.scheduled_at) payload.scheduled_at = new Date(form.scheduled_at).toISOString();
      
      const res = await appointmentsApi.create(payload);
      toast.success(`✅ ${v.itemLabel.charAt(0).toUpperCase() + v.itemLabel.slice(1)} berhasil dibuat!`);
      onCreated(res.data); onClose();
    } catch (err: any) { toast.error(err?.response?.data?.detail || "Gagal menyimpan."); }
    finally { setSaving(false); }
  };

  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.55)", zIndex: 2000, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
      <div onClick={e => e.stopPropagation()} style={{ background: C.white, borderRadius: 24, width: "100%", maxWidth: 540, maxHeight: "92vh", overflowY: "auto", boxShadow: "0 20px 60px rgba(0,0,0,0.25)" }}>
        <div style={{ padding: "22px 28px 18px", borderBottom: `1px solid ${C.border}`, background: "#EEF2FF", borderRadius: "24px 24px 0 0", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <p style={{ fontSize: 11, color: "#6366F1", fontWeight: 700, textTransform: "uppercase", letterSpacing: 1, margin: 0 }}>{v.modalSubtitle}</p>
            <h2 style={{ fontSize: 20, fontWeight: 900, color: NAVY, margin: "4px 0 0" }}>{v.newButtonIcon} {v.modalTitle}</h2>
          </div>
          <button onClick={onClose} style={{ background: C.border, border: "none", borderRadius: "50%", width: 34, height: 34, cursor: "pointer", fontSize: 16, color: C.muted }}>✕</button>
        </div>
        <form onSubmit={handleSubmit} style={{ padding: 28, display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ background: "#EEF2FF", border: "1px solid #C7D2FE", borderRadius: 12, padding: "12px 16px" }}>
            <p style={{ fontSize: 13, color: NAVY, margin: 0, lineHeight: 1.6 }}>{v.modalBanner}</p>
          </div>
          <div>
            <label style={lbl}>Layanan / Tujuan *</label>
            <input value={form.service_name} onChange={e => set("service_name", e.target.value)} placeholder={v.servicePlaceholder} style={inp} required />
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
            <div><label style={lbl}>Nama Lengkap *</label><input value={form.customer_name} onChange={e => set("customer_name", e.target.value)} placeholder="Budi Santoso" style={inp} required /></div>
            <div><label style={lbl}>Nomor WhatsApp *</label><input value={form.customer_phone} onChange={e => set("customer_phone", e.target.value)} placeholder="08123456789" style={inp} required /></div>
          </div>
          <div>
            <label style={lbl}>Tanggal & Jam</label>
            <input type="datetime-local" value={form.scheduled_at} onChange={e => set("scheduled_at", e.target.value)} style={inp} />
            <p style={{ fontSize: 11, color: C.muted, marginTop: 4 }}>Kosongkan jika belum ditentukan — bisa diubah nanti.</p>
          </div>
          <div><label style={lbl}>Catatan untuk Pelanggan</label><textarea value={form.notes} onChange={e => set("notes", e.target.value)} placeholder="Dikirim ke pelanggan via WhatsApp…" style={{ ...inp, minHeight: 68, resize: "vertical" }} /></div>
          <div><label style={lbl}>Catatan Internal (tidak dikirim)</label><textarea value={form.staff_notes} onChange={e => set("staff_notes", e.target.value)} placeholder="Hanya terlihat staf…" style={{ ...inp, minHeight: 56, resize: "vertical", background: "#FFFBEB", borderColor: "#FDE68A" }} /></div>
          <div style={{ display: "flex", gap: 12 }}>
            <button type="button" onClick={onClose} style={{ flex: 1, padding: 14, borderRadius: 12, background: C.white, border: `2px solid ${C.border}`, fontWeight: 700, cursor: "pointer", fontSize: 14, color: C.muted }}>Batal</button>
            <button type="submit" disabled={saving} style={{ flex: 2, padding: 14, borderRadius: 12, background: saving ? "#9CA3AF" : NAVY, color: C.white, border: "none", fontWeight: 900, cursor: saving ? "not-allowed" : "pointer", fontSize: 15 }}>
              {saving ? "Menyimpan…" : `${v.newButtonIcon} ${v.modalTitle}`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function PaymentProofModal({ url, onClose }: { url: string; onClose: () => void }) {
  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,0.8)", zIndex: 3500, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
      <div onClick={e => e.stopPropagation()} style={{ background: C.white, borderRadius: 20, overflow: "hidden", maxWidth: 480, width: "100%" }}>
        <div style={{ padding: "16px 20px", borderBottom: `1px solid ${C.border}`, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ fontWeight: 800, fontSize: 14 }}>📸 Bukti Pembayaran</span>
          <button onClick={onClose} style={{ background: C.bg, border: "none", borderRadius: "50%", width: 30, height: 30, cursor: "pointer" }}>✕</button>
        </div>
        <div style={{ padding: 20 }}>
          <img src={url} alt="bukti" style={{ width: "100%", borderRadius: 10, maxHeight: 460, objectFit: "contain" }} />
        </div>
      </div>
    </div>
  );
}

// ── Detail panel (PAYMENT SECTION REMOVED) ────────────────────────────────────
function DetailPanel({ appt, business, v, logoDataUrl, onClose, onConfirm, onConfirmPayment, onDone, onCancel, acting }: {
  appt: Appointment; business: Business | null; v: TypeVocab; logoDataUrl?: string;
  onClose: () => void;
  onConfirm: (id: string) => Promise<void>;
  onConfirmPayment: (id: string) => Promise<void>;
  onDone: (id: string) => Promise<void>;
  onCancel: (id: string) => Promise<void>;
  acting: string | null;
}) {
  const [showProof, setShowProof] = useState(false);
  const st  = STATUS[appt.status];
  const isActing   = acting === appt.id;
  const payStatus = appt.payment_status;
  const paymentCleared = payStatus === "paid" || payStatus === "cod" || payStatus === "free";
  const needsPaymentConfirm = payStatus === "screenshot_received";
  const showPayment = shouldShowAppointmentPayment(business?.business_type ?? null);
  const PAY_LABEL: Record<string, { label: string; color: string; bg: string; border: string }> = {
    pending:             { label: "⏳ Belum Bayar",    color: "#92400E", bg: "#FFFBEB", border: "#FDE68A" },
    screenshot_received: { label: "📸 Bukti Diterima", color: "#1E40AF", bg: "#EFF6FF", border: "#BFDBFE" },
    paid:                { label: "✅ Lunas",           color: "#065F46", bg: "#ECFDF5", border: "#6EE7B7" },
    cod:                 { label: "💵 COD",             color: "#065F46", bg: "#ECFDF5", border: "#6EE7B7" },
    free:                { label: "🆓 Gratis",          color: "#374151", bg: "#F3F4F6", border: "#E5E7EB" },
  };
  const pay = PAY_LABEL[payStatus] || PAY_LABEL.pending;
  const isWalkIn   = appt.appointment_type === "walk_in";
  const canConfirm = appt.status === "pending" && (!showPayment || paymentCleared);
  const canDone    = appt.status === "confirmed";
  const canCancel  = appt.status === "pending" || appt.status === "confirmed";

  return (
    <div style={{ width: 400, flexShrink: 0, background: C.white, border: `1px solid ${C.border}`, borderRadius: 20, boxShadow: "0 8px 32px rgba(0,0,0,0.08)", position: "sticky", top: 20, maxHeight: "calc(100vh - 40px)", overflowY: "auto" }}>
    {showProof && appt.payment_screenshot_url && (
        <PaymentProofModal url={appt.payment_screenshot_url} onClose={() => setShowProof(false)} />
      )}
      <div style={{ padding: "18px 22px", borderBottom: `1px solid ${C.border}`, background: isWalkIn ? "#EEF2FF" : "#FFFCF5", display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div>
          <p style={{ fontSize: 11, color: isWalkIn ? "#6366F1" : C.muted, fontWeight: 700, textTransform: "uppercase", letterSpacing: 1, margin: 0 }}>
            {isWalkIn ? v.walkInBadge : v.waBadge}
          </p>
          <h3 style={{ fontSize: 17, fontWeight: 900, color: NAVY, marginTop: 2 }}>{appt.service_name}</h3>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          {business && (
            <button onClick={() => openInvoice(appt, business, v, logoDataUrl)}
              style={{ background: TEAL, color: C.white, border: "none", borderRadius: 8, padding: "7px 12px", cursor: "pointer", fontSize: 13, fontWeight: 700 }}>
              🖨️ Struk
            </button>
          )}
          <button onClick={onClose} style={{ background: C.border, border: "none", borderRadius: "50%", width: 30, height: 30, cursor: "pointer", fontSize: 14, display: "flex", alignItems: "center", justifyContent: "center", color: C.muted }}>✕</button>
        </div>
      </div>

      <div style={{ padding: 22, display: "flex", flexDirection: "column", gap: 16 }}>
        {/* Status badge */}
        <div>
          <span style={{ padding: "6px 14px", borderRadius: 100, fontSize: 12, fontWeight: 700, color: st.color, background: st.bg, border: `1px solid ${st.border}`, display: "inline-block" }}>{st.label}</span>
        </div>

        {/* Walk-in callout */}
        {isWalkIn && (
          <div style={{ background: "#EEF2FF", border: "1px solid #C7D2FE", borderRadius: 12, padding: "12px 16px" }}>
            <p style={{ fontSize: 13, color: NAVY, margin: 0, fontWeight: 700 }}>{v.walkInAlert}</p>
          </div>
        )}

        {/* Customer */}
        <div style={{ background: C.bg, borderRadius: 14, padding: 16 }}>
          <p style={{ fontSize: 11, fontWeight: 700, color: C.muted, textTransform: "uppercase", letterSpacing: 1, marginBottom: 10 }}>Pelanggan</p>
          {appt.customer_name && <div style={{ display: "flex", gap: 8, marginBottom: 6 }}><span>👤</span><span style={{ fontSize: 14, fontWeight: 700, color: NAVY }}>{appt.customer_name}</span></div>}
          {appt.customer_phone && (
            <div style={{ display: "flex", gap: 8 }}><span>📞</span>
              <a href={`https://wa.me/${waLink(appt.customer_phone)}`} target="_blank" rel="noopener noreferrer"
                style={{ fontSize: 14, color: TEAL, fontWeight: 700, textDecoration: "none" }}>{formatPhone(appt.customer_phone)}</a>
            </div>
          )}
          {!appt.customer_name && !appt.customer_phone && <p style={{ fontSize: 13, color: C.muted, fontStyle: "italic" }}>Data tidak tersedia</p>}
        </div>

        {/* Payment proof — only for business types that track payment on appointments */}
        {showPayment && appt.payment_amount != null && (
          <div style={{ background: pay.bg, border: `1px solid ${pay.border}`, borderRadius: 14, padding: 16 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
              <p style={{ fontSize: 11, fontWeight: 700, color: pay.color, textTransform: "uppercase", letterSpacing: 1, margin: 0 }}>Pembayaran</p>
              <span style={{ fontSize: 12, fontWeight: 700, color: pay.color }}>{pay.label}</span>
            </div>
            {Number(appt.payment_amount) > 0 && (
              <p style={{ fontSize: 18, fontWeight: 900, color: NAVY, margin: "0 0 10px" }}>
                Rp {Number(appt.payment_amount).toLocaleString("id-ID")}
              </p>
            )}
            {appt.payment_method && (
              <p style={{ fontSize: 13, color: C.muted, margin: "0 0 10px" }}>Metode: {appt.payment_method}</p>
            )}
            {appt.payment_screenshot_url && (
              <button onClick={() => setShowProof(true)}
                style={{ width: "100%", padding: 10, borderRadius: 10, background: C.white, border: `1px solid ${pay.border}`, color: pay.color, fontWeight: 700, fontSize: 13, cursor: "pointer", marginBottom: needsPaymentConfirm ? 10 : 0 }}>
                🔍 Lihat Bukti Transfer
              </button>
            )}
            {needsPaymentConfirm && (
              <button onClick={() => onConfirmPayment(appt.id)} disabled={isActing}
                style={{ width: "100%", padding: 12, borderRadius: 10, background: isActing ? "#9CA3AF" : "#1E40AF", color: "white", border: "none", fontWeight: 800, fontSize: 14, cursor: isActing ? "not-allowed" : "pointer" }}>
                {isActing ? "Memproses…" : "✅ Konfirmasi Pembayaran"}
              </button>
            )}
          </div>
        )}

        {/* Details */}
        <div style={{ background: C.bg, borderRadius: 14, padding: 16 }}>
          <p style={{ fontSize: 11, fontWeight: 700, color: C.muted, textTransform: "uppercase", letterSpacing: 1, marginBottom: 10 }}>Detail</p>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <div style={{ display: "flex", gap: 8 }}><span>📅</span><span style={{ fontSize: 14, color: C.text }}>{formatScheduled(appt.scheduled_at)}</span></div>
            {appt.duration_minutes && <div style={{ display: "flex", gap: 8 }}><span>⏱️</span><span style={{ fontSize: 14, color: C.text }}>{appt.duration_minutes} menit</span></div>}
            {appt.notes && (
              <div style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
                <span>📝</span><span style={{ fontSize: 13, color: C.muted, lineHeight: 1.5 }}>{appt.notes.trim()}</span>
              </div>
            )}
            {appt.staff_notes && (
              <div style={{ background: "#FFFBEB", border: "1px solid #FDE68A", borderRadius: 10, padding: "10px 14px", marginTop: 4 }}>
                <p style={{ fontSize: 11, fontWeight: 700, color: "#92400E", textTransform: "uppercase", margin: "0 0 4px" }}>🔒 Catatan Internal</p>
                <p style={{ fontSize: 13, color: "#78350F", margin: 0, lineHeight: 1.5 }}>{appt.staff_notes}</p>
              </div>
            )}
          </div>
        </div>

        {/* Confirm button */}
        {canConfirm && (
          <div style={{ background: "#F0FDF4", border: `1px solid #BBF7D0`, borderRadius: 14, padding: 16 }}>
            <p style={{ fontSize: 13, color: "#065F46", marginBottom: 12, fontWeight: 600, lineHeight: 1.5 }}>
              {isWalkIn ? v.confirmMsg : "📲 Pelanggan akan menerima konfirmasi via WhatsApp."}
            </p>
            <button onClick={() => onConfirm(appt.id)} disabled={isActing}
              style={{ width: "100%", padding: 14, borderRadius: 12, background: isActing ? "#9CA3AF" : NAVY, color: "white", border: "none", fontWeight: 900, fontSize: 15, cursor: isActing ? "not-allowed" : "pointer" }}>
              {isActing ? "Memproses…" : v.confirmLabel}
            </button>
          </div>
        )}

        {/* Done button */}
        {canDone && (
          <button onClick={() => onDone(appt.id)} disabled={isActing}
            style={{ width: "100%", padding: 14, borderRadius: 12, background: isActing ? "#9CA3AF" : "#1E40AF", color: "white", border: "none", fontWeight: 900, fontSize: 14, cursor: isActing ? "not-allowed" : "pointer" }}>
            {isActing ? "Memproses…" : v.doneLabel}
          </button>
        )}

        {/* Cancel button */}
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
  );
}

// ── Payment proof modal (same pattern as orders page) ─────────────────────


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
  const [acting, setActing]             = useState<string | null>(null);
  const [search, setSearch]             = useState("");
  const [showModal, setShowModal]       = useState(false);

  const bizId = getBusinessId();
  const v = getVocab(business?.business_type ?? null);
  const handleLogo = (url: string) => { setLogoDataUrl(url); localStorage.setItem(logoKey(bizId), url); };

  useEffect(() => {
    const saved = localStorage.getItem(logoKey(bizId));
    if (saved) setLogoDataUrl(saved);
    Promise.all([appointmentsApi.list(), authApi.me()])
      .then(([apptRes, bizRes]) => {
        setAppointments(apptRes.data);
        setBusiness(bizRes.data);
        const serverLogo = bizRes.data?.logo_url;
        if (serverLogo && !saved) { setLogoDataUrl(serverLogo); localStorage.setItem(logoKey(bizId), serverLogo); }
      })
      .catch(() => toast.error("Tidak dapat memuat data."))
      .finally(() => setLoading(false));
  }, []); // eslint-disable-line

  const handleConfirm = async (id: string) => {
    setActing(id);
    try {
      const res = await appointmentsApi.confirm(id);
      toast.success(`✅ ${v.itemLabel} dikonfirmasi!`);
      setAppointments(prev => prev.map(a => a.id === id ? res.data : a));
      setSelected(res.data);
    } catch (err: any) { toast.error(err?.response?.data?.detail || "Gagal."); }
    finally { setActing(null); }
  };
const handleConfirmPayment = async (id: string) => {
    setActing(id);
    try {
      const res = await appointmentsApi.confirmPayment(id);
      toast.success("✅ Pembayaran dikonfirmasi!");
      setAppointments(prev => prev.map(a => a.id === id ? res.data : a));
      setSelected(res.data);
    } catch (err: any) { toast.error(err?.response?.data?.detail || "Gagal mengonfirmasi pembayaran."); }
    finally { setActing(null); }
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
    if (!confirm(`Batalkan ${v.itemLabel} ini?`)) return;
    setActing(id);
    try {
      const res = await appointmentsApi.cancel(id);
      toast.success("❌ Dibatalkan.");
      setAppointments(prev => prev.map(a => a.id === id ? res.data : a));
      setSelected(res.data);
    } catch { toast.error("Terjadi kesalahan."); }
    finally { setActing(null); }
  };

  const pendingCount = appointments.filter(a => a.status === "pending").length;
  const walkInCount  = appointments.filter(a => a.appointment_type === "walk_in").length;

  const q = search.trim().toLowerCase();
  let filtered = appointments.filter(a =>
    !q || (a.customer_name || "").toLowerCase().includes(q) ||
    formatPhone(a.customer_phone).includes(q) || a.service_name.toLowerCase().includes(q)
  );
  if (filter !== "all") filtered = filtered.filter(a => a.status === filter);

  const tabCounts = {
    all: appointments.length,
    pending: appointments.filter(a => a.status === "pending").length,
    confirmed: appointments.filter(a => a.status === "confirmed").length,
    done: appointments.filter(a => a.status === "done").length,
  };

  const TABS = [
    { key: "all",       label: "Semua" },
    { key: "pending",   label: "⏳ Menunggu" },
    { key: "confirmed", label: "✅ Dikonfirmasi" },
    { key: "done",      label: "🏁 Selesai" },
  ];

  return (
    <div style={{ maxWidth: 1360, margin: "0 auto", padding: "24px 20px" }}>
      {showModal && business && (
        <WalkInModal v={v} onClose={() => setShowModal(false)} onCreated={a => { setAppointments(prev => [a, ...prev]); setSelected(a); }} />
      )}

      <style>{`
        .appt-row { transition: background 0.15s; cursor: pointer; }
        .appt-row:hover { background: #F8FAFF !important; }
        .appt-row.sel { background: #F8FAFF !important; }
        .ftab { padding: 8px 16px; border-radius: 100px; border: 1px solid #E5E7EB; background: white; cursor: pointer; font-size: 13px; font-weight: 600; color: #6B7280; transition: all 0.2s; }
        .ftab:hover { border-color: ${TEAL}; color: ${TEAL}; }
        .ftab.on { background: ${NAVY}; color: white; border-color: ${NAVY}; }
      `}</style>

      {/* Header */}
      <div style={{ marginBottom: 24 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 12 }}>
          <div>
            <h1 style={{ fontSize: 28, fontWeight: 900, color: NAVY, marginBottom: 4 }}>{v.pageIcon} {v.pageTitle}</h1>
            <p style={{ color: C.muted, fontSize: 14 }}>{v.pageDesc}</p>
          </div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
            <LogoUploader current={logoDataUrl} onLogo={handleLogo} />
            <div style={{ display: "flex", alignItems: "center", gap: 8, background: C.white, border: `1px solid ${C.border}`, borderRadius: 10, padding: "8px 14px" }}>
              <span>🔍</span>
              <input value={search} onChange={e => setSearch(e.target.value)} placeholder={`Cari ${v.itemLabel}...`}
                style={{ border: "none", outline: "none", fontSize: 13, background: "transparent", width: 160 }} />
            </div>
            <button onClick={() => setShowModal(true)}
              style={{ background: NAVY, color: C.white, border: "none", borderRadius: 12, padding: "10px 20px", fontWeight: 800, fontSize: 14, cursor: "pointer" }}>
              {v.newButtonIcon} {v.newButtonLabel}
            </button>
          </div>
        </div>

        {/* Alert banners */}
        <div style={{ display: "flex", gap: 10, marginTop: 12, flexWrap: "wrap" }}>
          {pendingCount > 0 && (
            <div style={{ background: "#FFFBEB", border: "1px solid #FDE68A", borderRadius: 12, padding: "10px 16px" }}>
              <span style={{ fontSize: 13, color: "#92400E", fontWeight: 700 }}>⏳ {pendingCount} {v.itemLabel} perlu dikonfirmasi</span>
            </div>
          )}
          {walkInCount > 0 && (
            <div style={{ background: "#EEF2FF", border: "1px solid #C7D2FE", borderRadius: 12, padding: "10px 16px" }}>
              <span style={{ fontSize: 13, color: NAVY, fontWeight: 700 }}>
                {v.newButtonIcon} {walkInCount} {v.itemLabel} langsung hari ini
              </span>
            </div>
          )}
        </div>

        {/* Filter tabs */}
        <div style={{ display: "flex", gap: 8, marginTop: 16, flexWrap: "wrap" }}>
          {TABS.map(tab => (
            <button key={tab.key} className={`ftab${filter === tab.key ? " on" : ""}`} onClick={() => setFilter(tab.key)}>
              {tab.label}
              {tabCounts[tab.key as keyof typeof tabCounts] > 0 && (
                <span style={{ marginLeft: 6, borderRadius: 100, padding: "1px 7px", fontSize: 11, fontWeight: 800, background: filter === tab.key ? "rgba(255,255,255,0.25)" : "#F3F4F6", color: filter === tab.key ? "white" : "#6B7280" }}>
                  {tabCounts[tab.key as keyof typeof tabCounts]}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div style={{ textAlign: "center", padding: "100px 0", color: C.muted }}><div style={{ fontSize: 32, marginBottom: 12 }}>⏳</div>Memuat...</div>
      ) : appointments.length === 0 ? (
        <div style={{ background: C.white, borderRadius: 20, border: `1px solid ${C.border}`, padding: "80px 40px", textAlign: "center" }}>
          <div style={{ fontSize: 64, marginBottom: 16 }}>{v.pageIcon}</div>
          <h2 style={{ fontSize: 20, fontWeight: 800, color: NAVY, marginBottom: 8 }}>{v.emptyTitle}</h2>
          <p style={{ color: C.muted, maxWidth: 400, margin: "0 auto 24px", lineHeight: 1.6 }}>{v.emptyDesc}</p>
          <button onClick={() => setShowModal(true)}
            style={{ background: NAVY, color: C.white, border: "none", borderRadius: 12, padding: "14px 28px", fontWeight: 800, fontSize: 15, cursor: "pointer" }}>
            {v.newButtonIcon} {v.newButtonLabel}
          </button>
        </div>
      ) : (
        <div style={{ display: "flex", gap: 24, alignItems: "flex-start" }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ background: C.white, borderRadius: 20, border: `1px solid ${C.border}`, overflow: "hidden" }}>
              {filtered.length === 0 ? (
                <div style={{ padding: "60px 40px", textAlign: "center", color: C.muted }}>Tidak ada {v.itemLabel} dalam kategori ini.</div>
              ) : (
                <table style={{ width: "100%", borderCollapse: "collapse" }}>
                  <thead>
                    <tr style={{ background: C.bg, borderBottom: `1px solid ${C.border}` }}>
                      {["Sumber", "Layanan", "Pelanggan", "Jadwal", "Status", "Komplain", "Waktu"].map(h => (
                        <th key={h} style={{ padding: "13px 14px", textAlign: "left", fontSize: 11, color: C.muted, fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.5 }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map(a => {
                      const st = STATUS[a.status];
                      const isSel = selected?.id === a.id;
                      const isWI  = a.appointment_type === "walk_in";
                      return (
                        <tr key={a.id} className={`appt-row${isSel ? " sel" : ""}`} onClick={() => setSelected(isSel ? null : a)}
                          style={{ borderBottom: `1px solid ${C.border}` }}>
                          <td style={{ padding: "14px 14px" }}>
                            <span style={{ padding: "4px 10px", borderRadius: 100, fontSize: 11, fontWeight: 700, color: isWI ? "#1E40AF" : "#065F46", background: isWI ? "#DBEAFE" : "#DCFCE7", whiteSpace: "nowrap" }}>
                              {isWI ? v.walkInBadge : v.waBadge}
                            </span>
                          </td>
                          <td style={{ padding: "14px 14px" }}><p style={{ fontWeight: 800, color: NAVY, fontSize: 14, margin: 0 }}>{a.service_name}</p></td>
                          <td style={{ padding: "14px 14px" }}>
                            {a.customer_name ? (
                              <div>
                                <p style={{ fontWeight: 700, color: C.text, fontSize: 14, margin: 0 }}>{a.customer_name}</p>
                                {a.customer_phone && <p style={{ color: TEAL, fontSize: 12, marginTop: 2, fontWeight: 600, margin: 0 }}>{formatPhone(a.customer_phone)}</p>}
                              </div>
                            ) : <span style={{ color: C.muted, fontStyle: "italic", fontSize: 13 }}>—</span>}
                          </td>
                          <td style={{ padding: "14px 14px" }}><span style={{ fontSize: 13, color: C.text }}>{formatScheduled(a.scheduled_at)}</span></td>
                          <td style={{ padding: "14px 14px" }}>
                            <span style={{ display: "inline-block", padding: "4px 12px", borderRadius: 100, fontSize: 11, fontWeight: 700, color: st.color, background: st.bg, border: `1px solid ${st.border}` }}>{st.label}</span>
                          </td>
                          <td style={{ padding: "14px 14px" }}><span style={{ display: "inline-block", padding: "2px 8px", borderRadius: 4, fontSize: 11, fontWeight: 700, color: a.complaint_status === "open" ? "#DC2626" : "#4B5563", background: a.complaint_status === "open" ? "#FEE2E2" : "#F3F4F6" }}>{a.complaint_status || "None"}</span></td><td style={{ padding: "14px 14px", color: C.muted, fontSize: 13 }}>{timeAgo(a.created_at)}</td>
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
              appt={selected} business={business} v={v} logoDataUrl={logoDataUrl}
              onClose={() => setSelected(null)}
              onConfirm={handleConfirm}
              onConfirmPayment={handleConfirmPayment}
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