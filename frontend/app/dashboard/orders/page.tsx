"use client";
import { useEffect, useState, useRef, ReactNode } from "react";
import { ordersApi, authApi } from "@/lib/api";
import { Order, OrderStatus, Business, BusinessType } from "@/types";
import toast from "react-hot-toast";
import Cookies from "js-cookie";
import { FULFILLMENT_STATUS_CONFIG as FULFILLMENT_STATUS, FULFILLMENT_OPTIONS } from "@/lib/status-config";
import { usePolling } from "@/hooks/usePolling";
import {
  ShoppingBag, Bus, Building2, GraduationCap, Home, PartyPopper,
  Printer, Search, CreditCard, Camera, X, CheckCircle,
  User, Phone, MapPin, Palette, Ruler, Tag, Truck, Clock, AlertCircle,
  Image as ImageIcon, Loader2, ExternalLink, Send
} from "lucide-react";
import { appointmentsApi } from "@/lib/api";
import { hasOrderFlow, hasBookingFlow } from "@/lib/business-capabilities";
import { Appointment } from "@/types";

function getBusinessId(): string | null {
  try {
    const token = Cookies.get("access_token");
    if (!token) return null;
    return JSON.parse(atob(token.split(".")[1])).sub || null;
  } catch { return null; }
}
function logoKey(id: string | null) { return id ? `suguai_logo_${id}` : "suguai_logo_unknown"; }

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

interface OrderVocab {
  pageTitle: string; pageIcon: ReactNode; pageDesc: string;
  itemLabel: string; emptyTitle: string; emptyDesc: string;
  addressLabel: string; customerLabel: string;
  confirmLabel: ReactNode; confirmDesc: (lang: string) => string;
  shippedLabel: ReactNode;
}

function getVocab(type: BusinessType | null): OrderVocab {
  switch (type) {
    case "transport": return {
      pageTitle: "Reservasi", pageIcon: <Bus size={32} color={C.teal} />, pageDesc: "Kelola tiket dan reservasi penumpang Anda.",
      itemLabel: "reservasi", emptyTitle: "Siap untuk penumpang pertama Anda?",
      emptyDesc: "Begitu pelanggan memesan tempat melalui WhatsApp, semua detailnya akan muncul di sini.",
      addressLabel: "Tujuan", customerLabel: "Penumpang", confirmLabel: <><CheckCircle size={16} /> Konfirmasi Reservasi</>,
      confirmDesc: () => "🇮🇩 Penumpang akan menerima pesan WhatsApp bahwa tempat duduknya telah dikonfirmasi.",
      shippedLabel: "Dalam Perjalanan",
    };
    case "health": return {
      pageTitle: "Konsultasi", pageIcon: <Building2 size={32} color={C.teal} />, pageDesc: "Kelola permintaan konsultasi pasien Anda.",
      itemLabel: "jadwal", emptyTitle: "Siap untuk pasien pertama Anda?",
      emptyDesc: "Begitu pasien membuat janji melalui WhatsApp, jadwalnya akan muncul di sini.",
      addressLabel: "Layanan", customerLabel: "Pasien", confirmLabel: <><CheckCircle size={16} /> Konfirmasi Jadwal</>,
      confirmDesc: () => "🇮🇩 Pasien akan menerima WhatsApp yang mengonfirmasi jadwalnya.",
      shippedLabel: "Sedang Ditangani",
    };
    case "education": return {
      pageTitle: "Pendaftaran", pageIcon: <GraduationCap size={32} color={C.teal} />, pageDesc: "Kelola pendaftaran siswa Anda.",
      itemLabel: "pendaftaran", emptyTitle: "Siap untuk siswa pertama Anda?",
      emptyDesc: "Begitu siswa mendaftar melalui WhatsApp, berkasnya akan muncul di sini.",
      addressLabel: "Program", customerLabel: "Siswa", confirmLabel: <><CheckCircle size={16} /> Konfirmasi Pendaftaran</>,
      confirmDesc: () => "🇮🇩 Siswa akan menerima WhatsApp yang mengonfirmasi pendaftarannya.",
      shippedLabel: "Sedang Berjalan",
    };
    case "real_estate": return {
      pageTitle: "Kunjungan Properti", pageIcon: <Home size={32} color={C.teal} />, pageDesc: "Kelola permintaan kunjungan properti.",
      itemLabel: "permintaan", emptyTitle: "Siap untuk klien pertama Anda?",
      emptyDesc: "Begitu klien meminta kunjungan melalui WhatsApp, permintaannya akan muncul di sini.",
      addressLabel: "Properti", customerLabel: "Klien", confirmLabel: <><CheckCircle size={16} /> Konfirmasi Kunjungan</>,
      confirmDesc: () => "🇮🇩 Klien akan menerima WhatsApp yang mengonfirmasi kunjungannya.",
      shippedLabel: "Kunjungan Terjadwal",
    };
    case "events": return {
      pageTitle: "Reservasi Acara", pageIcon: <PartyPopper size={32} color={C.teal} />, pageDesc: "Kelola permintaan penawaran dan reservasi.",
      itemLabel: "penawaran", emptyTitle: "Siap untuk acara pertama Anda?",
      emptyDesc: "Begitu klien meminta penawaran melalui WhatsApp, permintaannya akan muncul di sini.",
      addressLabel: "Lokasi", customerLabel: "Klien", confirmLabel: <><CheckCircle size={16} /> Konfirmasi Penawaran</>,
      confirmDesc: () => "🇮🇩 Klien akan menerima WhatsApp yang mengonfirmasi reservasinya.",
      shippedLabel: "Persiapan",
    };
    default: return {
      pageTitle: "Pesanan", pageIcon: <ShoppingBag size={32} color={C.teal} />, pageDesc: "Kelola penjualan dan konfirmasi pengiriman.",
      itemLabel: "pesanan", emptyTitle: "Siap untuk penjualan pertama Anda?",
      emptyDesc: "Begitu pelanggan memesan melalui WhatsApp, semua detailnya akan langsung muncul di sini.",
      addressLabel: "Alamat Pengiriman", customerLabel: "Pelanggan", confirmLabel: <><CheckCircle size={16} /> Konfirmasi Pesanan</>,
      confirmDesc: () => "🇮🇩 Pelanggan akan menerima WhatsApp: kurirnya segera tiba.",
      shippedLabel: "Dalam Pengiriman",
    };
  }
}

function isPaid(order: Order): boolean {
  return order.status === "paid" || !!order.payment_verified_at || ["processing","shipped","delivered"].includes(order.status);
}

function formatPhone(raw: string | null | undefined): string {
  if (!raw) return "—";
  let num = raw.split("@")[0].replace(/[^\d+]/g, "");
  if (num && !num.startsWith("+")) num = "+" + num;
  return num;
}
function timeAgo(date: string): string {
  const diff = Date.now() - new Date(date).getTime();
  const m = Math.floor(diff/60000), h = Math.floor(diff/3600000), d = Math.floor(diff/86400000);
  if (m < 1) return "Baru saja";
  if (m < 60) return `${m} menit lalu`;
  if (h < 24) return `${h} jam lalu`;
  if (d === 1) return "Kemarin";
  if (d < 7) return `${d} hari lalu`;
  return new Date(date).toLocaleDateString("id-ID", { day: "2-digit", month: "short" });
}
const STATUS_PRINT: Record<string,string> = {
  pending_payment:"Menunggu", paid:"Dibayar", processing:"Diproses",
  shipped:"Dikirim", delivered:"Terkirim", cancelled:"Dibatalkan",
};

function buildReceiptHtml(order: Order, business: Business, vocab: OrderVocab, logoDataUrl?: string): string {
  const total = Number(order.total_amount).toLocaleString("id-ID");
  const date  = new Date(order.created_at).toLocaleDateString("id-ID", { day:"2-digit", month:"long", year:"numeric", hour:"2-digit", minute:"2-digit" });
  const logoSection = logoDataUrl
    ? `<img src="${logoDataUrl}" alt="${business.name}" style="height:72px;width:auto;object-fit:contain;display:block;margin:0 auto 10px;" />`
    : `<div style="width:72px;height:72px;background:#0F172A;border-radius:14px;display:flex;align-items:center;justify-content:center;margin:0 auto 10px;font-size:32px;font-weight:900;color:#FFFFFF;line-height:72px;text-align:center;">${business.name.charAt(0).toUpperCase()}</div>`;
  const itemRows = order.items.map(item => `
    <tr>
      <td style="padding:9px 6px;border-bottom:1px solid #F3F4F6;">
        <div style="font-weight:700;color:#111827;font-size:13px;">${item.product_name}</div>
        ${(item.color||item.size)?`<div style="font-size:11px;color:#9CA3AF;">${[item.color&&`🎨 ${item.color}`,item.size&&`📏 ${item.size}`].filter(Boolean).join("  ")}</div>`:""}
      </td>
      <td style="padding:9px 6px;border-bottom:1px solid #F3F4F6;text-align:center;color:#6B7280;font-size:13px;">×${item.quantity}</td>
      <td style="padding:9px 6px;border-bottom:1px solid #F3F4F6;text-align:right;font-weight:800;color:#0F172A;font-size:13px;">${Number(item.subtotal).toLocaleString("id-ID")}</td>
    </tr>`).join("");
  return `<!DOCTYPE html><html lang="id"><head><meta charset="UTF-8"/>
  <title>Struk ${order.order_number} — ${business.name}</title>
  <link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap" rel="stylesheet">
  <style>*{margin:0;padding:0;box-sizing:border-box;}body{font-family:'Plus Jakarta Sans',sans-serif;background:#F3F4F6;display:flex;justify-content:center;padding:24px 16px;}@media print{body{background:white;padding:0;}.no-print{display:none!important;}}.receipt{background:white;max-width:420px;width:100%;border-radius:20px;overflow:hidden;box-shadow:0 8px 40px rgba(0,0,0,0.12);}.header{background:linear-gradient(135deg,#0F172A,#1E293B);padding:28px 24px 24px;text-align:center;}.biz-name{font-family:'Playfair Display',serif;font-size:28px;color:white;margin-bottom:4px;}.body{padding:24px;}table{width:100%;border-collapse:collapse;margin-bottom:18px;}.total-bar{display:flex;justify-content:space-between;align-items:center;background:#F8FAFC;border:1px solid #E2E8F0;border-radius:12px;padding:14px 16px;margin-bottom:20px;}.total-val{font-family:'Plus Jakarta Sans',sans-serif;font-weight:800;font-size:24px;color:#0F172A;}hr{border:none;border-top:1px dashed #E5E7EB;margin:20px 0;}.footer{text-align:center;padding-bottom:4px;font-size:12px;color:#D1D5DB;}.print-btn{display:block;width:calc(100% - 48px);margin:0 24px 24px;background:#0F172A;color:white;border:none;padding:14px;border-radius:12px;font-size:15px;font-weight:700;cursor:pointer;}</style></head><body>
  <div class="receipt">
    <div class="header">${logoSection}<div class="biz-name">${business.name}</div></div>
    <div class="body">
      <div style="display:flex;justify-content:space-between;background:#F9FAFB;border-radius:10px;padding:12px 14px;margin-bottom:20px;">
        <div><div style="font-size:15px;font-weight:800;color:#0F172A;">#${order.order_number}</div><div style="font-size:11px;color:#9CA3AF;">${date}</div></div>
        <span style="padding:4px 12px;border-radius:100px;font-size:11px;font-weight:700;background:#ECFDF5;color:#065F46;">${STATUS_PRINT[order.status]||order.status}</span>
      </div>
      ${order.customer_name||order.customer_phone?`<div style="margin-bottom:18px;background:#F9FAFB;border-radius:10px;padding:12px 14px;">${order.customer_name?`<div style="font-weight:700;font-size:13px;margin-bottom:4px;">👤 ${order.customer_name}</div>`:""} ${order.customer_phone?`<div style="font-size:13px;color:#6B7280;">📞 ${formatPhone(order.customer_phone)}</div>`:""} ${order.delivery_address?`<div style="font-size:13px;color:#6B7280;margin-top:4px;">📍 ${order.delivery_address}</div>`:""}</div>`:""}
      <table><tbody>${itemRows}</tbody></table>
      ${Number(order.total_amount)>0?`<div class="total-bar"><span style="font-weight:700;font-size:14px;">Total</span><span class="total-val">${total}</span></div>`:""}
      <hr/><div class="footer">Didukung oleh <strong style="color:#0F172A;">IntaraSalesAI</strong></div>
    </div>
    <button class="print-btn no-print" onclick="window.print()">🖨️ Cetak</button>
  </div></body></html>`;
}
function openReceipt(order: Order, business: Business, vocab: OrderVocab, logoDataUrl?: string) {
  const win = window.open("","_blank","width=540,height=860,scrollbars=yes");
  if (win) { win.document.write(buildReceiptHtml(order,business,vocab,logoDataUrl)); win.document.close(); }
}

function LogoUploader({ current, onLogo }: { current?: string; onLogo: (url: string) => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return;
    if (file.size > 2*1024*1024) { toast.error("Gambar terlalu besar (maks 2 MB)"); return; }
    setUploading(true);
    const reader = new FileReader();
    reader.onload = (ev) => { onLogo(ev.target?.result as string); setUploading(false); toast.success("Logo tersimpan!"); };
    reader.readAsDataURL(file);
  };
  return (
    <div style={{ display:"flex", alignItems:"center", gap:8 }}>
      <input ref={inputRef} type="file" accept="image/*" onChange={handleFile} style={{ display:"none" }} />
      {current && <img src={current} alt="logo" style={{ height:36, width:36, borderRadius:8, objectFit:"cover", border:`1px solid ${C.border}` }} />}
      <button onClick={() => inputRef.current?.click()} disabled={uploading}
        style={{ background:C.white, border:`1px solid ${C.border}`, borderRadius:100, padding:"8px 16px", fontSize:13, fontWeight:700, cursor:"pointer", color:C.text, display:"flex", alignItems:"center", gap:6, transition:"background 0.2s" }}
        onMouseEnter={e => e.currentTarget.style.background = C.bg} onMouseLeave={e => e.currentTarget.style.background = C.white}
      >
        {uploading ? <Loader2 size={16} className="animate-spin" /> : current ? <><ImageIcon size={16} /> Ganti Logo</> : <><ImageIcon size={16} /> Logo Struk</>}
      </button>
    </div>
  );
}

// ── Payment proof modal ───────────────────────────────────────────────────────
function PaymentProofModal({ url, onClose }: { url: string; onClose: () => void }) {
  return (
    <div onClick={onClose} style={{ position:"fixed", inset:0, background:"rgba(15, 23, 42, 0.8)", backdropFilter:"blur(4px)", zIndex:2000, display:"flex", alignItems:"center", justifyContent:"center", padding:20, animation:"fadeIn 0.2s ease" }}>
      <style>{`
        @keyframes fadeIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
      `}</style>
      <div onClick={e => e.stopPropagation()} style={{ background:C.white, borderRadius:24, overflow:"hidden", maxWidth:540, width:"100%", boxShadow:"0 24px 64px rgba(0,0,0,0.3)", animation:"fadeIn 0.3s ease" }}>
        <div style={{ padding:"20px 24px", borderBottom:`1px solid ${C.border}`, display:"flex", justifyContent:"space-between", alignItems:"center", background:C.blueLight }}>
          <span style={{ fontWeight:800, fontSize:15, color:C.blue, display:"flex", alignItems:"center", gap:8 }}>
            <Camera size={18} /> Bukti Pembayaran dari Pelanggan
          </span>
          <button onClick={onClose} style={{ background:C.white, border:`1px solid ${C.blueBorder}`, borderRadius:"50%", width:32, height:32, cursor:"pointer", color:C.blue, display:"flex", alignItems:"center", justifyContent:"center", transition:"background 0.2s" }} onMouseEnter={e=>e.currentTarget.style.background=C.bg} onMouseLeave={e=>e.currentTarget.style.background=C.white}>
            <X size={16} />
          </button>
        </div>
        <div style={{ padding:24 }}>
          <img src={url} alt="Bukti Pembayaran" style={{ width:"100%", borderRadius:12, objectFit:"contain", maxHeight:500, display:"block" }}
            onError={e => { (e.target as HTMLImageElement).style.display="none"; }} />
          <a href={url} target="_blank" rel="noopener noreferrer"
            style={{ display:"flex", alignItems:"center", justifyContent:"center", gap:8, marginTop:20, padding:"14px", background:C.blue, color:C.white, borderRadius:12, fontWeight:800, fontSize:14, textDecoration:"none", boxShadow:"0 4px 12px rgba(59,130,246,0.2)" }}>
            <ExternalLink size={18} /> Buka di Tab Baru
          </a>
        </div>
      </div>
    </div>
  );
}

// ── Detail panel ──────────────────────────────────────────────────────────────
interface DetailPanelProps {
  order: Order; business: Business | null; vocab: OrderVocab;
  logoDataUrl?: string; onClose: () => void;
  onMarkPaid: (id: string) => Promise<void>;
  onConfirm: (id: string) => Promise<void>;
  onStatusChange: (id: string, status: string) => Promise<void>;
  onOrderUpdated: (updated: Order) => void;   // ← ADD
  markingPaid: string | null; confirming: string | null; updating: string | null;
}

function DetailPanel({ order, business, vocab, logoDataUrl, onClose, onMarkPaid, onConfirm, onStatusChange, onOrderUpdated, markingPaid, confirming, updating }: DetailPanelProps) {
  const [showTrackingModal, setShowTrackingModal] = useState(false);
  const [trackingCompany, setTrackingCompany] = useState("");
  const [trackingNumber, setTrackingNumber] = useState("");
  const [savingTracking, setSavingTracking] = useState(false);
  const [showProof, setShowProof] = useState(false);
  const [imgError, setImgError]   = useState(false);
  const paid = isPaid(order);
  const canConfirm = order.status === "pending_payment" || order.status === "paid";
  const showFulfillmentDropdown = ["processing","shipped","delivered","cancelled"].includes(order.status);
  const ff = FULFILLMENT_STATUS[order.status] || FULFILLMENT_STATUS.pending_payment;
  const ffOverride = { ...FULFILLMENT_STATUS, shipped: { ...FULFILLMENT_STATUS.shipped, label: vocab.shippedLabel } };
  const ffLabel = (ffOverride as any)[order.status]?.label || ff.label;
  const hasProof = !!order.payment_screenshot_url;
  const proofNeedsAction = hasProof && !paid;

  return (
    <>
      {showProof && order.payment_screenshot_url && (
  <PaymentProofModal url={order.payment_screenshot_url} onClose={() => setShowProof(false)} />
)}

{showTrackingModal && (
  <div onClick={() => setShowTrackingModal(false)} style={{
    position: "fixed", inset: 0, background: "rgba(15,23,42,0.7)",
    backdropFilter: "blur(4px)", zIndex: 3000,
    display: "flex", alignItems: "center", justifyContent: "center", padding: 20
  }}>
    <div onClick={e => e.stopPropagation()} style={{
      background: C.white, borderRadius: 24, padding: 32,
      width: "100%", maxWidth: 480,
      boxShadow: "0 24px 64px rgba(0,0,0,0.25)"
    }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
        <h3 style={{ margin: 0, fontSize: 20, fontWeight: 800, color: C.text, display: "flex", alignItems: "center", gap: 10 }}>
          <Truck size={22} color={C.teal} /> Info Pengiriman Resi
        </h3>
        <button onClick={() => setShowTrackingModal(false)} style={{ background: C.bg, border: "none", borderRadius: "50%", width: 36, height: 36, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <X size={18} color={C.muted} />
        </button>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        <div>
          <label style={{ display: "block", fontSize: 13, fontWeight: 800, color: C.text, marginBottom: 8 }}>
            Pilih Ekspedisi / Kurir <span style={{ color: C.red }}>*</span>
          </label>
          <select
            value={trackingCompany}
            onChange={e => setTrackingCompany(e.target.value)}
            style={{
              width: "100%", padding: "12px 16px", borderRadius: 12,
              border: `1px solid ${C.border}`, background: C.white,
              fontSize: 14, fontWeight: 700, color: C.text,
              outline: "none", fontFamily: "inherit"
            }}
          >
            <option value="">— Pilih Kurir —</option>
            <option value="JNE">JNE</option>
            <option value="J&T Express">J&T Express</option>
            <option value="SiCepat">SiCepat</option>
            <option value="AnterAja">AnterAja</option>
            <option value="Shopee Express">Shopee Express</option>
            <option value="Ninja Express">Ninja Express</option>
            <option value="Lion Parcel">Lion Parcel</option>
            <option value="ID Express">ID Express</option>
            <option value="SAP Express">SAP Express</option>
            <option value="POS Indonesia">POS Indonesia</option>
            <option value="Tiki">Tiki</option>
            <option value="Grab Express">Grab Express</option>
            <option value="GoSend">GoSend</option>
            <option value="Lainnya">Lainnya</option>
          </select>
        </div>

        <div>
          <label style={{ display: "block", fontSize: 13, fontWeight: 800, color: C.text, marginBottom: 8 }}>
            Nomor Resi <span style={{ color: C.red }}>*</span>
          </label>
          <input
            type="text"
            value={trackingNumber}
            onChange={e => setTrackingNumber(e.target.value)}
            placeholder="Contoh: JNE1234567890"
            style={{
              width: "100%", padding: "12px 16px", borderRadius: 12,
              border: `1px solid ${C.border}`, fontSize: 14,
              fontWeight: 600, color: C.text, outline: "none",
              fontFamily: "inherit", boxSizing: "border-box" as const
            }}
          />
        </div>

        {trackingCompany && trackingNumber && (
          <div style={{ background: C.tealLight, border: `1px solid ${C.tealBorder}`, borderRadius: 12, padding: "12px 16px" }}>
            <p style={{ margin: 0, fontSize: 13, color: C.teal, fontWeight: 700 }}>
              📦 Pelanggan akan menerima WhatsApp berisi info resi <strong>{trackingCompany}</strong> dengan nomor <strong>{trackingNumber}</strong>
            </p>
          </div>
        )}

        <div style={{ display: "flex", gap: 12 }}>
          <button
            disabled={savingTracking || !trackingCompany || !trackingNumber}
            onClick={async () => {
  if (!trackingCompany || !trackingNumber) {
    toast.error("Pilih kurir dan isi nomor resi");
    return;
  }
  setSavingTracking(true);
  try {
    const res = await ordersApi.update(order.id, {
      tracking_company: trackingCompany,
      tracking_number: trackingNumber,
    });
    onOrderUpdated(res.data);
    toast.success("Info resi disimpan & WhatsApp terkirim ke pelanggan!");
    setShowTrackingModal(false);
  } catch (err: any) {
    const msg = err?.response?.data?.detail || "Gagal menyimpan info resi.";
    toast.error(msg);
  } finally {
    setSavingTracking(false);
  }
}}
            style={{
              flex: 1, padding: "14px", borderRadius: 100,
              background: savingTracking || !trackingCompany || !trackingNumber ? C.muted : C.teal,
              color: C.white, border: "none", fontWeight: 800, fontSize: 14,
              cursor: savingTracking || !trackingCompany || !trackingNumber ? "not-allowed" : "pointer",
              display: "flex", alignItems: "center", justifyContent: "center", gap: 8
            }}
          >
            {savingTracking ? <><Loader2 size={16} className="animate-spin" /> Menyimpan…</> : <><Send size={16} /> Simpan & Kirim WA</>}
          </button>
          <button onClick={() => setShowTrackingModal(false)} style={{
            flex: 1, padding: "14px", borderRadius: 100,
            background: C.bg, color: C.text, border: `1px solid ${C.border}`,
            fontWeight: 800, fontSize: 14, cursor: "pointer"
          }}>
            Batal
          </button>
        </div>
      </div>
    </div>
  </div>
)}
      <div style={{ width:440, flexShrink:0, background:C.white, border:`1px solid ${C.border}`, borderRadius:24, boxShadow:"0 12px 48px rgba(0,0,0,0.06)", position:"sticky", top:24, display:"flex", flexDirection:"column", overflow:"hidden", maxHeight:"calc(100vh - 48px)" }}>
        {/* Header */}
        <div style={{ padding:"24px", borderBottom:`1px solid ${C.border}`, display:"flex", justifyContent:"space-between", alignItems:"center", background:C.tealLight, flexShrink:0 }}>
          <div>
            <p style={{ fontSize:12, color:C.teal, fontWeight:800, textTransform:"uppercase", letterSpacing:1 }}>{vocab.itemLabel}</p>
            <h3 style={{ fontSize:20, fontWeight:900, color:C.text, marginTop:4, fontFamily:"'Plus Jakarta Sans', sans-serif" }}>#{order.order_number}</h3>
          </div>
          <div style={{ display:"flex", gap:12 }}>
            {business && <button onClick={() => openReceipt(order,business,vocab,logoDataUrl)} style={{ background:C.teal, color:C.white, border:"none", borderRadius:100, padding:"8px 16px", cursor:"pointer", fontSize:13, fontWeight:800, display:"flex", alignItems:"center", gap:6, boxShadow:"0 2px 8px rgba(13,148,136,0.2)" }}><Printer size={16} /> Struk</button>}
            <button onClick={onClose} style={{ background:C.white, border:`1px solid ${C.tealBorder}`, borderRadius:"50%", width:36, height:36, cursor:"pointer", color:C.teal, display:"flex", alignItems:"center", justifyContent:"center" }}><X size={18} /></button>
          </div>
        </div>

        {order.promotion && (
          <div style={{ margin:"12px 24px 0", display:"inline-flex", alignItems:"center", gap:6, background:C.orangeLight, border:`1px solid ${C.orangeBorder}`, borderRadius:100, padding:"4px 12px", alignSelf:"flex-start" }}>
            <Tag size={12} color={C.orange} />
            <span style={{ fontSize:12, fontWeight:800, color:C.orange }}>Promo: -Rp {Number(order.promotion_discount).toLocaleString("id-ID")}</span>
          </div>
        )}
        {order.notes && (
          <div style={{ margin:"8px 24px 0", display:"inline-flex", alignItems:"center", gap:6, background:C.tealLight, border:`1px solid ${C.tealBorder}`, borderRadius:100, padding:"4px 12px", alignSelf:"flex-start" }}>
            <Tag size={12} color={C.teal} />
            <span style={{ fontSize:12, fontWeight:800, color:C.teal }}>{order.notes}</span>
          </div>
        )}


        <div style={{ padding:"20px 24px 24px", overflowY:"auto", flex:1, display:"flex", flexDirection:"column", gap:24 }}>

          {/* ── PAYMENT PROOF CARD — always first if exists ── */}
          {hasProof && (
            <div style={{ border:`1px solid ${proofNeedsAction ? C.blueBorder : C.emeraldBorder}`, borderRadius:20, overflow:"hidden", background: proofNeedsAction ? C.blueLight : C.emeraldLight }}>
              {/* Banner */}
              <div style={{ padding:"16px", background: proofNeedsAction ? C.blue : C.emerald, display:"flex", alignItems:"center", gap:12 }}>
                <Camera size={24} color={C.white} />
                <div style={{ flex:1 }}>
                  <p style={{ margin:0, fontWeight:800, color:C.white, fontSize:14 }}>Bukti Pembayaran Diterima</p>
                  <p style={{ margin:"2px 0 0", fontSize:12, color:"rgba(255,255,255,0.8)", fontWeight:500 }}>Dikirim pelanggan via WhatsApp</p>
                </div>
                {proofNeedsAction && (
                  <span style={{ background:C.orange, color:C.white, fontSize:10, fontWeight:800, padding:"4px 10px", borderRadius:100, whiteSpace:"nowrap" }}>
                    PERLU KONFIRMASI
                  </span>
                )}
                {!proofNeedsAction && (
                  <span style={{ background:"rgba(255,255,255,0.25)", color:C.white, fontSize:10, fontWeight:800, padding:"4px 10px", borderRadius:100 }}>
                    LUNAS
                  </span>
                )}
              </div>

              {/* Image preview OR fallback */}
              <div style={{ padding:16 }}>
                {!imgError ? (
                  <div style={{ cursor:"pointer" }} onClick={() => setShowProof(true)}>
                    <img
                      src={order.payment_screenshot_url!}
                      alt="Bukti Transfer"
                      style={{ width:"100%", maxHeight:240, objectFit:"cover", borderRadius:12, display:"block", border:`1px solid ${C.border}` }}
                      onError={() => setImgError(true)}
                    />
                    <p style={{ textAlign:"center", fontSize:12, color: proofNeedsAction ? C.blue : C.emerald, fontWeight:700, marginTop:12, display:"flex", alignItems:"center", justifyContent:"center", gap:6 }}>
                      <Search size={14} /> Klik untuk lihat penuh
                    </p>
                  </div>
                ) : (
                  <div style={{ background: proofNeedsAction ? C.white : C.white, borderRadius:12, padding:"24px 16px", textAlign:"center", border:`1px dashed ${proofNeedsAction ? C.blueBorder : C.emeraldBorder}` }}>
                    <ImageIcon size={32} color={proofNeedsAction ? C.blue : C.emerald} style={{ marginBottom:12 }} />
                    <p style={{ fontSize:14, fontWeight:800, color: proofNeedsAction ? C.blue : C.emerald, margin:"0 0 4px" }}>Bukti pembayaran tersedia</p>
                    <p style={{ fontSize:12, color: C.muted, margin:0 }}>Klik tombol di bawah untuk membuka gambar</p>
                  </div>
                )}
              </div>

              {/* Action buttons */}
              <div style={{ padding:"0 16px 16px", display:"flex", gap:12 }}>
                <button onClick={() => setShowProof(true)}
                  style={{ flex:1, padding:"12px", background:C.white, color: proofNeedsAction ? C.blue : C.emerald, border:`1px solid ${proofNeedsAction ? C.blueBorder : C.emeraldBorder}`, borderRadius:12, fontWeight:800, fontSize:13, cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", gap:6 }}>
                  <Search size={16} /> Lihat Bukti
                </button>
                {proofNeedsAction && (
                  <button onClick={() => onMarkPaid(order.id)} disabled={markingPaid===order.id}
                    style={{ flex:1, padding:"12px", background:markingPaid===order.id?C.muted:C.emerald, color:C.white, border:"none", borderRadius:12, fontWeight:800, fontSize:13, cursor:markingPaid===order.id?"not-allowed":"pointer", display:"flex", alignItems:"center", justifyContent:"center", gap:6, boxShadow:"0 4px 12px rgba(16,185,129,0.2)" }}>
                    {markingPaid===order.id ? <Loader2 size={16} className="animate-spin" /> : <><CreditCard size={16} /> Konfirmasi</>}
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Status grid */}
          <div>
            <p style={{ fontSize:12, fontWeight:800, color:C.muted, textTransform:"uppercase", letterSpacing:1, marginBottom:12 }}>Status Order</p>
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 }}>
              <div style={{ background:paid?C.emeraldLight:C.orangeLight, border:`1px solid ${paid?C.emeraldBorder:C.orangeBorder}`, borderRadius:16, padding:16 }}>
                <p style={{ fontSize:11, fontWeight:800, textTransform:"uppercase", letterSpacing:1, color:paid?C.emerald:C.orange, marginBottom:8 }}>Pembayaran</p>
                <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                  {paid ? <CreditCard size={20} color={C.emerald} /> : <Clock size={20} color={C.orange} />}
                  <span style={{ fontSize:15, fontWeight:800, color:paid?C.emerald:C.orange }}>{paid?"Dibayar":"Belum"}</span>
                </div>
              </div>
              <div style={{ background:ff.bg, border:`1px solid ${ff.border}`, borderRadius:16, padding:16 }}>
                <p style={{ fontSize:11, fontWeight:800, textTransform:"uppercase", letterSpacing:1, color:ff.color, marginBottom:8 }}>Pemenuhan</p>
                <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                  {ff.color === "#3B82F6" ? <Truck size={20} color={ff.color} /> : <CheckCircle size={20} color={ff.color} />}
                  <span style={{ fontSize:15, fontWeight:800, color:ff.color }}>{ffLabel as string}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Customer */}
          <div style={{ background:C.white, borderRadius:20, padding:20, border:`1px solid ${C.border}`, boxShadow:"0 2px 8px rgba(0,0,0,0.02)" }}>
            <p style={{ fontSize:12, fontWeight:800, color:C.muted, textTransform:"uppercase", letterSpacing:1, marginBottom:16 }}>{vocab.customerLabel}</p>
            <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
              {order.customer_name && <div style={{ display:"flex", alignItems:"center", gap:12 }}><User size={16} color={C.teal} /><span style={{ fontSize:15, fontWeight:800, color:C.text }}>{order.customer_name}</span></div>}
              {order.customer_phone && (
                <div style={{ display:"flex", alignItems:"center", gap:12 }}>
                  <Phone size={16} color={C.teal} />
                  <a href={`https://wa.me/${formatPhone(order.customer_phone).replace(/[^0-9]/g,"")}`} target="_blank" rel="noopener noreferrer"
                    style={{ fontSize:14, color:C.blue, fontWeight:700, textDecoration:"none" }}>
                    {formatPhone(order.customer_phone)}
                  </a>
                </div>
              )}
              {order.delivery_address && (
                <div style={{ display:"flex", alignItems:"flex-start", gap:12 }}>
                  <MapPin size={16} color={C.teal} style={{ marginTop:2 }} />
                  <div>
                    <span style={{ fontSize:11, color:C.muted, display:"block", marginBottom:2, fontWeight:600 }}>{vocab.addressLabel}</span>
                    <span style={{ fontSize:14, color:C.text, lineHeight:1.5 }}>{order.delivery_address}</span>
                  </div>
                </div>
              )}
              {!order.customer_name && !order.customer_phone && !order.delivery_address && (
                <p style={{ fontSize:14, color:C.muted, fontStyle:"italic", margin:0 }}>Informasi tidak tersedia</p>
              )}
            </div>
          </div>

          {/* Items */}
          <div>
            <p style={{ fontSize:12, fontWeight:800, color:C.muted, textTransform:"uppercase", letterSpacing:1, marginBottom:12 }}>Detail Item</p>
            <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
              {order.items.map(item => (
                <div key={item.id} style={{ background:C.white, borderRadius:16, padding:"16px", border:`1px solid ${C.border}`, boxShadow:"0 2px 8px rgba(0,0,0,0.02)" }}>
                  <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start" }}>
                    <div style={{ flex:1 }}>
                      <p style={{ fontSize:15, fontWeight:800, color:C.text, margin:"0 0 6px" }}>{item.product_name} <span style={{ color:C.teal, fontWeight:800, marginLeft:4 }}>×{item.quantity}</span></p>
                      {(item.color||item.size) && (
                        <div style={{ display:"flex", gap:8 }}>
                          {item.color && <span style={{ fontSize:12, fontWeight:700, padding:"4px 10px", borderRadius:100, background:C.bg, color:C.muted, display:"flex", alignItems:"center", gap:4 }}><Palette size={12} /> {item.color}</span>}
                          {item.size && <span style={{ fontSize:12, fontWeight:700, padding:"4px 10px", borderRadius:100, background:C.bg, color:C.muted, display:"flex", alignItems:"center", gap:4 }}><Ruler size={12} /> {item.size}</span>}
                        </div>
                      )}
                    </div>
                    {Number(item.subtotal) > 0 && <p style={{ fontSize:15, fontWeight:800, color:C.text, margin:0 }}>Rp {Number(item.subtotal).toLocaleString("id-ID")}</p>}
                  </div>
                </div>
              ))}
            </div>
            {Number(order.total_amount) > 0 && (
              <div style={{ marginTop:16, padding:"16px 20px", background:C.navy, borderRadius:16, display:"flex", justifyContent:"space-between", alignItems:"center", boxShadow:"0 4px 12px rgba(30,41,59,0.15)" }}>
                <span style={{ fontWeight:800, color:C.white, fontSize:15 }}>Total Pesanan</span>
                <span style={{ fontSize:22, fontWeight:900, color:C.white, fontFamily:"'Plus Jakarta Sans', sans-serif" }}>Rp {Number(order.total_amount).toLocaleString("id-ID")}</span>
              </div>
            )}
          </div>

          {/* No proof yet — manual pay button */}
          {!hasProof && (
            <div style={{ background:C.orangeLight, border:`1px solid ${C.orangeBorder}`, borderRadius:20, padding:20 }}>
              <p style={{ fontSize:12, fontWeight:800, color:C.orange, textTransform:"uppercase", letterSpacing:1, margin:"0 0 12px", display:"flex", alignItems:"center", gap:8 }}><Camera size={16} /> Bukti Pembayaran</p>
              <p style={{ fontSize:14, color:C.orange, margin:"0 0 16px", lineHeight:1.6, fontWeight:500 }}>
                Belum ada bukti pembayaran. Pelanggan bisa kirim screenshot transfer via WhatsApp dan akan muncul otomatis di sini.
              </p>
              {!paid && Number(order.total_amount) > 0 && (
                <button onClick={() => onMarkPaid(order.id)} disabled={markingPaid===order.id}
                  style={{ width:"100%", padding:"14px", borderRadius:12, background:markingPaid===order.id?C.muted:C.orange, color:C.white, border:"none", fontWeight:800, fontSize:14, cursor:markingPaid===order.id?"not-allowed":"pointer", display:"flex", alignItems:"center", justifyContent:"center", gap:8, boxShadow:"0 4px 12px rgba(217,119,6,0.2)" }}>
                  {markingPaid===order.id ? <Loader2 size={16} className="animate-spin" /> : <><CreditCard size={16} /> Tandai Dibayar Manual</>}
                </button>
              )}
            </div>
          )}

          {/* Confirm order button */}
          {canConfirm && (
            <div style={{ background:C.tealLight, border:`1px solid ${C.tealBorder}`, borderRadius:20, padding:20 }}>
              <p style={{ fontSize:12, color:C.teal, margin:"0 0 8px", fontWeight:800, textTransform:"uppercase", letterSpacing:1 }}>Tindakan</p>
              <p style={{ fontSize:13, color:C.teal, margin:"0 0 16px", lineHeight:1.5, fontWeight:500 }}>{vocab.confirmDesc(order.customer_language || "indonesian")}</p>
              <button onClick={() => onConfirm(order.id)} disabled={confirming===order.id}
                style={{ width:"100%", padding:"14px", borderRadius:100, background:confirming===order.id?C.muted:C.teal, color:C.white, border:"none", fontWeight:800, fontSize:15, cursor:confirming===order.id?"not-allowed":"pointer", boxShadow:"0 4px 14px rgba(13,148,136,0.3)", transition:"all 0.2s", display:"flex", alignItems:"center", justifyContent:"center", gap:8 }}>
                {confirming===order.id ? <Loader2 size={18} className="animate-spin" /> : vocab.confirmLabel}
              </button>
              <p style={{ fontSize:12, color:C.teal, textAlign:"center", marginTop:12, opacity:0.8, fontWeight:600 }}>Mengirim WhatsApp otomatis ke pelanggan</p>
            </div>
          )}

          {/* Fulfillment dropdown */}
          {showFulfillmentDropdown && (
            <div>
              <label style={{ display:"block", fontSize:12, fontWeight:800, color:C.muted, textTransform:"uppercase", letterSpacing:1, marginBottom:10 }}>Update Status</label>
              <select value={order.status} disabled={updating===order.id} onChange={e => onStatusChange(order.id,e.target.value)}
                style={{ width:"100%", padding:"14px 16px", borderRadius:12, border:`1px solid ${C.border}`, background:C.white, fontSize:15, cursor:"pointer", outline:"none", color:C.text, fontWeight:700, fontFamily:"inherit" }}
                onFocus={e => e.target.style.borderColor = C.teal} onBlur={e => e.target.style.borderColor = C.border}
              >
                {FULFILLMENT_OPTIONS.map(v => (
                  <option key={v} value={v}>{(ffOverride as any)[v]?.label || FULFILLMENT_STATUS[v].label}</option>
                ))}
              </select>
            </div>
          )}

          {/* Dynamic Order Tracking Inputs */}
          {["processing", "shipped", "delivered"].includes(order.status) && (() => {
            const isSent = !!order.tracking_sent_at;
            const waConnected = !!business?.whatsapp_connected;

            if (!waConnected) {
              return (
                <div style={{
                  width: "100%", padding: "14px", borderRadius: 16,
                  background: C.orangeLight, border: `1px solid ${C.orangeBorder}`,
                  display: "flex", alignItems: "center", gap: 10
                }}>
                  <AlertCircle size={18} color={C.orange} />
                  <span style={{ fontSize: 13, fontWeight: 700, color: C.orange }}>
                    Hubungkan WhatsApp bisnis Anda dulu untuk mengirim info resi ke pelanggan.
                  </span>
                </div>
              );
            }

            if (isSent) {
              return (
                <div style={{
                  display: "flex", gap: 10, alignItems: "center",
                  width: "100%", padding: "12px 16px", borderRadius: 100,
                  background: C.emeraldLight, border: `1px solid ${C.emeraldBorder}`,
                }}>
                  <CheckCircle size={18} color={C.emerald} />
                  <span style={{ flex: 1, fontSize: 13, fontWeight: 800, color: C.emerald }}>
                    Resi Terkirim: {order.tracking_company} — {order.tracking_number}
                  </span>
                  <button
                    onClick={() => {
                      setTrackingCompany(order.tracking_company || "");
                      setTrackingNumber(order.tracking_number || "");
                      setShowTrackingModal(true);
                    }}
                    style={{
                      background: C.white, border: `1px solid ${C.emeraldBorder}`,
                      borderRadius: 100, padding: "6px 14px", fontSize: 12, fontWeight: 800,
                      color: C.emerald, cursor: "pointer"
                    }}
                  >
                    Ubah
                  </button>
                </div>
              );
            }

            return (
              <button
                onClick={() => {
                  setTrackingCompany(order.tracking_company || "");
                  setTrackingNumber(order.tracking_number || "");
                  setShowTrackingModal(true);
                }}
                style={{
                  width: "100%", padding: "12px", borderRadius: 100,
                  background: C.navy, color: C.white, border: "none",
                  fontWeight: 800, fontSize: 14, cursor: "pointer",
                  display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
                  boxShadow: "0 4px 12px rgba(30,41,59,0.15)"
                }}
              >
                <Truck size={16} /> Tambah Info Pengiriman Resi
              </button>
            );
          })()}

          <p style={{ fontSize:13, color:C.muted, textAlign:"center", fontWeight:500 }}>
            Dibuat pada {new Date(order.created_at).toLocaleDateString("id-ID",{ day:"2-digit", month:"long", year:"numeric", hour:"2-digit", minute:"2-digit" })}
          </p>
        </div>
      </div>
    </>
  );
}

// Turns an Appointment into something the existing Order table/DetailPanel can render.
type OrderLike = Order & { _kind?: "order" | "appointment" };

function formatScheduledLabel(iso?: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("id-ID", {
    day: "2-digit", month: "long", hour: "2-digit", minute: "2-digit",
  });
}

function apptToOrderLike(a: Appointment): OrderLike {
  const cleared = a.payment_status === "paid" || a.payment_status === "cod" || a.payment_status === "free";
  let status: OrderStatus = "pending_payment";
  if (cleared) {
    status = a.status === "done" ? "delivered" : a.status === "confirmed" ? "processing" : "paid";
  }
  return {
    id: a.id,
    order_number: (a.service_name || "APT").slice(0, 3).toUpperCase() + "-" + a.id.slice(0, 6),
    status,
    total_amount: (a.payment_amount as any) ?? 0,
    payment_screenshot_url: a.payment_screenshot_url ?? null,
    payment_verified_at: a.payment_confirmed_at ?? null,
    tracking_company: null,
    tracking_number: null,
    tracking_sent_at: null,
    created_at: a.created_at,
    customer_name: a.customer_name ?? null,
    customer_phone: a.customer_phone ?? null,
    delivery_address: a.scheduled_at ? formatScheduledLabel(a.scheduled_at) : (a.appointment_type || null),
    customer_language: "indonesian",
    items: [{
      id: a.id,
      product_name: a.service_name,
      unit_price: (a.payment_amount as any) ?? 0,
      quantity: 1,
      subtotal: (a.payment_amount as any) ?? 0,
    }],
    promotion_id: null,
    promotion_discount: null,
    promotion: null,
    _kind: "appointment",
  };
}

// ── Main page ─────────────────────────────────────────────────────────────────
export default function OrdersPage() {
  const [orders, setOrders]           = useState<Order[]>([]);
  const [business, setBusiness]       = useState<Business | null>(null);
  const [loading, setLoading]         = useState(true);
  const [selected, setSelected]       = useState<Order | null>(null);
  const [updating, setUpdating]       = useState<string | null>(null);
  const [confirming, setConfirming]   = useState<string | null>(null);
  const [markingPaid, setMarkingPaid] = useState<string | null>(null);
  const [filter, setFilter]           = useState<string>("all");
  const [search, setSearch]           = useState<string>("");
  const [showSearch, setShowSearch]   = useState(false);
  const [logoDataUrl, setLogoDataUrl] = useState<string | undefined>(undefined);
  const [quickProof, setQuickProof]   = useState<string | null>(null);

  const bizId = getBusinessId();
  const vocab = getVocab(business?.business_type ?? null);

  const loadOrders = async () => {
    try {
      const type = business?.business_type ?? null;
      const res = hasOrderFlow(type) ? await ordersApi.list() : { data: [] as Order[] };
      setOrders(res.data);
    } catch {
      toast.error("Tidak dapat memuat data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const saved = localStorage.getItem(logoKey(bizId));
    if (saved) setLogoDataUrl(saved);
    authApi.me().then((bizRes) => {
      setBusiness(bizRes.data);
      const serverLogo = bizRes.data?.logo_url;
      if (serverLogo && !saved) {
        setLogoDataUrl(serverLogo);
        localStorage.setItem(logoKey(bizId), serverLogo);
      }
    });
  }, []); // eslint-disable-line

  usePolling(loadOrders, 10000, { enabled: !!business });

  const handleLogo = (url: string) => { setLogoDataUrl(url); localStorage.setItem(logoKey(bizId), url); };

  const handleMarkPaid = async (id: string) => {
    setMarkingPaid(id);
    try {
      const res = await ordersApi.markPaid(id);
      const updated: Order = res.data;
      toast.success("Pembayaran dikonfirmasi!");
      setOrders(prev => prev.map(o => o.id===id?updated:o));
      setSelected(updated);
    } catch { toast.error("Terjadi kesalahan."); }
    finally { setMarkingPaid(null); }
  };

  const confirmOrder = async (id: string) => {
    setConfirming(id);
    try {
      const res = await ordersApi.confirmOrder(id);
      const updated: Order = res.data;
      toast.success("Dikonfirmasi! WhatsApp terkirim.");
      setOrders(prev => prev.map(o => o.id===id?updated:o));
      setSelected(updated);
    } catch { toast.error("Terjadi kesalahan saat konfirmasi."); }
    finally { setConfirming(null); }
  };

  const handleOrderUpdated = (updated: Order) => {
    setOrders(prev => prev.map(o => o.id === updated.id ? updated : o));
    setSelected(p => p?.id === updated.id ? updated : p);
  };

  const updateStatus = async (id: string, status: string) => {
    setUpdating(id);
    try {
      await ordersApi.updateStatus(id, status);
      toast.success("Status diperbarui");
      setOrders(prev => prev.map(o => o.id===id?{...o,status:status as OrderStatus}:o));
      setSelected(p => p?.id===id?{...p,status:status as OrderStatus}:p);
    } catch { toast.error("Terjadi kesalahan."); }
    finally { setUpdating(null); }
  };

  const q = search.trim().toLowerCase();
  const matchesSearch = (o: Order) => {
    if (!q) return true;
    return o.order_number.toLowerCase().includes(q) || (o.customer_name||"").toLowerCase().includes(q) ||
      (o.customer_phone||"").toLowerCase().includes(q) || (o.delivery_address||"").toLowerCase().includes(q) ||
      o.items.some(i => i.product_name.toLowerCase().includes(q));
  };

  const unpaidCount  = orders.filter(o => !isPaid(o)).length;
  const proofCount   = orders.filter(o => o.payment_screenshot_url && !isPaid(o)).length;
  const statusFiltered = filter==="all" ? orders : filter==="unpaid" ? orders.filter(o=>!isPaid(o)) : filter==="proof" ? orders.filter(o=>!!o.payment_screenshot_url && !isPaid(o)) : orders.filter(o=>o.status===filter);
  const filteredOrders = statusFiltered.filter(matchesSearch);

  const TABS = [
    { key:"all",        label:"Semua",            count:orders.length },
    { key:"unpaid",     label:"Belum Dibayar", count:unpaidCount },
    { key:"proof",      label:"Ada Bukti",     count:proofCount },
    { key:"processing", label:"Diproses",      count:orders.filter(o=>o.status==="processing").length },
    { key:"delivered",  label:"Selesai",       count:orders.filter(o=>o.status==="delivered").length },
  ];

  return (
    <div style={{ maxWidth:1280, margin:"0 auto", paddingBottom:40 }}>
      {/* Quick full-screen proof viewer */}
      {quickProof && <PaymentProofModal url={quickProof} onClose={() => setQuickProof(null)} />}

      <style>{`
        .order-row{transition:background 0.2s;cursor:pointer;}
        .order-row:hover{background:${C.tealLight}!important;}
        .order-row.sel{background:${C.tealLight}!important;}
        .ftab{padding:12px 20px;border-radius:100px;border:1px solid ${C.border};background:${C.white};cursor:pointer;font-size:14px;font-weight:700;color:${C.muted};transition:all 0.2s;white-space:nowrap;display:flex;align-items:center;gap:8px;}
        .ftab:hover{border-color:${C.teal};color:${C.teal};background:${C.bg};}
        .ftab.on{background:${C.teal};color:white;border-color:${C.teal};box-shadow:0 4px 12px rgba(13,148,136,0.2);}
        .badge{display:inline-flex;align-items:center;padding:4px 12px;border-radius:100px;font-size:12px;font-weight:800;gap:6px;}
        .proof-thumb{width:44px;height:44px;object-fit:cover;border-radius:10px;border:2px solid ${C.blueBorder};cursor:pointer;transition:transform 0.2s;display:block;}
        .proof-thumb:hover{transform:scale(1.1);border-color:${C.blue};}
      `}</style>

      <div style={{ marginBottom:32, marginTop:8 }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-end", flexWrap:"wrap", gap:16 }}>
          <div>
            <h1 style={{ fontFamily:"'Plus Jakarta Sans', sans-serif", fontSize:32, fontWeight:800, color:C.text, margin:0, letterSpacing:"-0.02em", display:"flex", alignItems:"center", gap:12 }}>
              {vocab.pageIcon} {vocab.pageTitle}
            </h1>
            <p style={{ color:C.muted, fontSize:15, margin:"6px 0 0", fontWeight:500 }}>{vocab.pageDesc}</p>
          </div>
          <div style={{ display:"flex", alignItems:"center", gap:12, flexWrap:"wrap" }}>
            <LogoUploader current={logoDataUrl} onLogo={handleLogo} />
            <button onClick={() => { setShowSearch(s=>!s); if (showSearch) setSearch(""); }}
              style={{ background:showSearch?C.teal:C.white, color:showSearch?C.white:C.text, border:`1px solid ${showSearch?C.teal:C.border}`, borderRadius:100, padding:"8px 20px", fontSize:14, fontWeight:800, cursor:"pointer", display:"flex", alignItems:"center", gap:8, transition:"background 0.2s" }}>
              {showSearch ? <><X size={16} /> Tutup</> : <><Search size={16} /> Cari</>}
            </button>
            {proofCount > 0 && (
              <div style={{ background:C.blueLight, border:`1px solid ${C.blueBorder}`, borderRadius:100, padding:"8px 20px", cursor:"pointer", transition:"background 0.2s" }} onClick={() => setFilter("proof")} onMouseEnter={e=>e.currentTarget.style.background=C.border} onMouseLeave={e=>e.currentTarget.style.background=C.blueLight}>
                <span style={{ fontSize:14, color:C.blue, fontWeight:800, display:"flex", alignItems:"center", gap:8 }}><Camera size={16} /> {proofCount} bukti konfirmasi →</span>
              </div>
            )}
            {unpaidCount > 0 && proofCount === 0 && (
              <div style={{ background:C.orangeLight, border:`1px solid ${C.orangeBorder}`, borderRadius:100, padding:"8px 20px" }}>
                <span style={{ fontSize:14, color:C.orange, fontWeight:800, display:"flex", alignItems:"center", gap:8 }}><CreditCard size={16} /> {unpaidCount} belum dibayar</span>
              </div>
            )}
          </div>
        </div>

        <div style={{ display:"flex", gap:12, marginTop:24, flexWrap:"wrap", overflowX:"auto", paddingBottom:4 }}>
          {TABS.map(tab => (
            <button key={tab.key} className={`ftab${filter===tab.key?" on":""}`} onClick={() => setFilter(tab.key)}>
              {tab.label}
              {tab.count > 0 && <span style={{ background:filter===tab.key?"rgba(255,255,255,0.3)":C.bg, color:filter===tab.key?C.white:C.muted, borderRadius:100, padding:"2px 8px", fontSize:12, fontWeight:800 }}>{tab.count}</span>}
            </button>
          ))}
        </div>

        {showSearch && (
          <div style={{ marginTop:24, display:"flex", gap:12, alignItems:"center", background:C.white, border:`2px solid ${C.teal}`, borderRadius:16, padding:"12px 20px", boxShadow:"0 4px 12px rgba(13,148,136,0.1)", animation:"fadeIn 0.2s ease" }}>
            <Search size={20} color={C.teal} />
            <input autoFocus value={search} onChange={e => setSearch(e.target.value)} placeholder="Cari nama, nomor, atau produk..."
              style={{ flex:1, border:"none", outline:"none", fontSize:15, color:C.text, background:"transparent", fontFamily:"inherit", fontWeight:600 }} />
            {search && <button onClick={() => setSearch("")} style={{ background:C.bg, border:"none", borderRadius:"50%", width:28, height:28, cursor:"pointer", color:C.muted, display:"flex", alignItems:"center", justifyContent:"center" }}><X size={16} /></button>}
          </div>
        )}
      </div>

      {loading ? (
        <div style={{ display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", padding:"120px 0", gap:16 }}>
          <Loader2 size={40} className="animate-spin" color={C.muted} />
          <p style={{ color:C.muted, fontSize:15, fontWeight:600, margin:0 }}>Memuat pesanan…</p>
        </div>
      ) : orders.length === 0 ? (
        <div style={{ background:C.white, borderRadius:24, border:`2px dashed ${C.border}`, padding:"100px 40px", textAlign:"center" }}>
          <div style={{ marginBottom:20, opacity:0.5 }}>{vocab.pageIcon}</div>
          <h2 style={{ fontSize:22, fontWeight:800, color:C.text, marginBottom:8, fontFamily:"'Plus Jakarta Sans', sans-serif" }}>{vocab.emptyTitle}</h2>
          <p style={{ color:C.muted, maxWidth:420, margin:"0 auto", lineHeight:1.6, fontSize:15, fontWeight:500 }}>{vocab.emptyDesc}</p>
        </div>
      ) : (
        <div style={{ display:"flex", gap:24, alignItems:"flex-start" }}>
          <div style={{ flex:1, minWidth:0 }}>
            <div style={{ background:C.white, borderRadius:24, border:`1px solid ${C.border}`, overflow:"hidden", boxShadow:"0 4px 24px rgba(0,0,0,0.02)" }}>
              {filteredOrders.length === 0 ? (
                <div style={{ padding:"80px 40px", textAlign:"center", color:C.muted, fontWeight:600, fontSize:15 }}>
                  <Search size={32} color={C.border} style={{ marginBottom:16 }} />
                  <p style={{ margin:0 }}>Tidak ada pesanan yang sesuai dengan filter.</p>
                </div>
              ) : (
                <div style={{ overflowX:"auto" }}>
                  <table style={{ width:"100%", borderCollapse:"collapse" }}>
                    <thead>
                      <tr style={{ background:C.bg, borderBottom:`1px solid ${C.border}` }}>
                        {["Referensi", vocab.customerLabel, "Produk", "Total", "Bukti", "Pembayaran", "Status", "Waktu"].map(h => (
                          <th key={h} style={{ padding:"16px", textAlign:"left", fontSize:12, color:C.muted, fontWeight:800, textTransform:"uppercase", letterSpacing:0.5 }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {filteredOrders.map(o => {
                        const paid = isPaid(o);
                        const ff = FULFILLMENT_STATUS[o.status] || FULFILLMENT_STATUS.pending_payment;
                        const isSel = selected?.id === o.id;
                        const hasProof = !!o.payment_screenshot_url;
                        const proofUnconfirmed = hasProof && !paid;
                        return (
                          <tr key={o.id} className={`order-row${isSel?" sel":""}`}
                            onClick={() => setSelected(isSel?null:o)}
                            style={{ borderBottom:`1px solid ${C.bg}`, background: proofUnconfirmed ? C.blueLight : "transparent" }}>
                            <td style={{ padding:"16px" }}><p style={{ fontWeight:800, color:C.text, fontSize:15 }}>#{o.order_number}</p></td>
                            <td style={{ padding:"16px" }}>
                              {o.customer_name
                                ? <div><p style={{ fontWeight:800, color:C.text, fontSize:15 }}>{o.customer_name}</p>{o.customer_phone&&<p style={{ color:C.teal, fontSize:13, marginTop:2, fontWeight:700 }}>{formatPhone(o.customer_phone)}</p>}</div>
                                : <span style={{ color:C.muted, fontSize:14, fontStyle:"italic" }}>—</span>}
                            </td>
                            <td style={{ padding:"16px" }}>
                              {o.items[0]&&<p style={{ color:C.text, fontSize:14, fontWeight:700 }}>{o.items[0].product_name}</p>}
                              {o.items.length>1&&<p style={{ color:C.muted, fontSize:12, marginTop:4, fontWeight:600 }}>+{o.items.length-1} lainnya</p>}
                            </td>
                            <td style={{ padding:"16px" }}>
                              {Number(o.total_amount)>0
                                ? <p style={{ fontWeight:900, color:C.text, fontSize:15 }}>{Number(o.total_amount).toLocaleString("id-ID")}</p>
                                : <span style={{ color:C.muted, fontSize:14 }}>—</span>}
                            </td>
                            {/* BUKTI column */}
                            <td style={{ padding:"16px" }}>
                              {hasProof ? (
                                <div
                                  onClick={e => { e.stopPropagation(); setQuickProof(o.payment_screenshot_url!); }}
                                  style={{ cursor:"pointer" }}
                                >
                                  <img
                                    src={o.payment_screenshot_url!}
                                    alt="bukti"
                                    className="proof-thumb"
                                    onError={e => {
                                      const target = e.target as HTMLImageElement;
                                      target.style.display = "none";
                                      if (target.nextSibling) (target.nextSibling as HTMLElement).style.display = "flex";
                                    }}
                                  />
                                  {/* Fallback icon when image broken */}
                                  <div style={{ display:"none", width:44, height:44, borderRadius:10, background:C.blueLight, border:`2px solid ${C.blueBorder}`, alignItems:"center", justifyContent:"center" }}>
                                    <ImageIcon size={20} color={C.blue} />
                                  </div>
                                </div>
                              ) : (
                                <span style={{ color:C.border, fontSize:20, fontWeight:800 }}>-</span>
                              )}
                            </td>
                            <td style={{ padding:"16px" }}>
                              <span className="badge" style={{ color:paid?C.emerald:C.orange, background:paid?C.emeraldLight:C.orangeLight, border:`1px solid ${paid?C.emeraldBorder:C.orangeBorder}` }}>
                                {paid?<><CreditCard size={12}/> Dibayar</>:<><Clock size={12}/> Belum</>}
                              </span>
                            </td>
                            <td style={{ padding:"16px" }}>
                              <span className="badge" style={{ color:ff.color, background:ff.bg, border:`1px solid ${ff.border}` }}>
                                {ff.color === "#3B82F6" ? <Truck size={12}/> : <CheckCircle size={12}/>}
                                {ff.label as string}
                              </span>
                            </td>
                            <td style={{ padding:"16px" }}>
                              <p style={{ color:C.muted, fontSize:13, fontWeight:600 }}>{timeAgo(o.created_at)}</p>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          {selected && (
            <DetailPanel
  order={selected}
  business={business}
  vocab={vocab}
  logoDataUrl={logoDataUrl}
  onClose={() => setSelected(null)}
  onMarkPaid={handleMarkPaid}
  onConfirm={confirmOrder}
  onStatusChange={updateStatus}
  onOrderUpdated={handleOrderUpdated}   // ← ADD
  markingPaid={markingPaid}
  confirming={confirming}
  updating={updating}
/>
          )}
        </div>
      )}
    </div>
  );
}