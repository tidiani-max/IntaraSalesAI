// frontend/lib/status-config.ts
// Centralized status → { label, color, bg, border } maps shared across
// appointments, orders, promotions, and conversations dashboard pages.

import type {
  AppointmentStatus,
  AppointmentType,
  PaymentStatus,
  PromotionStatus,
} from "@/types";

export interface StatusStyle {
  label:  string;
  color:  string;
  bg:     string;
  border?: string;
}

// ── Appointment status (appointments page) ───────────────────────────────────
export const APPOINTMENT_STATUS_CONFIG: Record<AppointmentStatus, StatusStyle> = {
  pending:   { label: "⏳ Menunggu",     color: "#92400E", bg: "#FFFBEB", border: "#FDE68A" },
  confirmed: { label: "✅ Dikonfirmasi", color: "#065F46", bg: "#ECFDF5", border: "#6EE7B7" },
  done:      { label: "🏁 Selesai",      color: "#1E40AF", bg: "#EFF6FF", border: "#BFDBFE" },
  cancelled: { label: "❌ Dibatalkan",   color: "#991B1B", bg: "#FEF2F2", border: "#FECACA" },
};

// ── Payment status (appointments + orders) ───────────────────────────────────
export const PAYMENT_STATUS_CONFIG: Record<PaymentStatus, StatusStyle> = {
  pending:             { label: "⏳ Menunggu Bayar", color: "#92400E", bg: "#FFFBEB", border: "#FDE68A" },
  screenshot_received: { label: "📷 Bukti Diterima", color: "#1E40AF", bg: "#EFF6FF", border: "#BFDBFE" },
  paid:                { label: "✅ Lunas",           color: "#065F46", bg: "#ECFDF5", border: "#6EE7B7" },
  free:                { label: "🆓 Gratis",          color: "#6D28D9", bg: "#F5F3FF", border: "#C4B5FD" },
  cod:                 { label: "🤝 COD",             color: "#065F46", bg: "#ECFDF5", border: "#6EE7B7" },
};

// ── Appointment source badges (appointments page) ─────────────────────────────
export const SOURCE_BADGE_CONFIG: Record<string, StatusStyle> = {
  whatsapp:    { label: "💬 WhatsApp",         color: "#065F46", bg: "#DCFCE7" },
  walk_in:     { label: "🏢 Kunjungan Kantor", color: "#1E40AF", bg: "#DBEAFE" },
  pendaftaran: { label: "📝 Pendaftaran",      color: "#6D28D9", bg: "#F5F3FF" },
};

export function getAppointmentSource(appt: {
  appointment_type?: AppointmentType;
  notes?: string | null;
  service_name: string;
}): string {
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

// ── Order fulfillment status (orders page) ────────────────────────────────────
export const FULFILLMENT_STATUS_CONFIG: Record<string, StatusStyle> = {
  pending_payment: { label: "⏳ Menunggu",   color: "#92400E", bg: "#FFFBEB", border: "#FDE68A" },
  paid:            { label: "⏳ Menunggu",   color: "#92400E", bg: "#FFFBEB", border: "#FDE68A" },
  processing:      { label: "🔧 Diproses",   color: "#1E40AF", bg: "#EFF6FF", border: "#BFDBFE" },
  shipped:         { label: "🚚 Dikirim",    color: "#6D28D9", bg: "#F5F3FF", border: "#C4B5FD" },
  delivered:       { label: "📦 Terkirim",   color: "#065F46", bg: "#ECFDF5", border: "#6EE7B7" },
  cancelled:       { label: "❌ Dibatalkan", color: "#991B1B", bg: "#FEF2F2", border: "#FECACA" },
};
export const FULFILLMENT_OPTIONS = ["processing", "shipped", "delivered", "cancelled"] as const;

// ── Promotion status (promotions page) ────────────────────────────────────────
export const PROMOTION_STATUS_CONFIG: Record<PromotionStatus, StatusStyle> = {
  draft:     { label: "Draf",        color: "#6B7280", bg: "#F3F4F6" },
  scheduled: { label: "Dijadwalkan", color: "#2563EB", bg: "#EFF6FF" },
  sending:   { label: "Mengirim…",   color: "#D97706", bg: "#FFFBEB" },
  sent:      { label: "Terkirim ✓",  color: "#059669", bg: "#F0FDF4" },
  cancelled: { label: "Dibatalkan",  color: "#DC2626", bg: "#FEF2F2" },
};

// ── Document type labels (conversations page) ─────────────────────────────────
export const DOCUMENT_TYPE_LABELS: Record<string, string> = {
  passport:       "🛂 Paspor",
  ktp:            "🪪 KTP",
  bpjs:           "🏥 BPJS",
  kartu_keluarga: "👨‍👩‍👧 Kartu Keluarga",
  dp_receipt:     "🧾 Bukti DP",
  full_receipt:   "💳 Bukti Pelunasan",
  vaccination:    "💉 Sertifikat Vaksin",
  other:          "📄 Dokumen Lain",
};