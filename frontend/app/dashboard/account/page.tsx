"use client";
import { useEffect, useState, ReactNode } from "react";
import { useRouter } from "next/navigation";
import Cookies from "js-cookie";
import { authApi } from "@/lib/api";
import { Business } from "@/types";
import {
  ShoppingBag, Briefcase, Utensils, Bus, Stethoscope, GraduationCap,
  Home, PartyPopper, Globe, Bot, Trash2, AlertTriangle, User,
  CheckCircle, XCircle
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

const BUSINESS_TYPE_LABELS: Record<string, { text: string; icon: ReactNode }> = {
  products_seller:     { text: "Penjualan Produk", icon: <ShoppingBag size={20} /> },
  service_information: { text: "Jasa / Layanan", icon: <Briefcase size={20} /> },
  fnb:                 { text: "Restoran / Kafe", icon: <Utensils size={20} /> },
  transport:           { text: "Transportasi", icon: <Bus size={20} /> },
  health:              { text: "Kesehatan / Klinik", icon: <Stethoscope size={20} /> },
  education:           { text: "Pendidikan / Kursus", icon: <GraduationCap size={20} /> },
  real_estate:         { text: "Properti", icon: <Home size={20} /> },
  events:              { text: "Event / Organizer", icon: <PartyPopper size={20} /> },
  travel_packages:     { text: "Travel Haji & Umrah", icon: <Globe size={20} /> },
  custom:              { text: "Bot Kustom", icon: <Bot size={20} /> },
};

const STATUS_THEME: Record<string, { label: string; color: string; bg: string; border: string; icon: ReactNode }> = {
  connected:     { label: "Aktif",               color: C.emerald, bg: C.emeraldLight, border: C.emeraldBorder, icon: <CheckCircle size={14} /> },
  not_connected: { label: "Belum Dikonfigurasi", color: C.orange, bg: C.orangeLight, border: C.orangeBorder, icon: <AlertTriangle size={14} /> },
  suspended:     { label: "Ditangguhkan",        color: C.red, bg: C.redLight, border: C.redBorder, icon: <XCircle size={14} /> },
};

function InfoRow({ label, value, mono = false }: { label: string; value: ReactNode; mono?: boolean }) {
  return (
    <div style={{
      display: "flex", alignItems: "center", justifyContent: "space-between",
      padding: "20px 0", borderBottom: `1px solid ${C.border}`
    }}>
      <span style={{ fontSize: 14, fontWeight: 700, color: C.muted }}>{label}</span>
      <span style={{
        fontSize: 15, fontWeight: 800, color: C.text,
        fontFamily: mono ? "'Space Mono', monospace" : "inherit",
        display: "flex", alignItems: "center", gap: 8
      }}>
        {value || "—"}
      </span>
    </div>
  );
}

function DeleteModal({ onConfirm, onCancel, loading }: { onConfirm: () => void; onCancel: () => void; loading: boolean }) {
  const [input, setInput] = useState("");
  const confirmed = input.trim().toLowerCase() === "hapus";

  return (
    <div style={{
      position: "fixed", inset: 0, background: "rgba(15, 23, 42, 0.4)",
      backdropFilter: "blur(8px)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100,
      animation: "fadeIn 0.2s ease-out"
    }}>
      <style>{`
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes slideUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
      `}</style>
      <div style={{
        background: C.white, borderRadius: 24, padding: 32, width: "100%", maxWidth: 440,
        boxShadow: "0 24px 48px rgba(0,0,0,0.1)", border: `1px solid ${C.border}`,
        animation: "slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1)"
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
          <div style={{ background: C.redLight, color: C.red, padding: 12, borderRadius: 16 }}>
            <Trash2 size={24} />
          </div>
          <h2 style={{ fontSize: 20, fontWeight: 800, color: C.text, margin: 0, fontFamily: "'Plus Jakarta Sans', sans-serif" }}>Hapus Akun?</h2>
        </div>
        
        <p style={{ fontSize: 14, color: C.muted, lineHeight: 1.6, marginBottom: 24, fontWeight: 500 }}>
          Tindakan ini akan menghapus permanen toko <strong>Intara Sales AI</strong> Anda, produk, dan riwayat penjualan Anda.
        </p>

        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ketik 'hapus' untuk konfirmasi"
          onFocus={(e) => e.target.style.borderColor = C.red}
          onBlur={(e) => e.target.style.borderColor = C.border}
          style={{
            width: "100%", padding: "16px", background: C.bg, border: `1px solid ${C.border}`,
            borderRadius: 16, marginBottom: 24, outline: "none", fontSize: 15,
            boxSizing: "border-box", fontWeight: 600, color: C.text, transition: "border-color 0.2s"
          }}
        />

        <div style={{ display: "flex", gap: 12 }}>
          <button onClick={onCancel} style={{ flex: 1, padding: 16, borderRadius: 100, border: `1px solid ${C.border}`, background: C.white, color: C.text, fontWeight: 800, cursor: "pointer", fontSize: 15, transition: "all 0.2s" }} onMouseEnter={e => e.currentTarget.style.background = C.bg} onMouseLeave={e => e.currentTarget.style.background = C.white}>
            Batal
          </button>
          <button
            onClick={onConfirm}
            disabled={!confirmed || loading}
            style={{
              flex: 1, padding: 16, borderRadius: 100, border: "none",
              background: confirmed ? C.red : C.muted, color: C.white,
              fontWeight: 800, cursor: confirmed ? "pointer" : "not-allowed",
              fontSize: 15, transition: "all 0.2s",
              boxShadow: confirmed ? "0 4px 14px rgba(220,38,38,0.3)" : "none"
            }}
          >
            {loading ? "Menghapus..." : "Konfirmasi"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function AccountPage() {
  const [business, setBusiness] = useState<Business | null>(null);
  const [loading, setLoading] = useState(true);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const router = useRouter();

  useEffect(() => {
    authApi.me()
      .then((res) => setBusiness(res.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return null;
  if (!business) return <p>Terjadi kesalahan.</p>;

  const status = STATUS_THEME[business.status] || STATUS_THEME.not_connected;
  const businessType = BUSINESS_TYPE_LABELS[business.business_type] || { text: "Bisnis", icon: <Briefcase size={20} /> };

  return (
    <div style={{ maxWidth: 700, margin: "0 auto", animation: "fadeUp 0.4s ease-out", paddingBottom: 40 }}>
      <header style={{ marginBottom: 40 }}>
        <h1 style={{ fontSize: 28, fontWeight: 800, color: C.text, fontFamily: "'Plus Jakarta Sans', sans-serif", display: "flex", alignItems: "center", gap: 12 }}>
          <User size={28} color={C.teal} /> Akun Saya
        </h1>
        <p style={{ color: C.muted, fontWeight: 500, marginTop: 8 }}>Kelola identitas bisnis Anda di Intara Sales AI.</p>
      </header>

      {/* Profile Header Card */}
      <div style={{
        background: C.white, border: `1px solid ${C.border}`, borderRadius: 24,
        padding: 32, marginBottom: 24, display: "flex", alignItems: "center", gap: 24,
        boxShadow: "0 4px 24px rgba(0,0,0,0.02)"
      }}>
        <div style={{
          width: 80, height: 80,
          background: C.tealLight,
          borderRadius: 20, color: C.teal,
          display: "flex", alignItems: "center", justifyContent: "center",
          border: `1px solid ${C.tealBorder}`
        }}>
          {BUSINESS_TYPE_LABELS[business.business_type]?.icon || <Briefcase size={32} />}
        </div>
        <div>
          <h2 style={{ fontSize: 24, fontWeight: 800, color: C.text, marginBottom: 12, fontFamily: "'Plus Jakarta Sans', sans-serif" }}>{business.name}</h2>
          <div style={{ display: "flex", gap: 8 }}>
            <span style={{
              background: status.bg, color: status.color, border: `1px solid ${status.border}`, padding: "6px 14px",
              borderRadius: 100, fontSize: 13, fontWeight: 800, display: "flex", alignItems: "center", gap: 6
            }}>
              {status.icon} {status.label}
            </span>
          </div>
        </div>
      </div>

      {/* Details Section */}
      <div style={{ background: C.white, border: `1px solid ${C.border}`, borderRadius: 24, padding: "16px 32px", marginBottom: 40, boxShadow: "0 4px 24px rgba(0,0,0,0.02)" }}>
        <InfoRow label="Nama Bisnis" value={business.name} />
        <InfoRow label="Nomor Telepon Pemilik" value={business.phone_number} mono />
        <InfoRow label="Jenis Usaha" value={<span style={{ color: C.teal }}>{businessType.icon} {businessType.text}</span>} />
        <InfoRow
          label="Tanggal Bergabung"
          value={new Date(business.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}
        />
      </div>

      {/* Danger Zone */}
      <div style={{ borderTop: `1px solid ${C.border}`, paddingTop: 40 }}>
        <h3 style={{ fontSize: 16, fontWeight: 800, color: C.red, marginBottom: 12, display: "flex", alignItems: "center", gap: 8 }}>
          <AlertTriangle size={18} /> Zona Berbahaya
        </h3>
        <p style={{ fontSize: 14, color: C.muted, marginBottom: 24, fontWeight: 500 }}>
          Menghapus akun Anda akan menyebabkan hilangnya semua data secara permanen. Tindakan ini tidak dapat dibatalkan.
        </p>
        <button
          onClick={() => setShowDeleteModal(true)}
          style={{
            padding: "16px 28px", borderRadius: 100, border: `1px solid ${C.redBorder}`,
            background: C.redLight, color: C.red, fontWeight: 800, cursor: "pointer",
            transition: "all 0.2s", fontSize: 14, display: "inline-flex", alignItems: "center", gap: 8
          }}
          onMouseEnter={(e) => { e.currentTarget.style.background = C.red; e.currentTarget.style.color = C.white; }}
          onMouseLeave={(e) => { e.currentTarget.style.background = C.redLight; e.currentTarget.style.color = C.red; }}
        >
          <Trash2 size={16} /> Hapus akun saya secara permanen
        </button>
      </div>

      {showDeleteModal && (
        <DeleteModal
          onCancel={() => setShowDeleteModal(false)}
          onConfirm={async () => {
            setDeleteLoading(true);
            try {
              await authApi.deleteAccount();
              Cookies.remove("access_token");
              router.push("/login");
            } catch (err) {
              setDeleteLoading(false);
            }
          }}
          loading={deleteLoading}
        />
      )}
    </div>
  );
}