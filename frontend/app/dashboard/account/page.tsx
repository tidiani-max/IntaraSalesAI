"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Cookies from "js-cookie";
import { authApi } from "@/lib/api";
import { Business } from "@/types";

// ── Intara Sales AI brand colors ─────────────────────────────────────────────
// Navy:  #1B2A6B  |  Teal:  #2A9D8F

const BUSINESS_TYPE_LABELS: Record<string, string> = {
  products_seller:     "🛒 Penjualan Produk",
  service_information: "💼 Jasa / Layanan",
  fnb:                 "🍽️ Restoran / Kafe",
  transport:           "🚌 Transportasi",
  health:              "🏥 Kesehatan / Klinik",
  education:           "📚 Pendidikan / Kursus",
  real_estate:         "🏠 Properti",
  events:              "🎉 Event / Organizer",
  travel_packages:     "🕌 Travel Haji & Umrah",
  custom:              "🤖 Bot Kustom",
};

const STATUS_THEME: Record<string, { label: string; color: string; bg: string }> = {
  connected:     { label: "Aktif",           color: "#1B2A6B", bg: "#E0E7FF" },
  not_connected: { label: "Belum Dikonfigurasi", color: "#92400E", bg: "#FEF3C7" },
  suspended:     { label: "Ditangguhkan",    color: "#991B1B", bg: "#FEE2E2" },
};

function InfoRow({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) {
  return (
    <div style={{
      display: "flex", alignItems: "center", justifyContent: "space-between",
      padding: "16px 0", borderBottom: "1px solid #F3F4F6"
    }}>
      <span style={{ fontSize: "14px", fontWeight: 500, color: "#6B7280" }}>{label}</span>
      <span style={{
        fontSize: "14px", fontWeight: 600, color: "#111827",
        fontFamily: mono ? "var(--font-mono)" : "inherit"
      }}>
        {value || "—"}
      </span>
    </div>
  );
}

function DeleteModal({ onConfirm, onCancel, loading }: { onConfirm: () => void; onCancel: () => void; loading: boolean }) {
  const [input, setInput] = useState("");
  // User must type "hapus" to confirm deletion
  const confirmed = input.trim().toLowerCase() === "hapus";

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(17, 24, 39, 0.7)", backdropFilter: "blur(4px)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100 }}>
      <div style={{ background: "#FFFFFF", borderRadius: "24px", padding: "32px", width: "100%", maxWidth: "400px", boxShadow: "0 20px 25px -5px rgba(0,0,0,0.1)" }}>
        <h2 style={{ fontSize: "20px", fontWeight: 800, color: "#111827", marginBottom: "12px", fontFamily: "var(--font-head)" }}>Hapus Akun?</h2>
        <p style={{ fontSize: "14px", color: "#4B5563", lineHeight: "1.6", marginBottom: "20px" }}>
          Tindakan ini akan menghapus permanen toko <strong>Intara Sales AI</strong> Anda, produk, dan riwayat penjualan Anda.
        </p>

        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ketik 'hapus' untuk konfirmasi"
          style={{
            width: "100%", padding: "14px", background: "#F9FAFB", border: "1px solid #E5E7EB",
            borderRadius: "12px", marginBottom: "24px", outline: "none", fontSize: "14px",
            boxSizing: "border-box"
          }}
        />

        <div style={{ display: "flex", gap: "12px" }}>
          <button onClick={onCancel} style={{ flex: 1, padding: "12px", borderRadius: "12px", border: "1px solid #E5E7EB", background: "#FFF", fontWeight: 600, cursor: "pointer" }}>
            Batal
          </button>
          <button
            onClick={onConfirm}
            disabled={!confirmed || loading}
            style={{
              flex: 1, padding: "12px", borderRadius: "12px", border: "none",
              background: confirmed ? "#EF4444" : "#F3F4F6", color: "#FFF",
              fontWeight: 700, cursor: confirmed ? "pointer" : "not-allowed"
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

  return (
    <div style={{ maxWidth: "700px", animation: "fadeUp 0.4s ease-out" }}>
      <header style={{ marginBottom: "32px" }}>
        {/* Page title in Intara navy */}
        <h1 style={{ fontSize: "28px", fontWeight: 800, color: "#1B2A6B", fontFamily: "var(--font-head)" }}>
          Akun Saya
        </h1>
        <p style={{ color: "#6B7280" }}>Kelola identitas bisnis Anda di Intara Sales AI.</p>
      </header>

      {/* Profile Header Card */}
      <div style={{
        background: "#FFF", border: "1px solid #E5E7EB", borderRadius: "24px",
        padding: "32px", marginBottom: "24px", display: "flex", alignItems: "center", gap: "24px"
      }}>
        <div style={{
          width: "80px", height: "80px",
          background: "linear-gradient(135deg, #1B2A6B 0%, #2A9D8F 100%)",
          borderRadius: "20px",
          display: "flex", alignItems: "center", justifyContent: "center", fontSize: "32px",
          border: "1px solid #E5E7EB"
        }}>
          {business.business_type === "products_seller" ? "🛒" : "💼"}
        </div>
        <div>
          <h2 style={{ fontSize: "22px", fontWeight: 800, color: "#111827", marginBottom: "8px" }}>{business.name}</h2>
          <div style={{ display: "flex", gap: "8px" }}>
            <span style={{
              background: status.bg, color: status.color, padding: "4px 12px",
              borderRadius: "20px", fontSize: "12px", fontWeight: 700
            }}>
              {status.label}
            </span>
          </div>
        </div>
      </div>

      {/* Details Section */}
      <div style={{ background: "#FFF", border: "1px solid #E5E7EB", borderRadius: "24px", padding: "32px", marginBottom: "40px" }}>
        {/* Section heading in Intara navy */}
        <h3 style={{ fontSize: "16px", fontWeight: 700, color: "#1B2A6B", marginBottom: "20px" }}>
          Detail Bisnis
        </h3>
        <InfoRow label="Nama Bisnis" value={business.name} />
        <InfoRow label="Nomor Telepon Pemilik" value={business.phone_number} mono />
        <InfoRow label="Jenis Usaha" value={BUSINESS_TYPE_LABELS[business.business_type]} />
        <InfoRow
          label="Tanggal Bergabung"
          value={new Date(business.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}
        />
      </div>

      {/* Danger Zone */}
      <div style={{ borderTop: "1px solid #FEE2E2", paddingTop: "32px" }}>
        <h3 style={{ fontSize: "16px", fontWeight: 700, color: "#991B1B", marginBottom: "8px" }}>Zona Berbahaya</h3>
        <p style={{ fontSize: "14px", color: "#6B7280", marginBottom: "20px" }}>
          Menghapus akun Anda akan menyebabkan hilangnya semua data secara permanen. Tindakan ini tidak dapat dibatalkan.
        </p>
        <button
          onClick={() => setShowDeleteModal(true)}
          style={{
            padding: "12px 24px", borderRadius: "12px", border: "1px solid #FCA5A5",
            background: "#FEF2F2", color: "#991B1B", fontWeight: 700, cursor: "pointer",
            transition: "all 0.2s"
          }}
          onMouseEnter={(e) => (e.currentTarget.style.background = "#FEE2E2")}
          onMouseLeave={(e) => (e.currentTarget.style.background = "#FEF2F2")}
        >
          Hapus akun saya secara permanen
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