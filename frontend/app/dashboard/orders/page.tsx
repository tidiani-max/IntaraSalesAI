"use client";

import { useEffect, useState, useRef } from "react";
import { ordersApi, authApi } from "@/lib/api";
import { Order, OrderStatus, Business, BusinessType } from "@/types";
import toast from "react-hot-toast";
import Cookies from "js-cookie";
import {
  FULFILLMENT_STATUS_CONFIG as FULFILLMENT_STATUS,
  FULFILLMENT_OPTIONS,
} from "@/lib/status-config";
import { usePolling } from "@/hooks/usePolling";

// ─────────────────────────────────────────────────────────────────────────────
// Enhanced Constants & design tokens
// ─────────────────────────────────────────────────────────────────────────────

const C = {
  // Primary palette
  green: "#1B4332",
  greenLight: "#F0FDF4",
  greenBorder: "#BBF7D0",
  gold: "#C5A034",
  goldLight: "#FFF8E7",
  goldBorder: "#F0D88A",
  
  // Enhanced secondary palette for DP flow
  blue: "#0F5DB8",
  blueLight: "#EFF6FF",
  blueBorder: "#BFDBFE",
  purple: "#7C3AED",
  purpleLight: "#F3E8FF",
  purpleBorder: "#E9D5FF",
  
  // Utilities
  text: "#111827",
  muted: "#6B7280",
  border: "#E5E7EB",
  bg: "#F9FAFB",
  white: "#FFFFFF",
  red: "#DC2626",
  redLight: "#FEF2F2",
  redBorder: "#FECACA",
  amber: "#D97706",
  amberLight: "#FFFBEB",
  amberBorder: "#FDE68A",
} as const;

const STATUS_PRINT: Record<string, string> = {
  pending_payment: "Menunggu",
  dp_paid: "DP Terima",
  paid: "Dibayar",
  processing: "Diproses",
  shipped: "Dikirim",
  delivered: "Terkirim",
  cancelled: "Dibatalkan",
};

// ✅ IMPROVEMENT #4: Expanded courier list with 15+ Indonesian options
const COURIER_NAMES: Record<string, string> = {
  jne: "JNE",
  jnt: "J&T",
  gojek: "Gojek",
  grab: "Grab",
  pos: "Pos Indonesia",
  sicepat: "SiCepat",
  tiki: "TIKI",
  ekspedisi_wahyu: "Ekspedisi Wahyu",
  anteraja: "Anteraja",
  ninja: "Ninja Express",
  lion: "Lion Parcel",
  wahana: "Wahana",
  lazada: "Lazada Logistics",
  shopee: "Shopee Express",
  ninjaxpress: "NinjaXpress",
  airy: "Airy",
  other: "Kurir Lain",
};

const COURIER_OPTIONS = [
  { value: "jne", label: "🟢 JNE", icon: "📦" },
  { value: "jnt", label: "🔴 J&T", icon: "📦" },
  { value: "gojek", label: "🟠 Gojek", icon: "🛵" },
  { value: "grab", label: "🟣 Grab", icon: "🛵" },
  { value: "pos", label: "🟡 Pos Indonesia", icon: "📬" },
  { value: "sicepat", label: "🟦 SiCepat", icon: "📦" },
  { value: "tiki", label: "🟪 TIKI", icon: "📦" },
  { value: "ekspedisi_wahyu", label: "⚪ Ekspedisi Wahyu", icon: "🚚" },
  { value: "anteraja", label: "🟠 Anteraja", icon: "🚚" },
  { value: "ninja", label: "⚫ Ninja Express", icon: "🏃" },
  { value: "lion", label: "🦁 Lion Parcel", icon: "🐆" },
  { value: "wahana", label: "🟢 Wahana", icon: "📦" },
  { value: "lazada", label: "🛒 Lazada Logistics", icon: "📦" },
  { value: "shopee", label: "🛍️ Shopee Express", icon: "📦" },
  { value: "ninjaxpress", label: "💨 NinjaXpress", icon: "⚡" },
  { value: "airy", label: "☁️ Airy", icon: "✈️" },
  { value: "other", label: "📦 Kurir Lain / Custom", icon: "🔧" },
];

// ─────────────────────────────────────────────────────────────────────────────
// Small pure utilities
// ─────────────────────────────────────────────────────────────────────────────

function getBusinessId(): string | null {
  try {
    const token = Cookies.get("access_token");
    if (!token) return null;
    return JSON.parse(atob(token.split(".")[1])).sub ?? null;
  } catch {
    return null;
  }
}

function logoStorageKey(id: string | null) {
  return id ? `suguai_logo_${id}` : "suguai_logo_unknown";
}

function isPaid(order: Order): boolean {
  return (
    order.status === "paid" ||
    !!order.payment_verified_at ||
    ["processing", "shipped", "delivered"].includes(order.status)
  );
}

// ✅ IMPROVEMENT #2: Helper to check DP payment flow
function isDPFlow(order: Order): boolean {
  return !!order.dp_amount && order.dp_amount > 0;
}

function isDPPaid(order: Order): boolean {
  return !!order.dp_paid_at && order.status !== "pending_payment";
}

function formatPhone(raw: string | null | undefined): string {
  if (!raw) return "—";
  let num = raw.split("@")[0].replace(/[^\d+]/g, "");
  if (num && !num.startsWith("+")) num = "+" + num;
  return num;
}

function timeAgo(date: string): string {
  const diff = Date.now() - new Date(date).getTime();
  const m = Math.floor(diff / 60_000);
  const h = Math.floor(diff / 3_600_000);
  const d = Math.floor(diff / 86_400_000);
  if (m < 1) return "Baru saja";
  if (m < 60) return `${m} menit lalu`;
  if (h < 24) return `${h} jam lalu`;
  if (d === 1) return "Kemarin";
  if (d < 7) return `${d} hari lalu`;
  return new Date(date).toLocaleDateString("id-ID", { day: "2-digit", month: "short" });
}

function courierName(provider: string): string {
  return COURIER_NAMES[provider.toLowerCase()] ?? provider;
}

// ─────────────────────────────────────────────────────────────────────────────
// Business-capability helpers
// ─────────────────────────────────────────────────────────────────────────────

function businessTakesPaymentInChat(business: Business): boolean {
  if (business.order_payment_in_chat != null) {
    return !!business.order_payment_in_chat;
  }
  return business.business_type === "products_seller" || business.business_type === "fnb";
}

// ─────────────────────────────────────────────────────────────────────────────
// Per-business-type vocabulary
// ─────────────────────────────────────────────────────────────────────────────

interface OrderVocab {
  pageTitle: string;
  pageIcon: string;
  pageDesc: string;
  itemLabel: string;
  emptyTitle: string;
  emptyDesc: string;
  addressLabel: string;
  customerLabel: string;
  confirmLabel: string;
  confirmDesc: (lang: string) => string;
  shippedLabel: string;
}

function getVocab(type: BusinessType | null): OrderVocab {
  switch (type) {
    case "transport":
      return {
        pageTitle: "Reservasi", pageIcon: "🚌",
        pageDesc: "Kelola tiket dan reservasi penumpang Anda.",
        itemLabel: "reservasi",
        emptyTitle: "Siap untuk penumpang pertama Anda?",
        emptyDesc: "Begitu pelanggan memesan tempat melalui WhatsApp, semua detailnya akan muncul di sini.",
        addressLabel: "Tujuan", customerLabel: "Penumpang",
        confirmLabel: "✅ Konfirmasi Reservasi",
        confirmDesc: () => "🇮🇩 Penumpang akan menerima WhatsApp: tempat duduknya telah dikonfirmasi.",
        shippedLabel: "🚌 Dalam Perjalanan",
      };
    case "health":
      return {
        pageTitle: "Konsultasi", pageIcon: "🏥",
        pageDesc: "Kelola permintaan konsultasi pasien Anda.",
        itemLabel: "jadwal",
        emptyTitle: "Siap untuk pasien pertama Anda?",
        emptyDesc: "Begitu pasien membuat janji melalui WhatsApp, jadwalnya akan muncul di sini.",
        addressLabel: "Layanan", customerLabel: "Pasien",
        confirmLabel: "✅ Konfirmasi Jadwal",
        confirmDesc: () => "🇮🇩 Pasien akan menerima WhatsApp yang mengonfirmasi jadwalnya.",
        shippedLabel: "🏥 Sedang Ditangani",
      };
    case "education":
      return {
        pageTitle: "Pendaftaran", pageIcon: "📚",
        pageDesc: "Kelola pendaftaran siswa Anda.",
        itemLabel: "pendaftaran",
        emptyTitle: "Siap untuk siswa pertama Anda?",
        emptyDesc: "Begitu siswa mendaftar melalui WhatsApp, berkasnya akan muncul di sini.",
        addressLabel: "Program", customerLabel: "Siswa",
        confirmLabel: "✅ Konfirmasi Pendaftaran",
        confirmDesc: () => "🇮🇩 Siswa akan menerima WhatsApp yang mengonfirmasi pendaftarannya.",
        shippedLabel: "📚 Sedang Berjalan",
      };
    case "real_estate":
      return {
        pageTitle: "Kunjungan Properti", pageIcon: "🏠",
        pageDesc: "Kelola permintaan kunjungan properti.",
        itemLabel: "permintaan",
        emptyTitle: "Siap untuk klien pertama Anda?",
        emptyDesc: "Begitu klien meminta kunjungan melalui WhatsApp, permintaannya akan muncul di sini.",
        addressLabel: "Properti", customerLabel: "Klien",
        confirmLabel: "✅ Konfirmasi Kunjungan",
        confirmDesc: () => "🇮🇩 Klien akan menerima WhatsApp yang mengonfirmasi kunjungannya.",
        shippedLabel: "🏠 Kunjungan Terjadwal",
      };
    case "events":
      return {
        pageTitle: "Reservasi Acara", pageIcon: "🎉",
        pageDesc: "Kelola permintaan penawaran dan reservasi.",
        itemLabel: "penawaran",
        emptyTitle: "Siap untuk acara pertama Anda?",
        emptyDesc: "Begitu klien meminta penawaran melalui WhatsApp, permintaannya akan muncul di sini.",
        addressLabel: "Lokasi", customerLabel: "Klien",
        confirmLabel: "✅ Konfirmasi Penawaran",
        confirmDesc: () => "🇮🇩 Klien akan menerima WhatsApp yang mengonfirmasi reservasinya.",
        shippedLabel: "🎉 Persiapan",
      };
    default:
      return {
        pageTitle: "Pesanan", pageIcon: "🛍️",
        pageDesc: "Kelola penjualan dan konfirmasi pengiriman.",
        itemLabel: "pesanan",
        emptyTitle: "Siap untuk penjualan pertama Anda?",
        emptyDesc: "Begitu pelanggan memesan melalui WhatsApp, semua detailnya akan langsung muncul di sini.",
        addressLabel: "Alamat Pengiriman", customerLabel: "Pelanggan",
        confirmLabel: "✅ Konfirmasi Pesanan",
        confirmDesc: () => "🇮🇩 Pelanggan akan menerima WhatsApp: kurirnya segera tiba.",
        shippedLabel: "🚚 Dalam Pengiriman",
      };
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Receipt builder
// ─────────────────────────────────────────────────────────────────────────────

function buildReceiptHtml(
  order: Order,
  business: Business,
  vocab: OrderVocab,
  logoDataUrl?: string,
): string {
  const total = Number(order.total_amount).toLocaleString("id-ID");
  const date = new Date(order.created_at).toLocaleDateString("id-ID", {
    day: "2-digit", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit",
  });

  const logoSection = logoDataUrl
    ? `<img src="${logoDataUrl}" alt="${business.name}" style="height:72px;width:auto;object-fit:contain;display:block;margin:0 auto 10px;" />`
    : `<div style="width:72px;height:72px;background:#1B4332;border-radius:14px;display:flex;align-items:center;justify-content:center;margin:0 auto 10px;font-size:32px;font-weight:900;color:#C5A034;line-height:72px;text-align:center;">${business.name.charAt(0).toUpperCase()}</div>`;

  const itemRows = order.items
    .map(
      (item) => `
    <tr>
      <td style="padding:9px 6px;border-bottom:1px solid #F3F4F6;">
        <div style="font-weight:700;color:#111827;font-size:13px;">${item.product_name}</div>
        ${item.color || item.size ? `<div style="font-size:11px;color:#9CA3AF;">${[item.color && `🎨 ${item.color}`, item.size && `📏 ${item.size}`].filter(Boolean).join("  ")}</div>` : ""}
      </td>
      <td style="padding:9px 6px;border-bottom:1px solid #F3F4F6;text-align:center;color:#6B7280;font-size:13px;">×${item.quantity}</td>
      <td style="padding:9px 6px;border-bottom:1px solid #F3F4F6;text-align:right;font-weight:800;color:#1B4332;font-size:13px;">${Number(item.subtotal).toLocaleString("id-ID")}</td>
    </tr>`,
    )
    .join("");

  return `<!DOCTYPE html><html lang="id"><head><meta charset="UTF-8"/>
  <title>Struk ${order.order_number} — ${business.name}</title>
  <link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700&family=Outfit:wght@400;600;700;800;900&display=swap" rel="stylesheet">
  <style>*{margin:0;padding:0;box-sizing:border-box;}body{font-family:'Outfit',sans-serif;background:#F3F4F6;display:flex;justify-content:center;padding:24px 16px;}@media print{body{background:white;padding:0;}.no-print{display:none!important;}}.receipt{background:white;max-width:420px;width:100%;border-radius:20px;overflow:hidden;box-shadow:0 8px 40px rgba(0,0,0,0.12);}.header{background:linear-gradient(135deg,#1B4332,#2D6A4F);padding:28px 24px 24px;text-align:center;}.biz-name{font-family:'Playfair Display',serif;font-size:28px;color:white;margin-bottom:4px;}.body{padding:24px;}table{width:100%;border-collapse:collapse;margin-bottom:18px;}.total-bar{display:flex;justify-content:space-between;align-items:center;background:#FFF8E7;border:1px solid #F0D88A;border-radius:12px;padding:14px 16px;margin-bottom:20px;}.total-val{font-family:'Playfair Display',serif;font-size:24px;color:#C5A034;}hr{border:none;border-top:1px dashed #E5E7EB;margin:20px 0;}.footer{text-align:center;padding-bottom:4px;font-size:12px;color:#D1D5DB;}.print-btn{display:block;width:calc(100% - 48px);margin:0 24px 24px;background:#1B4332;color:white;border:none;padding:14px;border-radius:12px;font-size:15px;font-weight:700;cursor:pointer;}</style></head><body>
  <div class="receipt">
    <div class="header">${logoSection}<div class="biz-name">${business.name}</div></div>
    <div class="body">
      <div style="display:flex;justify-content:space-between;background:#F9FAFB;border-radius:10px;padding:12px 14px;margin-bottom:20px;">
        <div><div style="font-size:15px;font-weight:800;color:#1B4332;">#${order.order_number}</div><div style="font-size:11px;color:#9CA3AF;">${date}</div></div>
        <span style="padding:4px 12px;border-radius:100px;font-size:11px;font-weight:700;background:#ECFDF5;color:#065F46;">${STATUS_PRINT[order.status] ?? order.status}</span>
      </div>
      ${order.customer_name || order.customer_phone ? `<div style="margin-bottom:18px;background:#F9FAFB;border-radius:10px;padding:12px 14px;">${order.customer_name ? `<div style="font-weight:700;font-size:13px;margin-bottom:4px;">👤 ${order.customer_name}</div>` : ""}${order.customer_phone ? `<div style="font-size:13px;color:#6B7280;">📞 ${formatPhone(order.customer_phone)}</div>` : ""}${order.delivery_address ? `<div style="font-size:13px;color:#6B7280;margin-top:4px;">📍 ${order.delivery_address}</div>` : ""}</div>` : ""}
      <table><tbody>${itemRows}</tbody></table>
      ${Number(order.total_amount) > 0 ? `<div class="total-bar"><span style="font-weight:700;font-size:14px;">Total</span><span class="total-val">${total}</span></div>` : ""}
      <hr/><div class="footer">Didukung oleh <strong style="color:#C5A034;">Intara Sales AI</strong></div>
    </div>
    <button class="print-btn no-print" onclick="window.print()">🖨️ Cetak</button>
  </div></body></html>`;
}

function openReceipt(order: Order, business: Business, vocab: OrderVocab, logoDataUrl?: string) {
  const win = window.open("", "_blank", "width=540,height=860,scrollbars=yes");
  if (win) {
    win.document.write(buildReceiptHtml(order, business, vocab, logoDataUrl));
    win.document.close();
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// LogoUploader
// ─────────────────────────────────────────────────────────────────────────────

interface LogoUploaderProps {
  current?: string;
  onLogo: (url: string) => void;
}

function LogoUploader({ current, onLogo }: LogoUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      toast.error("Gambar terlalu besar (maks 2 MB)");
      return;
    }
    setUploading(true);
    const reader = new FileReader();
    reader.onload = (ev) => {
      onLogo(ev.target?.result as string);
      setUploading(false);
      toast.success("Logo tersimpan!");
    };
    reader.readAsDataURL(file);
  }

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
      <input ref={inputRef} type="file" accept="image/*" onChange={handleFile} style={{ display: "none" }} />
      {current && (
        <img
          src={current}
          alt="logo"
          style={{ height: 32, width: 32, borderRadius: 6, objectFit: "cover", border: `1px solid ${C.border}` }}
        />
      )}
      <button
        onClick={() => inputRef.current?.click()}
        disabled={uploading}
        style={{
          background: C.bg, border: `1px solid ${C.border}`, borderRadius: 8,
          padding: "6px 12px", fontSize: 12, fontWeight: 600, cursor: "pointer", color: C.muted,
          transition: "all 0.2s ease",
        }}
      >
        {uploading ? "..." : current ? "✏️ Ganti Logo" : "📷 Logo"}
      </button>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// PaymentProofModal
// ─────────────────────────────────────────────────────────────────────────────

function PaymentProofModal({ url, onClose }: { url: string; onClose: () => void }) {
  return (
    <div
      onClick={onClose}
      style={{
        position: "fixed", inset: 0, background: "rgba(0,0,0,0.85)", zIndex: 2000,
        display: "flex", alignItems: "center", justifyContent: "center", padding: 20,
        animation: "fadeIn 0.2s ease",
      }}
    >
      <style>{`@keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }`}</style>
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: C.white, borderRadius: 20, overflow: "hidden", maxWidth: 520, width: "100%",
          boxShadow: "0 20px 60px rgba(0,0,0,0.5)",
          animation: "slideUp 0.3s ease",
        }}
      >
        <style>{`@keyframes slideUp { from { transform: translateY(20px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }`}</style>
        <div
          style={{
            padding: "16px 20px", borderBottom: `1px solid ${C.border}`,
            display: "flex", justifyContent: "space-between", alignItems: "center", background: C.blueLight,
          }}
        >
          <span style={{ fontWeight: 800, fontSize: 15, color: C.blue }}>
            📷 Bukti Pembayaran dari Pelanggan
          </span>
          <button
            onClick={onClose}
            style={{
              background: C.border, border: "none", borderRadius: "50%",
              width: 30, height: 30, cursor: "pointer", fontSize: 16, color: C.muted,
              transition: "all 0.2s ease",
            }}
          >
            ✕
          </button>
        </div>
        <div style={{ padding: 20 }}>
          <img
            src={url}
            alt="Bukti Pembayaran"
            style={{ width: "100%", borderRadius: 12, objectFit: "contain", maxHeight: 500, display: "block" }}
            onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
          />
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: "block", marginTop: 12, textAlign: "center", padding: "10px",
              background: C.green, color: C.white, borderRadius: 10, fontWeight: 700,
              fontSize: 13, textDecoration: "none", transition: "all 0.2s ease",
            }}
          >
            🔗 Buka di Tab Baru
          </a>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// TrackingModal (Enhanced with better courier options)
// ─────────────────────────────────────────────────────────────────────────────

interface TrackingModalProps {
  onClose: () => void;
  onSave: (provider: string, trackingNumber: string) => Promise<void>;
}

function TrackingModal({ onClose, onSave }: TrackingModalProps) {
  const [provider, setProvider] = useState("jne");
  const [trackingNumber, setTrackingNumber] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!trackingNumber.trim()) {
      toast.error("Masukkan nomor tracking");
      return;
    }
    setSaving(true);
    try {
      await onSave(provider, trackingNumber.trim());
      toast.success("✅ Tracking berhasil disimpan! WhatsApp terkirim ke pelanggan.");
      onClose();
    } catch (err: any) {
      toast.error(err?.response?.data?.detail ?? "Gagal menyimpan tracking");
    } finally {
      setSaving(false);
    }
  }

  const inputStyle: React.CSSProperties = {
    width: "100%", padding: "12px 14px", borderRadius: 10,
    border: `1.5px solid ${C.border}`, fontSize: 14, outline: "none", boxSizing: "border-box",
    transition: "all 0.2s ease",
  };
  const labelStyle: React.CSSProperties = {
    display: "block", fontSize: 12, fontWeight: 700, color: C.muted,
    textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 6,
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: "fixed", inset: 0, background: "rgba(0,0,0,0.55)", zIndex: 2000,
        display: "flex", alignItems: "center", justifyContent: "center", padding: 20,
        animation: "fadeIn 0.2s ease",
      }}
    >
      <style>{`@keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }`}</style>
      <div
        onClick={(e) => e.stopPropagation()}
        style={{ background: C.white, borderRadius: 24, width: "100%", maxWidth: 480, boxShadow: "0 20px 60px rgba(0,0,0,0.25)", animation: "slideUp 0.3s ease" }}
      >
        <style>{`@keyframes slideUp { from { transform: translateY(20px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }`}</style>
        {/* Header */}
        <div
          style={{
            padding: "22px 28px 18px", borderBottom: `1px solid ${C.border}`, background: C.greenLight,
            borderRadius: "24px 24px 0 0", display: "flex", justifyContent: "space-between", alignItems: "center",
          }}
        >
          <div>
            <p style={{ fontSize: 11, color: C.green, fontWeight: 700, textTransform: "uppercase", letterSpacing: 1, margin: 0 }}>
              Pengiriman
            </p>
            <h2 style={{ fontSize: 20, fontWeight: 900, color: C.green, margin: "4px 0 0" }}>
              🚚 Masukkan Tracking
            </h2>
          </div>
          <button
            onClick={onClose}
            style={{ background: C.border, border: "none", borderRadius: "50%", width: 34, height: 34, cursor: "pointer", fontSize: 16, color: C.muted, transition: "all 0.2s ease" }}
          >
            ✕
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} style={{ padding: 28, display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ background: C.greenLight, border: `1px solid ${C.greenBorder}`, borderRadius: 12, padding: "12px 16px" }}>
            <p style={{ fontSize: 13, color: C.green, margin: 0, lineHeight: 1.6 }}>
              📍 Pesanan akan dikirim melalui kurir pilihan Anda. Pelanggan akan menerima link tracking via WhatsApp.
            </p>
          </div>

          <div>
            <label style={labelStyle}>Pilih Kurir Pengiriman *</label>
            <select value={provider} onChange={(e) => setProvider(e.target.value)} style={{ ...inputStyle, background: C.white }}>
              {COURIER_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label style={labelStyle}>Nomor Tracking *</label>
            <input
              autoFocus
              value={trackingNumber}
              onChange={(e) => setTrackingNumber(e.target.value)}
              placeholder="Masukkan nomor tracking dari kurir"
              style={inputStyle}
              required
            />
            <p style={{ fontSize: 11, color: C.muted, marginTop: 4 }}>Contoh: ABC123XYZ123</p>
          </div>

          <div style={{ display: "flex", gap: 12 }}>
            <button
              type="button"
              onClick={onClose}
              style={{
                flex: 1, padding: 14, borderRadius: 12, background: C.white,
                border: `2px solid ${C.border}`, fontWeight: 700, cursor: "pointer", fontSize: 14, color: C.muted,
                transition: "all 0.2s ease",
              }}
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              style={{
                flex: 1, padding: 14, borderRadius: 12,
                background: saving ? "#9CA3AF" : C.green,
                color: C.white, border: "none", fontWeight: 900,
                cursor: saving ? "not-allowed" : "pointer", fontSize: 15,
                transition: "all 0.2s ease",
              }}
            >
              {saving ? "Menyimpan…" : "🚀 Kirim Tracking"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// DP Payment Section (NEW - IMPROVEMENT #2)
// ─────────────────────────────────────────────────────────────────────────────

interface DPPaymentSectionProps {
  order: Order;
  onMarkDPPaid: (id: string) => Promise<void>;
  markingPaid: string | null;
  showProofSection: boolean;
}

function DPPaymentSection({ order, onMarkDPPaid, markingPaid, showProofSection }: DPPaymentSectionProps) {
  const [showDPProofModal, setShowDPProofModal] = useState(false);
  const [imgError, setImgError] = useState(false);

  const hasProof = !!order.dp_screenshot_url;
  const proofNeedsAction = hasProof && !isDPPaid(order);
  const remainingBalance = order.remaining_balance ? Number(order.remaining_balance) : 0;
  const dpAmount = order.dp_amount ? Number(order.dp_amount) : 0;
  const progressPercent = dpAmount > 0 ? ((dpAmount / (dpAmount + remainingBalance)) * 100) : 0;

  return (
    <>
      {showDPProofModal && order.dp_screenshot_url && (
        <PaymentProofModal url={order.dp_screenshot_url} onClose={() => setShowDPProofModal(false)} />
      )}

      <div
        style={{
          border: `2px solid ${C.purpleBorder}`,
          borderRadius: 16, overflow: "hidden",
          background: C.purpleLight,
        }}
      >
        {/* DP Header */}
        <div
          style={{
            padding: "12px 16px", background: C.purple,
            display: "flex", alignItems: "center", gap: 8,
          }}
        >
          <span style={{ fontSize: 18 }}>💜</span>
          <div style={{ flex: 1 }}>
            <p style={{ margin: 0, fontWeight: 800, color: "white", fontSize: 13 }}>
              Down Payment (DP)
            </p>
            <p style={{ margin: 0, fontSize: 11, color: "rgba(255,255,255,0.8)" }}>
              Pembayaran Bertahap
            </p>
          </div>
          {isDPPaid(order) ? (
            <span style={{ background: "rgba(255,255,255,0.3)", color: "white", fontSize: 10, fontWeight: 800, padding: "3px 8px", borderRadius: 100 }}>
              ✅ DP TERIMA
            </span>
          ) : proofNeedsAction ? (
            <span style={{ background: "#FCD34D", color: "#92400E", fontSize: 10, fontWeight: 800, padding: "3px 8px", borderRadius: 100, whiteSpace: "nowrap" }}>
              PERLU KONFIRMASI
            </span>
          ) : (
            <span style={{ background: "rgba(255,255,255,0.25)", color: "white", fontSize: 10, fontWeight: 800, padding: "3px 8px", borderRadius: 100 }}>
              ⏳ MENUNGGU
            </span>
          )}
        </div>

        {/* DP Amount & Progress Bar */}
        <div style={{ padding: "16px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10 }}>
            <div>
              <p style={{ fontSize: 10, color: C.muted, fontWeight: 700, margin: "0 0 4px" }}>JUMLAH DP</p>
              <p style={{ fontSize: 18, fontWeight: 900, color: C.purple, margin: 0 }}>
                {dpAmount.toLocaleString("id-ID")}
              </p>
            </div>
            <div style={{ textAlign: "right" }}>
              <p style={{ fontSize: 10, color: C.muted, fontWeight: 700, margin: "0 0 4px" }}>SISA PEMBAYARAN</p>
              <p style={{ fontSize: 18, fontWeight: 900, color: C.amber, margin: 0 }}>
                {remainingBalance.toLocaleString("id-ID")}
              </p>
            </div>
          </div>

          {/* Progress Bar */}
          <div style={{ width: "100%", height: 10, background: "rgba(255,255,255,0.5)", borderRadius: 100, overflow: "hidden", marginBottom: 8 }}>
            <div
              style={{
                height: "100%", background: `linear-gradient(90deg, ${C.purple}, #A78BFA)`,
                width: `${progressPercent}%`, transition: "width 0.3s ease",
              }}
            />
          </div>
          <p style={{ fontSize: 11, color: C.muted, margin: 0, textAlign: "center", fontWeight: 600 }}>
            {Math.round(progressPercent)}% Terbayar
          </p>

          {/* Due Date */}
          {order.full_payment_due_at && (
            <div style={{ marginTop: 12, padding: "8px 12px", background: "rgba(255,255,255,0.6)", borderRadius: 8 }}>
              <p style={{ fontSize: 11, color: C.muted, margin: "0 0 4px", fontWeight: 700 }}>JATUH TEMPO PEMBAYARAN PENUH</p>
              <p style={{ fontSize: 13, color: C.purple, margin: 0, fontWeight: 800 }}>
                {new Date(order.full_payment_due_at).toLocaleDateString("id-ID", { day: "2-digit", month: "long", year: "numeric" })}
              </p>
            </div>
          )}
        </div>

        {/* DP Proof (if exists) */}
        {showProofSection && hasProof && (
          <div style={{ padding: "0 16px 16px" }}>
            <p style={{ fontSize: 11, fontWeight: 700, color: C.muted, textTransform: "uppercase", letterSpacing: 1, marginBottom: 8 }}>
              Bukti DP
            </p>
            {!imgError ? (
              <div style={{ cursor: "pointer" }} onClick={() => setShowDPProofModal(true)}>
                <img
                  src={order.dp_screenshot_url!}
                  alt="Bukti DP"
                  style={{ width: "100%", maxHeight: 180, objectFit: "cover", borderRadius: 10, display: "block", border: `1px solid ${C.purpleBorder}` }}
                  onError={() => setImgError(true)}
                />
                <p style={{ textAlign: "center", fontSize: 12, color: C.purple, fontWeight: 700, marginTop: 8 }}>
                  🔍 Klik untuk lihat penuh
                </p>
              </div>
            ) : (
              <div
                style={{
                  background: "rgba(124, 58, 237, 0.1)", borderRadius: 10,
                  padding: "20px 16px", textAlign: "center",
                  border: `1px dashed ${C.purpleBorder}`,
                }}
              >
                <div style={{ fontSize: 40, marginBottom: 8 }}>🖼️</div>
                <p style={{ fontSize: 13, fontWeight: 700, color: C.purple, margin: "0 0 4px" }}>
                  Bukti DP tersedia
                </p>
              </div>
            )}

            {/* DP Proof Actions */}
            <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
              <button
                onClick={() => setShowDPProofModal(true)}
                style={{
                  flex: 1, padding: "10px", background: C.white,
                  color: C.purple,
                  border: `1px solid ${C.purpleBorder}`,
                  borderRadius: 10, fontWeight: 700, fontSize: 13, cursor: "pointer",
                  transition: "all 0.2s ease",
                }}
              >
                🔍 Lihat Bukti
              </button>
              {proofNeedsAction && (
                <button
                  onClick={() => onMarkDPPaid(order.id)}
                  disabled={markingPaid === order.id}
                  style={{
                    flex: 1, padding: "10px",
                    background: markingPaid === order.id ? "#9CA3AF" : C.purple,
                    color: C.white, border: "none", borderRadius: 10, fontWeight: 800,
                    fontSize: 13, cursor: markingPaid === order.id ? "not-allowed" : "pointer",
                    transition: "all 0.2s ease",
                  }}
                >
                  {markingPaid === order.id ? "..." : "💳 Konfirmasi DP"}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// DetailPanel (Enhanced with DP support)
// ─────────────────────────────────────────────────────────────────────────────

interface DetailPanelProps {
  order: Order;
  business: Business | null;
  vocab: OrderVocab;
  logoDataUrl?: string;
  showProofSection: boolean;
  markingPaid: string | null;
  confirming: string | null;
  updating: string | null;
  onClose: () => void;
  onMarkPaid: (id: string) => Promise<void>;
  onConfirm: (id: string) => Promise<void>;
  onStatusChange: (id: string, status: string) => Promise<void>;
  onSaveTracking: (orderId: string, provider: string, trackingNumber: string) => Promise<void>;
}

function DetailPanel({
  order, business, vocab, logoDataUrl, showProofSection,
  markingPaid, confirming, updating,
  onClose, onMarkPaid, onConfirm, onStatusChange, onSaveTracking,
}: DetailPanelProps) {
  const [showProofModal, setShowProofModal] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [showTrackingModal, setShowTrackingModal] = useState(false);

  const paid = isPaid(order);
  const dpFlow = isDPFlow(order);
  const dpPaid = isDPPaid(order);
  const canConfirm = order.status === "pending_payment" || order.status === "paid" || order.status === "dp_paid";
  const showFulfillmentDropdown = ["processing", "shipped", "delivered", "cancelled"].includes(order.status);
  const ff = FULFILLMENT_STATUS[order.status] ?? FULFILLMENT_STATUS.pending_payment;

  // Vocab-aware "shipped" label override
  const ffLabelOverride: Record<string, string> = { shipped: vocab.shippedLabel };
  const ffLabel = ffLabelOverride[order.status] ?? ff.label;

  const hasProof = !!order.payment_screenshot_url;
  const proofNeedsAction = hasProof && !paid;

  return (
    <>
      {showProofModal && order.payment_screenshot_url && (
        <PaymentProofModal url={order.payment_screenshot_url} onClose={() => setShowProofModal(false)} />
      )}
      {showTrackingModal && (
        <TrackingModal
          onClose={() => setShowTrackingModal(false)}
          onSave={(provider, number) => onSaveTracking(order.id, provider, number)}
        />
      )}

      <div
        style={{
          width: 400, flexShrink: 0, background: C.white, border: `1px solid ${C.border}`,
          borderRadius: 20, boxShadow: "0 8px 32px rgba(0,0,0,0.08)", position: "sticky", top: 20,
          display: "flex", flexDirection: "column", overflow: "hidden", maxHeight: "calc(100vh - 40px)",
          animation: "slideInRight 0.3s ease",
        }}
      >
        <style>{`@keyframes slideInRight { from { transform: translateX(20px); opacity: 0; } to { transform: translateX(0); opacity: 1; } }`}</style>
        
        {/* ── Header ── */}
        <div
          style={{
            padding: "20px 24px", borderBottom: `1px solid ${C.border}`,
            display: "flex", justifyContent: "space-between", alignItems: "center",
            background: C.goldLight, flexShrink: 0,
          }}
        >
          <div>
            <p style={{ fontSize: 11, color: C.muted, fontWeight: 700, textTransform: "uppercase", letterSpacing: 1 }}>
              {vocab.itemLabel}
            </p>
            <h3 style={{ fontSize: 18, fontWeight: 900, color: C.green, marginTop: 2 }}>
              #{order.order_number}
            </h3>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            {business && (
              <button
                onClick={() => openReceipt(order, business, vocab, logoDataUrl)}
                style={{
                  background: C.gold, color: C.white, border: "none", borderRadius: 8,
                  padding: "7px 13px", cursor: "pointer", fontSize: 13, fontWeight: 700,
                  transition: "all 0.2s ease",
                }}
              >
                🖨️ Struk
              </button>
            )}
            <button
              onClick={onClose}
              style={{
                background: C.border, border: "none", borderRadius: "50%", width: 32, height: 32,
                cursor: "pointer", color: C.muted, fontSize: 16, display: "flex", alignItems: "center", justifyContent: "center",
                transition: "all 0.2s ease",
              }}
            >
              ✕
            </button>
          </div>
        </div>

        {/* Promotion badge */}
        {order.promotion && (
          <div
            style={{
              margin: "8px 16px 0", display: "inline-flex", alignItems: "center", gap: 6,
              background: C.goldLight, border: `1px solid ${C.goldBorder}`, borderRadius: 100,
              padding: "3px 10px", alignSelf: "flex-start",
            }}
          >
            <span style={{ fontSize: 11, fontWeight: 800, color: "#92400E" }}>
              🏷️ Promo: -{Number(order.promotion_discount).toLocaleString("id-ID")}
            </span>
          </div>
        )}

        {/* ── Scrollable body ── */}
        <div style={{ padding: 24, overflowY: "auto", flex: 1, display: "flex", flexDirection: "column", gap: 20 }}>

          {/* DP Payment Section (NEW) */}
          {dpFlow && (
            <DPPaymentSection
              order={order}
              onMarkDPPaid={onMarkPaid}
              markingPaid={markingPaid}
              showProofSection={showProofSection}
            />
          )}

          {/* Payment proof — only when business takes payment in chat */}
          {showProofSection && hasProof && !dpFlow && (
            <div
              style={{
                border: `2px solid ${proofNeedsAction ? C.blueBorder : C.greenBorder}`,
                borderRadius: 16, overflow: "hidden",
                background: proofNeedsAction ? C.blueLight : C.greenLight,
              }}
            >
              {/* Proof header */}
              <div
                style={{
                  padding: "12px 16px", background: proofNeedsAction ? C.blue : C.green,
                  display: "flex", alignItems: "center", gap: 8,
                }}
              >
                <span style={{ fontSize: 18 }}>📷</span>
                <div style={{ flex: 1 }}>
                  <p style={{ margin: 0, fontWeight: 800, color: "white", fontSize: 13 }}>
                    Bukti Pembayaran Diterima
                  </p>
                  <p style={{ margin: 0, fontSize: 11, color: "rgba(255,255,255,0.8)" }}>
                    Dikirim pelanggan via WhatsApp
                  </p>
                </div>
                {proofNeedsAction ? (
                  <span style={{ background: C.amber, color: "#92400E", fontSize: 10, fontWeight: 800, padding: "3px 8px", borderRadius: 100, whiteSpace: "nowrap" }}>
                    PERLU KONFIRMASI
                  </span>
                ) : (
                  <span style={{ background: "rgba(255,255,255,0.25)", color: "white", fontSize: 10, fontWeight: 800, padding: "3px 8px", borderRadius: 100 }}>
                    ✅ LUNAS
                  </span>
                )}
              </div>

              {/* Proof thumbnail */}
              <div style={{ padding: 12 }}>
                {!imgError ? (
                  <div style={{ cursor: "pointer" }} onClick={() => setShowProofModal(true)}>
                    <img
                      src={order.payment_screenshot_url!}
                      alt="Bukti Transfer"
                      style={{ width: "100%", maxHeight: 220, objectFit: "cover", borderRadius: 10, display: "block", border: `1px solid ${proofNeedsAction ? C.blueBorder : C.greenBorder}` }}
                      onError={() => setImgError(true)}
                    />
                    <p style={{ textAlign: "center", fontSize: 12, color: proofNeedsAction ? C.blue : C.green, fontWeight: 700, marginTop: 8 }}>
                      🔍 Klik untuk lihat penuh
                    </p>
                  </div>
                ) : (
                  <div
                    style={{
                      background: proofNeedsAction ? C.blueLight : C.greenLight, borderRadius: 10,
                      padding: "20px 16px", textAlign: "center",
                      border: `1px dashed ${proofNeedsAction ? C.blueBorder : C.greenBorder}`,
                    }}
                  >
                    <div style={{ fontSize: 40, marginBottom: 8 }}>🖼️</div>
                    <p style={{ fontSize: 13, fontWeight: 700, color: proofNeedsAction ? C.blue : C.green, margin: "0 0 4px" }}>
                      Bukti pembayaran tersedia
                    </p>
                    <p style={{ fontSize: 11, color: proofNeedsAction ? C.blue : C.green, margin: 0 }}>
                      Klik tombol di bawah untuk membuka gambar
                    </p>
                  </div>
                )}
              </div>

              {/* Proof actions */}
              <div style={{ padding: "0 12px 12px", display: "flex", gap: 8 }}>
                <button
                  onClick={() => setShowProofModal(true)}
                  style={{
                    flex: 1, padding: "10px", background: C.white,
                    color: proofNeedsAction ? C.blue : C.green,
                    border: `1px solid ${proofNeedsAction ? C.blueBorder : C.greenBorder}`,
                    borderRadius: 10, fontWeight: 700, fontSize: 13, cursor: "pointer",
                    transition: "all 0.2s ease",
                  }}
                >
                  🔍 Lihat Bukti
                </button>
                {proofNeedsAction && (
                  <button
                    onClick={() => onMarkPaid(order.id)}
                    disabled={markingPaid === order.id}
                    style={{
                      flex: 1, padding: "10px",
                      background: markingPaid === order.id ? "#9CA3AF" : C.green,
                      color: C.white, border: "none", borderRadius: 10, fontWeight: 800,
                      fontSize: 13, cursor: markingPaid === order.id ? "not-allowed" : "pointer",
                      transition: "all 0.2s ease",
                    }}
                  >
                    {markingPaid === order.id ? "..." : "💳 Konfirmasi Bayar"}
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Status grid */}
          <div>
            <p style={{ fontSize: 11, fontWeight: 700, color: C.muted, textTransform: "uppercase", letterSpacing: 1, marginBottom: 10 }}>
              Status
            </p>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <div
                style={{
                  background: paid ? C.greenLight : C.amberLight,
                  border: `1px solid ${paid ? C.greenBorder : C.amberBorder}`,
                  borderRadius: 12, padding: 14,
                }}
              >
                <p style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: 1, color: C.muted, marginBottom: 8 }}>
                  Pembayaran
                </p>
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <span style={{ fontSize: 20 }}>{paid ? "💳" : dpPaid ? "💜" : "⏳"}</span>
                  <span style={{ fontSize: 13, fontWeight: 800, color: paid ? C.green : dpPaid ? C.purple : C.amber }}>
                    {paid ? "Lunas" : dpPaid ? "DP Ok" : "Belum"}
                  </span>
                </div>
              </div>
              <div style={{ background: ff.bg, border: `1px solid ${ff.border}`, borderRadius: 12, padding: 14 }}>
                <p style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: 1, color: C.muted, marginBottom: 8 }}>
                  Status
                </p>
                <span style={{ fontSize: 13, fontWeight: 800, color: ff.color }}>{ffLabel}</span>
              </div>
            </div>
          </div>

          {/* Customer info */}
          <div style={{ background: C.bg, borderRadius: 14, padding: 16 }}>
            <p style={{ fontSize: 11, fontWeight: 700, color: C.muted, textTransform: "uppercase", letterSpacing: 1, marginBottom: 10 }}>
              {vocab.customerLabel}
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {order.customer_name && (
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span>👤</span>
                  <span style={{ fontSize: 14, fontWeight: 700, color: C.text }}>{order.customer_name}</span>
                </div>
              )}
              {order.customer_phone && (
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span>📞</span>
                  <a
                    href={`https://wa.me/${formatPhone(order.customer_phone).replace(/[^0-9]/g, "")}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ fontSize: 14, color: C.gold, fontWeight: 700, textDecoration: "none" }}
                  >
                    {formatPhone(order.customer_phone)}
                  </a>
                </div>
              )}
              {order.delivery_address && (
                <div style={{ display: "flex", alignItems: "flex-start", gap: 8 }}>
                  <span style={{ marginTop: 1 }}>📍</span>
                  <div>
                    <span style={{ fontSize: 10, color: C.muted, display: "block", marginBottom: 2 }}>
                      {vocab.addressLabel}
                    </span>
                    <span style={{ fontSize: 13, color: C.text }}>{order.delivery_address}</span>
                  </div>
                </div>
              )}
              {!order.customer_name && !order.customer_phone && !order.delivery_address && (
                <p style={{ fontSize: 13, color: C.muted, fontStyle: "italic" }}>Informasi tidak tersedia</p>
              )}
            </div>
          </div>

          {/* Order items */}
          <div>
            <p style={{ fontSize: 11, fontWeight: 700, color: C.muted, textTransform: "uppercase", letterSpacing: 1, marginBottom: 10 }}>
              Detail
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {order.items.map((item) => (
                <div
                  key={item.id}
                  style={{ background: C.bg, borderRadius: 12, padding: "12px 14px", border: `1px solid ${C.border}` }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                    <div style={{ flex: 1 }}>
                      <p style={{ fontSize: 14, fontWeight: 700, color: C.text, marginBottom: 4 }}>
                        {item.product_name}{" "}
                        <span style={{ color: C.muted, fontWeight: 500 }}>×{item.quantity}</span>
                      </p>
                      {(item.color || item.size) && (
                        <div style={{ display: "flex", gap: 6 }}>
                          {item.color && (
                            <span style={{ fontSize: 11, fontWeight: 600, padding: "2px 8px", borderRadius: 100, background: "#F3F4F6", color: C.muted }}>
                              🎨 {item.color}
                            </span>
                          )}
                          {item.size && (
                            <span style={{ fontSize: 11, fontWeight: 600, padding: "2px 8px", borderRadius: 100, background: "#F3F4F6", color: C.muted }}>
                              📏 {item.size}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                    {Number(item.subtotal) > 0 && (
                      <p style={{ fontSize: 14, fontWeight: 800, color: C.green, marginLeft: 8 }}>
                        {Number(item.subtotal).toLocaleString("id-ID")}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
            {Number(order.total_amount) > 0 && (
              <div
                style={{
                  marginTop: 12, padding: "12px 14px", background: C.goldLight, borderRadius: 12,
                  border: `1px solid ${C.goldBorder}`, display: "flex", justifyContent: "space-between", alignItems: "center",
                }}
              >
                <span style={{ fontWeight: 700, color: C.text }}>Total</span>
                <span style={{ fontSize: 20, fontWeight: 900, color: C.gold }}>
                  {Number(order.total_amount).toLocaleString("id-ID")}
                </span>
              </div>
            )}
          </div>

          {/* No proof yet — manual pay button */}
          {showProofSection && !hasProof && !dpFlow && (
            <div style={{ background: C.amberLight, border: `1px solid ${C.amberBorder}`, borderRadius: 14, padding: 16 }}>
              <p style={{ fontSize: 11, fontWeight: 700, color: C.muted, textTransform: "uppercase", letterSpacing: 1, marginBottom: 10 }}>
                Bukti Pembayaran
              </p>
              <p style={{ fontSize: 13, color: "#92400E", marginBottom: 12, lineHeight: 1.5 }}>
                Belum ada bukti pembayaran. Pelanggan bisa kirim screenshot transfer via WhatsApp — akan muncul otomatis di sini.
              </p>
              {!paid && Number(order.total_amount) > 0 && (
                <button
                  onClick={() => onMarkPaid(order.id)}
                  disabled={markingPaid === order.id}
                  style={{
                    width: "100%", padding: "11px", borderRadius: 10,
                    background: markingPaid === order.id ? "#9CA3AF" : C.amber,
                    color: C.white, border: "none", fontWeight: 700, fontSize: 13,
                    cursor: markingPaid === order.id ? "not-allowed" : "pointer",
                    transition: "all 0.2s ease",
                  }}
                >
                  {markingPaid === order.id ? "Memproses..." : "💳 Tandai Dibayar Manual"}
                </button>
              )}
            </div>
          )}

          {/* Confirm order */}
          {canConfirm && (
            <div style={{ background: C.greenLight, border: `1px solid ${C.greenBorder}`, borderRadius: 14, padding: 16 }}>
              <p style={{ fontSize: 12, color: C.green, marginBottom: 4, fontWeight: 700 }}>
                {vocab.confirmLabel}
              </p>
              <p style={{ fontSize: 12, color: C.green, marginBottom: 12, lineHeight: 1.5 }}>
                {vocab.confirmDesc(order.customer_language ?? "indonesian")}
              </p>
              <button
                onClick={() => onConfirm(order.id)}
                disabled={confirming === order.id}
                style={{
                  width: "100%", padding: "14px", borderRadius: 12,
                  background: confirming === order.id ? "#9CA3AF" : C.green,
                  color: C.white, border: "none", fontWeight: 900, fontSize: 15,
                  cursor: confirming === order.id ? "not-allowed" : "pointer",
                  boxShadow: "0 4px 14px rgba(27,67,50,0.3)", transition: "all 0.2s",
                }}
              >
                {confirming === order.id ? "Mengirim..." : vocab.confirmLabel}
              </button>
              <p style={{ fontSize: 11, color: C.muted, textAlign: "center", marginTop: 8 }}>
                Mengirim WhatsApp otomatis ke pelanggan
              </p>
            </div>
          )}

          {/* Tracking input prompt */}
          {order.status === "processing" && !order.tracking_provider && (
            <div style={{ background: C.goldLight, border: `1px solid ${C.goldBorder}`, borderRadius: 14, padding: 16 }}>
              <p style={{ fontSize: 12, fontWeight: 700, color: C.text, marginBottom: 12 }}>
                📦 Masukkan Tracking Pengiriman
              </p>
              <button
                onClick={() => setShowTrackingModal(true)}
                style={{
                  width: "100%", padding: "12px", borderRadius: 10,
                  background: C.gold, color: C.white, border: "none", fontWeight: 800, fontSize: 14, cursor: "pointer",
                  transition: "all 0.2s ease",
                }}
              >
                🚚 Input Tracking Kurir
              </button>
            </div>
          )}

          {/* Tracking info */}
          {order.tracking_provider && (
            <div style={{ background: C.greenLight, border: `1px solid ${C.greenBorder}`, borderRadius: 14, padding: 16 }}>
              <p style={{ fontSize: 11, fontWeight: 700, color: C.muted, textTransform: "uppercase", letterSpacing: 1, marginBottom: 8 }}>
                Tracking
              </p>
              <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 8 }}>
                <span style={{ fontSize: 20 }}>📍</span>
                <div>
                  <p style={{ fontSize: 13, fontWeight: 700, color: C.text, margin: 0 }}>
                    {courierName(order.tracking_provider)}
                  </p>
                  <p style={{ fontSize: 12, color: C.muted, margin: 0 }}>{order.tracking_number}</p>
                </div>
              </div>
              <p style={{ fontSize: 12, color: C.green, fontWeight: 700, margin: 0 }}>
                ✅ Link tracking sudah dikirim ke pelanggan via WhatsApp
              </p>
            </div>
          )}

          {/* Fulfillment dropdown */}
          {showFulfillmentDropdown && (
            <div>
              <label
                style={{
                  display: "block", fontSize: 11, fontWeight: 700, color: C.muted,
                  textTransform: "uppercase", letterSpacing: 1, marginBottom: 8,
                }}
              >
                Status Pemenuhan
              </label>
              <select
                value={order.status}
                disabled={updating === order.id}
                onChange={(e) => onStatusChange(order.id, e.target.value)}
                style={{
                  width: "100%", padding: "11px 14px", borderRadius: 10, border: `1px solid ${C.border}`,
                  background: C.white, fontSize: 14, cursor: "pointer", outline: "none", color: C.text, fontWeight: 600,
                  transition: "all 0.2s ease",
                }}
              >
                {FULFILLMENT_OPTIONS.map((v) => (
                  <option key={v} value={v}>
                    {v === "shipped" ? vocab.shippedLabel : FULFILLMENT_STATUS[v]?.label ?? v}
                  </option>
                ))}
              </select>
            </div>
          )}

          <p style={{ fontSize: 12, color: C.muted, textAlign: "center" }}>
            Dibuat{" "}
            {new Date(order.created_at).toLocaleDateString("id-ID", {
              day: "2-digit", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit",
            })}
          </p>
        </div>
      </div>
    </>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Main page
// ─────────────────────────────────────────────────────────────────────────────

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
  const proofEnabled = business ? businessTakesPaymentInChat(business) : false;

  // ── Data fetching ──────────────────────────────────────────────────────────

  function loadOrders() {
    ordersApi
      .list()
      .then((res) => setOrders(res.data))
      .catch(() => toast.error("Tidak dapat memuat data."))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    const saved = localStorage.getItem(logoStorageKey(bizId));
    if (saved) setLogoDataUrl(saved);

    authApi.me().then((res) => {
      setBusiness(res.data);
      const serverLogo: string | undefined = res.data?.logo_url;
      if (serverLogo && !saved) {
        setLogoDataUrl(serverLogo);
        localStorage.setItem(logoStorageKey(bizId), serverLogo);
      }
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  usePolling(loadOrders, 10_000);

  // ── Handlers ──────────────────────────────────────────────────────────────

  function handleLogo(url: string) {
    setLogoDataUrl(url);
    localStorage.setItem(logoStorageKey(bizId), url);
  }

  async function handleMarkPaid(id: string) {
    setMarkingPaid(id);
    try {
      const res = await ordersApi.markPaid(id);
      const updated: Order = res.data;
      toast.success("💳 Pembayaran dikonfirmasi!");
      setOrders((prev) => prev.map((o) => (o.id === id ? updated : o)));
      setSelected(updated);
    } catch {
      toast.error("Terjadi kesalahan.");
    } finally {
      setMarkingPaid(null);
    }
  }

  async function confirmOrder(id: string) {
    setConfirming(id);
    try {
      const res = await ordersApi.confirmOrder(id);
      const updated: Order = res.data;
      toast.success("✅ Dikonfirmasi! WhatsApp terkirim.");
      setOrders((prev) => prev.map((o) => (o.id === id ? updated : o)));
      setSelected(updated);
    } catch {
      toast.error("Terjadi kesalahan saat konfirmasi.");
    } finally {
      setConfirming(null);
    }
  }

  async function updateStatus(id: string, status: string) {
    setUpdating(id);
    try {
      await ordersApi.updateStatus(id, status);
      toast.success("Status diperbarui");
      setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, status: status as OrderStatus } : o)));
      setSelected((prev) => (prev?.id === id ? { ...prev, status: status as OrderStatus } : prev));
    } catch {
      toast.error("Terjadi kesalahan.");
    } finally {
      setUpdating(null);
    }
  }

  async function updateTracking(orderId: string, provider: string, trackingNumber: string) {
    const res = await ordersApi.updateTracking(orderId, provider, trackingNumber);
    const updated: Order = res.data;
    setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)));
    setSelected(updated);
  }

  // ── Derived data ───────────────────────────────────────────────────────────

  const q = search.trim().toLowerCase();
  function matchesSearch(o: Order) {
    if (!q) return true;
    return (
      o.order_number.toLowerCase().includes(q) ||
      (o.customer_name ?? "").toLowerCase().includes(q) ||
      (o.customer_phone ?? "").toLowerCase().includes(q) ||
      (o.delivery_address ?? "").toLowerCase().includes(q) ||
      o.items.some((i) => i.product_name.toLowerCase().includes(q))
    );
  }

  const unpaidCount = orders.filter((o) => !isPaid(o)).length;
  const proofCount  = orders.filter((o) => o.payment_screenshot_url && !isPaid(o)).length;
  const dpPendingCount = orders.filter((o) => isDPFlow(o) && !isDPPaid(o)).length;

  const statusFiltered =
    filter === "all"    ? orders :
    filter === "unpaid" ? orders.filter((o) => !isPaid(o)) :
    filter === "dp"     ? orders.filter((o) => isDPFlow(o) && !isDPPaid(o)) :
    filter === "proof"  ? orders.filter((o) => !!o.payment_screenshot_url && !isPaid(o)) :
                          orders.filter((o) => o.status === filter);

  const filteredOrders = statusFiltered.filter(matchesSearch);

  const TABS = [
    { key: "all",        label: "Semua",            count: orders.length },
    { key: "unpaid",     label: "⏳ Belum Dibayar", count: unpaidCount },
    ...(dpPendingCount > 0 ? [{ key: "dp", label: "💜 Menunggu DP", count: dpPendingCount }] : []),
    ...(proofEnabled ? [{ key: "proof", label: "📷 Ada Bukti", count: proofCount }] : []),
    { key: "processing", label: "🔧 Diproses",      count: orders.filter((o) => o.status === "processing").length },
    { key: "delivered",  label: "✅ Selesai",       count: orders.filter((o) => o.status === "delivered").length },
  ];

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div style={{ maxWidth: 1280, margin: "0 auto", padding: "24px 20px" }}>
      {quickProof && <PaymentProofModal url={quickProof} onClose={() => setQuickProof(null)} />}

      <style>{`
        * { transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease; }
        .order-row { transition: background 0.15s ease; cursor: pointer; }
        .order-row:hover { background: ${C.goldLight} !important; }
        .order-row.sel  { background: ${C.goldLight} !important; }
        .ftab {
          padding: 8px 16px; border-radius: 100px; border: 1px solid ${C.border};
          background: ${C.white}; cursor: pointer; font-size: 13px; font-weight: 600;
          color: ${C.muted}; transition: all 0.2s ease; white-space: nowrap;
        }
        .ftab:hover { border-color: ${C.gold}; color: ${C.gold}; }
        .ftab.on    { background: ${C.gold}; color: white; border-color: ${C.gold}; }
        .badge {
          display: inline-flex; align-items: center;
          padding: 3px 10px; border-radius: 100px; font-size: 11px; font-weight: 700;
        }
        .proof-thumb {
          width: 40px; height: 40px; object-fit: cover; border-radius: 6px;
          border: 2px solid #3B82F6; cursor: pointer; transition: transform 0.15s ease; display: block;
        }
        .proof-thumb:hover { transform: scale(1.12); }
      `}</style>

      {/* ── Page header ── */}
      <div style={{ marginBottom: 28 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 12 }}>
          <div>
            <h1 style={{ fontSize: 28, fontWeight: 900, color: C.text, marginBottom: 4 }}>
              {vocab.pageIcon} {vocab.pageTitle}
            </h1>
            <p style={{ color: C.muted, fontSize: 14 }}>{vocab.pageDesc}</p>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
            <LogoUploader current={logoDataUrl} onLogo={handleLogo} />
            <button
              onClick={() => { setShowSearch((s) => !s); if (showSearch) setSearch(""); }}
              style={{
                background: showSearch ? C.green : C.bg,
                color: showSearch ? C.white : C.muted,
                border: `1px solid ${showSearch ? C.green : C.border}`,
                borderRadius: 8, padding: "6px 14px", fontSize: 13, fontWeight: 700, cursor: "pointer",
                transition: "all 0.2s ease",
              }}
            >
              🔍 {showSearch ? "Tutup" : "Cari"}
            </button>
            {dpPendingCount > 0 && (
              <div
                style={{ background: C.purpleLight, border: `2px solid ${C.purple}`, borderRadius: 12, padding: "10px 16px", cursor: "pointer", transition: "all 0.2s ease" }}
                onClick={() => setFilter("dp")}
              >
                <span style={{ fontSize: 13, color: C.purple, fontWeight: 800 }}>
                  💜 {dpPendingCount} menunggu DP →
                </span>
              </div>
            )}
            {proofEnabled && proofCount > 0 && (
              <div
                style={{ background: C.blueLight, border: `2px solid ${C.blue}`, borderRadius: 12, padding: "10px 16px", cursor: "pointer", transition: "all 0.2s ease" }}
                onClick={() => setFilter("proof")}
              >
                <span style={{ fontSize: 13, color: C.blue, fontWeight: 800 }}>
                  📷 {proofCount} bukti pembayaran →
                </span>
              </div>
            )}
            {unpaidCount > 0 && dpPendingCount === 0 && (!proofEnabled || proofCount === 0) && (
              <div style={{ background: C.amberLight, border: `1px solid ${C.amberBorder}`, borderRadius: 12, padding: "10px 16px" }}>
                <span style={{ fontSize: 13, color: "#92400E", fontWeight: 700 }}>
                  💳 {unpaidCount} belum dibayar
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Filter tabs */}
        <div style={{ display: "flex", gap: 8, marginTop: 20, flexWrap: "wrap" }}>
          {TABS.map((tab) => (
            <button key={tab.key} className={`ftab${filter === tab.key ? " on" : ""}`} onClick={() => setFilter(tab.key)}>
              {tab.label}
              {tab.count > 0 && (
                <span
                  style={{
                    marginLeft: 6,
                    background: filter === tab.key ? "rgba(255,255,255,0.3)" : C.bg,
                    color: filter === tab.key ? "white" : C.muted,
                    borderRadius: 100, padding: "1px 7px", fontSize: 11, fontWeight: 800,
                  }}
                >
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Search bar */}
        {showSearch && (
          <div
            style={{
              marginTop: 16, display: "flex", gap: 10, alignItems: "center",
              background: C.white, border: `2px solid ${C.gold}`, borderRadius: 14, padding: "10px 16px",
              animation: "slideDown 0.2s ease",
            }}
          >
            <style>{`@keyframes slideDown { from { transform: translateY(-10px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }`}</style>
            <span style={{ fontSize: 18 }}>🔍</span>
            <input
              autoFocus
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Nama, nomor, produk..."
              style={{ flex: 1, border: "none", outline: "none", fontSize: 15, color: C.text, background: "transparent" }}
            />
            {search && (
              <button
                onClick={() => setSearch("")}
                style={{ background: C.bg, border: "none", borderRadius: "50%", width: 24, height: 24, cursor: "pointer", color: C.muted, fontSize: 14, transition: "all 0.2s ease" }}
              >
                ✕
              </button>
            )}
          </div>
        )}
      </div>

      {/* ── Content ── */}
      {loading ? (
        <div style={{ textAlign: "center", padding: "100px 0", color: C.muted }}>
          <div style={{ fontSize: 32, marginBottom: 12, animation: "pulse 2s infinite" }}>⏳</div>
          <style>{`@keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.5; } }`}</style>
          Memuat...
        </div>
      ) : orders.length === 0 ? (
        <div
          style={{
            background: C.white, borderRadius: 20, border: `1px solid ${C.border}`,
            padding: "80px 40px", textAlign: "center",
          }}
        >
          <div style={{ fontSize: 64, marginBottom: 16 }}>{vocab.pageIcon}</div>
          <h2 style={{ fontSize: 20, fontWeight: 800, color: C.text, marginBottom: 8 }}>{vocab.emptyTitle}</h2>
          <p style={{ color: C.muted, maxWidth: 380, margin: "0 auto", lineHeight: 1.6 }}>{vocab.emptyDesc}</p>
        </div>
      ) : (
        <div style={{ display: "flex", gap: 24, alignItems: "flex-start" }}>
          {/* ── Orders table ── */}
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ background: C.white, borderRadius: 20, border: `1px solid ${C.border}`, overflow: "hidden" }}>
              {filteredOrders.length === 0 ? (
                <div style={{ padding: "60px 40px", textAlign: "center", color: C.muted }}>
                  Tidak ada item dalam kategori ini.
                </div>
              ) : (
                <table style={{ width: "100%", borderCollapse: "collapse" }}>
                  <thead>
                    <tr style={{ background: C.bg, borderBottom: `1px solid ${C.border}` }}>
                      {[
                        "Referensi",
                        vocab.customerLabel,
                        "Produk",
                        "Total",
                        ...(proofEnabled ? ["Bukti"] : []),
                        "Pembayaran",
                        "Status",
                        "Waktu",
                      ].map((h) => (
                        <th
                          key={h}
                          style={{
                            padding: "14px 16px", textAlign: "left", fontSize: 11,
                            color: C.muted, fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.5,
                          }}
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filteredOrders.map((o) => {
                      const paid = isPaid(o);
                      const dpFlow = isDPFlow(o);
                      const dpPaid = isDPPaid(o);
                      const ff   = FULFILLMENT_STATUS[o.status] ?? FULFILLMENT_STATUS.pending_payment;
                      const isSel = selected?.id === o.id;
                      const hasProof = !!o.payment_screenshot_url;
                      const proofUnconfirmed = hasProof && !paid;

                      return (
                        <tr
                          key={o.id}
                          className={`order-row${isSel ? " sel" : ""}`}
                          onClick={() => setSelected(isSel ? null : o)}
                          style={{
                            borderBottom: `1px solid ${C.border}`,
                            background: dpFlow && !dpPaid ? C.purpleLight : proofEnabled && proofUnconfirmed ? C.blueLight : "transparent",
                          }}
                        >
                          <td style={{ padding: "14px 16px" }}>
                            <p style={{ fontWeight: 800, color: C.green, fontSize: 14 }}>#{o.order_number}</p>
                          </td>
                          <td style={{ padding: "14px 16px" }}>
                            {o.customer_name ? (
                              <div>
                                <p style={{ fontWeight: 700, color: C.text, fontSize: 14 }}>{o.customer_name}</p>
                                {o.customer_phone && (
                                  <p style={{ color: C.gold, fontSize: 12, marginTop: 2, fontWeight: 600 }}>
                                    {formatPhone(o.customer_phone)}
                                  </p>
                                )}
                              </div>
                            ) : (
                              <span style={{ color: C.muted, fontSize: 13, fontStyle: "italic" }}>—</span>
                            )}
                          </td>
                          <td style={{ padding: "14px 16px" }}>
                            {o.items[0] && <p style={{ color: C.text, fontSize: 13 }}>{o.items[0].product_name}</p>}
                            {o.items.length > 1 && (
                              <p style={{ color: C.muted, fontSize: 12, marginTop: 2 }}>+{o.items.length - 1} lainnya</p>
                            )}
                          </td>
                          <td style={{ padding: "14px 16px" }}>
                            {Number(o.total_amount) > 0 ? (
                              <p style={{ fontWeight: 900, color: C.gold, fontSize: 14 }}>
                                {Number(o.total_amount).toLocaleString("id-ID")}
                              </p>
                            ) : (
                              <span style={{ color: C.muted, fontSize: 13 }}>—</span>
                            )}
                          </td>

                          {/* Bukti column — only when proofEnabled */}
                          {proofEnabled && (
                            <td style={{ padding: "14px 16px" }}>
                              {hasProof ? (
                                <div
                                  onClick={(e) => { e.stopPropagation(); setQuickProof(o.payment_screenshot_url!); }}
                                  style={{ cursor: "pointer" }}
                                >
                                  <img
                                    src={o.payment_screenshot_url!}
                                    alt="bukti"
                                    className="proof-thumb"
                                    onError={(e) => {
                                      const img = e.target as HTMLImageElement;
                                      img.style.display = "none";
                                      (img.nextSibling as HTMLElement | null)?.style &&
                                        ((img.nextSibling as HTMLElement).style.display = "flex");
                                    }}
                                  />
                                  <div
                                    style={{
                                      display: "none", width: 40, height: 40, borderRadius: 6,
                                      background: C.blueLight, border: `2px solid ${C.blue}`,
                                      alignItems: "center", justifyContent: "center", fontSize: 18,
                                    }}
                                  >
                                    🖼️
                                  </div>
                                </div>
                              ) : dpFlow && o.dp_screenshot_url ? (
                                <div
                                  onClick={(e) => { e.stopPropagation(); setQuickProof(o.dp_screenshot_url!); }}
                                  style={{ cursor: "pointer" }}
                                >
                                  <img
                                    src={o.dp_screenshot_url!}
                                    alt="bukti dp"
                                    className="proof-thumb"
                                    style={{ borderColor: C.purple }}
                                    onError={(e) => {
                                      const img = e.target as HTMLImageElement;
                                      img.style.display = "none";
                                      (img.nextSibling as HTMLElement | null)?.style &&
                                        ((img.nextSibling as HTMLElement).style.display = "flex");
                                    }}
                                  />
                                  <div
                                    style={{
                                      display: "none", width: 40, height: 40, borderRadius: 6,
                                      background: C.purpleLight, border: `2px solid ${C.purple}`,
                                      alignItems: "center", justifyContent: "center", fontSize: 18,
                                    }}
                                  >
                                    🖼️
                                  </div>
                                </div>
                              ) : (
                                <span style={{ color: C.muted, fontSize: 13 }}>—</span>
                              )}
                            </td>
                          )}

                          <td style={{ padding: "14px 16px" }}>
                            <span
                              className="badge"
                              style={{
                                color: paid ? C.green : dpPaid ? C.purple : C.amber,
                                background: paid ? C.greenLight : dpPaid ? C.purpleLight : C.amberLight,
                                border: `1px solid ${paid ? C.greenBorder : dpPaid ? C.purpleBorder : C.amberBorder}`,
                              }}
                            >
                              {paid ? "💳 Lunas" : dpPaid ? "💜 DP Ok" : "⏳ Belum"}
                            </span>
                          </td>
                          <td style={{ padding: "14px 16px" }}>
                            <span className="badge" style={{ color: ff.color, background: ff.bg, border: `1px solid ${ff.border}` }}>
                              {ff.label}
                            </span>
                          </td>
                          <td style={{ padding: "14px 16px", color: C.muted, fontSize: 13 }}>
                            {timeAgo(o.created_at)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>

          {/* ── Detail panel ── */}
          {selected && (
            <DetailPanel
              order={selected}
              business={business}
              vocab={vocab}
              logoDataUrl={logoDataUrl}
              showProofSection={proofEnabled}
              markingPaid={markingPaid}
              confirming={confirming}
              updating={updating}
              onClose={() => setSelected(null)}
              onMarkPaid={handleMarkPaid}
              onConfirm={confirmOrder}
              onStatusChange={updateStatus}
              onSaveTracking={updateTracking}
            />
          )}
        </div>
      )}
    </div>
  );
}