"use client";
import { useState, useEffect, useCallback, useRef } from "react";
import { Business, Coupon } from "@/types";
import { authApi } from "@/lib/api";
import toast from "react-hot-toast";

const NAVY = "#1B2A6B";
const TEAL = "#2A9D8F";
const GOLD = "#D4AF37";
const GREEN = "#1B4332";

// ── Helper: Format currency ───────────────────────────────────────────────────
function formatCurrency(value: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(value);
}

// ── Card wrapper ──────────────────────────────────────────────────────────────
function Card({ children }: { children: React.ReactNode }) {
  return (
    <div style={{
      background: "white",
      borderRadius: 24,
      border: "1px solid #E5E7EB",
      padding: 32,
      marginBottom: 24,
      boxShadow: "0 4px 10px rgba(0,0,0,0.03)",
    }}>
      {children}
    </div>
  );
}

// ── Section title ─────────────────────────────────────────────────────────────
function SectionTitle({ icon, title }: { icon: string; title: string }) {
  return (
    <h2 style={{
      fontFamily: "var(--font-head)",
      fontSize: 20,
      color: GREEN,
      marginBottom: 24,
      display: "flex",
      alignItems: "center",
      gap: 10,
    }}>
      <span>{icon}</span> {title}
    </h2>
  );
}

// ── Toggle switch ─────────────────────────────────────────────────────────────
function Toggle({ checked, onChange, label, desc }: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  desc?: string;
}) {
  return (
    <div
      onClick={() => onChange(!checked)}
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "16px 20px",
        borderRadius: 16,
        background: checked ? "#F0FDF4" : "#F9FAFB",
        border: `2px solid ${checked ? "#BBF7D0" : "#E5E7EB"}`,
        cursor: "pointer",
        transition: "all 0.2s",
      }}
    >
      <div>
        <p style={{ fontWeight: 700, color: "#111827", fontSize: 14, margin: 0 }}>
          {label}
        </p>
        {desc && <p style={{ fontSize: 12, color: "#6B7280", margin: "3px 0 0" }}>
          {desc}
        </p>}
      </div>
      <div style={{
        width: 44,
        height: 24,
        borderRadius: 100,
        background: checked ? GREEN : "#D1D5DB",
        position: "relative",
        transition: "background 0.2s",
        flexShrink: 0,
      }}>
        <div style={{
          position: "absolute",
          top: 3,
          left: checked ? 23 : 3,
          width: 18,
          height: 18,
          borderRadius: "50%",
          background: "white",
          transition: "left 0.2s",
          boxShadow: "0 1px 3px rgba(0,0,0,0.2)",
        }} />
      </div>
    </div>
  );
}

// ── Coupon type badge ─────────────────────────────────────────────────────────
function CouponTypeBadge({ type }: { type: "loyalty" | "referral" }) {
  const colors = {
    loyalty: { bg: "#F0FDF4", text: "#059669", label: "🎁 Loyalitas" },
    referral: { bg: "#EFF6FF", text: "#0284C7", label: "👥 Referral" },
  };
  const color = colors[type];
  return (
    <span style={{
      background: color.bg,
      color: color.text,
      padding: "4px 12px",
      borderRadius: 100,
      fontSize: 11,
      fontWeight: 700,
    }}>
      {color.label}
    </span>
  );
}

// ── Discount display ──────────────────────────────────────────────────────────
function DiscountDisplay({ type, value }: { type: "amount" | "percentage"; value: number }) {
  if (type === "percentage") {
    return <span style={{ fontWeight: 800, color: GOLD }}>{value}%</span>;
  }
  return <span style={{ fontWeight: 800, color: GOLD }}>{formatCurrency(value)}</span>;
}

// ── Create/Edit Modal ─────────────────────────────────────────────────────────
function CouponModal({
  onClose,
  onSave,
  onGenerateCode,
  saving,
  editingId,
}: {
  onClose: () => void;
  onSave: (data: any) => void;
  onGenerateCode: () => Promise<string>;
  saving: boolean;
  editingId?: string;
}) {
  const [form, setForm] = useState({
    code: "",
    coupon_type: "loyalty" as "loyalty" | "referral",
    discount_type: "amount" as "amount" | "percentage",
    discount_value: "",
    minimum_purchase: "",
    expiry_date: "",
    max_uses: "",
    is_active: true,
    referral_threshold: "",
  });
  const [generatingCode, setGeneratingCode] = useState(false);

  const handleGenerateCode = async () => {
    setGeneratingCode(true);
    try {
      const newCode = await onGenerateCode();
      setForm({ ...form, code: newCode });
      toast.success("Kode kupon dibuat!");
    } catch {
      toast.error("Gagal membuat kode kupon");
    } finally {
      setGeneratingCode(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.code.trim()) {
      toast.error("Kode kupon wajib diisi");
      return;
    }
    onSave({
      code: form.code,
      coupon_type: form.coupon_type,
      discount_type: form.discount_type,
      discount_value: parseFloat(form.discount_value) || 0,
      minimum_purchase: form.minimum_purchase ? parseFloat(form.minimum_purchase) : null,
      expiry_date: form.expiry_date ? new Date(form.expiry_date).toISOString() : null,
      max_uses: form.max_uses ? parseInt(form.max_uses) : null,
      is_active: form.is_active,
      referral_threshold: form.referral_threshold ? parseInt(form.referral_threshold) : null,
    });
  };

  const inputStyle: React.CSSProperties = {
    width: "100%",
    padding: "10px 14px",
    borderRadius: 10,
    border: "1px solid #D1D5DB",
    fontSize: 14,
    outline: "none",
    boxSizing: "border-box",
  };

  const labelStyle: React.CSSProperties = {
    display: "block",
    fontSize: 13,
    fontWeight: 700,
    color: "#374151",
    marginBottom: 6,
  };

  return (
    <div style={{
      position: "fixed",
      inset: 0,
      background: "rgba(17, 24, 39, 0.7)",
      backdropFilter: "blur(4px)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      zIndex: 100,
    }}>
      <div style={{
        background: "white",
        borderRadius: 24,
        padding: 32,
        width: "100%",
        maxWidth: 500,
        boxShadow: "0 20px 25px -5px rgba(0,0,0,0.1)",
        maxHeight: "90vh",
        overflowY: "auto",
      }}>
        <h2 style={{
          fontSize: 20,
          fontWeight: 800,
          color: GREEN,
          marginBottom: 24,
          margin: 0,
        }}>
          {editingId ? "✏️ Edit Kupon" : "🎟️ Buat Kupon Baru"}
        </h2>

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          {/* Kode kupon */}
          <div>
            <label style={labelStyle}>Kode Kupon</label>
            <div style={{ display: "flex", gap: 10 }}>
              <input
                type="text"
                placeholder="SUMMER2024"
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
                style={{ ...inputStyle, flex: 1 }}
              />
              <button
                type="button"
                onClick={handleGenerateCode}
                disabled={generatingCode}
                style={{
                  padding: "10px 16px",
                  background: GOLD,
                  color: "white",
                  border: "none",
                  borderRadius: 10,
                  fontWeight: 700,
                  cursor: generatingCode ? "not-allowed" : "pointer",
                  opacity: generatingCode ? 0.6 : 1,
                  whiteSpace: "nowrap",
                }}
              >
                {generatingCode ? "..." : "🎲 Generate"}
              </button>
            </div>
          </div>

          {/* Tipe kupon */}
          <div>
            <label style={labelStyle}>Tipe Kupon</label>
            <div style={{ display: "flex", gap: 10 }}>
              {(["loyalty", "referral"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setForm({ ...form, coupon_type: t })}
                  style={{
                    flex: 1,
                    padding: "10px 16px",
                    borderRadius: 10,
                    border: "2px solid",
                    borderColor: form.coupon_type === t ? GREEN : "#D1D5DB",
                    background: form.coupon_type === t ? GREEN : "white",
                    color: form.coupon_type === t ? "white" : "#374151",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  {t === "loyalty" ? "🎁 Loyalitas" : "👥 Referral"}
                </button>
              ))}
            </div>
          </div>

          {/* Tipe diskon */}
          <div>
            <label style={labelStyle}>Tipe Diskon</label>
            <div style={{ display: "flex", gap: 10 }}>
              {(["amount", "percentage"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setForm({ ...form, discount_type: t })}
                  style={{
                    flex: 1,
                    padding: "10px 16px",
                    borderRadius: 10,
                    border: "2px solid",
                    borderColor: form.discount_type === t ? TEAL : "#D1D5DB",
                    background: form.discount_type === t ? TEAL : "white",
                    color: form.discount_type === t ? "white" : "#374151",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  {t === "amount" ? "💰 Rp" : "%"}
                </button>
              ))}
            </div>
          </div>

          {/* Nilai diskon */}
          <div>
            <label style={labelStyle}>
              Nilai Diskon {form.discount_type === "percentage" ? "(%)" : "(Rp)"}
            </label>
            <input
              type="number"
              placeholder="10000"
              value={form.discount_value}
              onChange={(e) => setForm({ ...form, discount_value: e.target.value })}
              style={inputStyle}
              required
            />
          </div>

          {/* Pembelian minimum */}
          <div>
            <label style={labelStyle}>Pembelian Minimum (Rp) — Opsional</label>
            <input
              type="number"
              placeholder="50000"
              value={form.minimum_purchase}
              onChange={(e) => setForm({ ...form, minimum_purchase: e.target.value })}
              style={inputStyle}
            />
          </div>

          {/* Tanggal kadaluarsa */}
          <div>
            <label style={labelStyle}>Tanggal Kadaluarsa — Opsional</label>
            <input
              type="datetime-local"
              value={form.expiry_date}
              onChange={(e) => setForm({ ...form, expiry_date: e.target.value })}
              style={inputStyle}
            />
          </div>

          {/* Max uses */}
          <div>
            <label style={labelStyle}>Maksimal Penggunaan — Opsional</label>
            <input
              type="number"
              placeholder="100"
              value={form.max_uses}
              onChange={(e) => setForm({ ...form, max_uses: e.target.value })}
              style={inputStyle}
            />
          </div>

          {/* Referral threshold */}
          {form.coupon_type === "referral" && (
            <div>
              <label style={labelStyle}>Jumlah Referral Dibutuhkan</label>
              <input
                type="number"
                placeholder="5"
                value={form.referral_threshold}
                onChange={(e) => setForm({ ...form, referral_threshold: e.target.value })}
                style={inputStyle}
              />
            </div>
          )}

          {/* Status */}
          <Toggle
            checked={form.is_active}
            onChange={(v) => setForm({ ...form, is_active: v })}
            label="Kupon Aktif"
            desc={form.is_active ? "✅ Dapat digunakan" : "❌ Tidak dapat digunakan"}
          />

          {/* Buttons */}
          <div style={{ display: "flex", gap: 12, marginTop: 20 }}>
            <button
              type="submit"
              disabled={saving}
              style={{
                flex: 1,
                padding: "12px 0",
                background: GREEN,
                color: "white",
                border: "none",
                borderRadius: 12,
                fontWeight: 800,
                cursor: saving ? "not-allowed" : "pointer",
                opacity: saving ? 0.6 : 1,
              }}
            >
              {saving ? "Menyimpan…" : "💾 Simpan"}
            </button>
            <button
              type="button"
              onClick={onClose}
              style={{
                flex: 1,
                padding: "12px 0",
                background: "#F3F4F6",
                color: "#374151",
                border: "none",
                borderRadius: 12,
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              Batal
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Send coupon modal ─────────────────────────────────────────────────────────
function SendCouponModal({
  coupon,
  customers,
  onSend,
  onClose,
  sending,
}: {
  coupon: Coupon;
  customers: any[];
  onSend: (customerIds: string[]) => void;
  onClose: () => void;
  sending: boolean;
}) {
  const [selected, setSelected] = useState<string[]>([]);
  const [search, setSearch] = useState("");

  const filtered = customers.filter((c) =>
    (c.name?.toLowerCase().includes(search.toLowerCase()) || "") ||
    c.phone.includes(search)
  );

  const toggle = (id: string) =>
    setSelected(selected.includes(id) ? selected.filter((s) => s !== id) : [...selected, id]);

  const handleSend = () => {
    if (selected.length === 0) {
      toast.error("Pilih minimal 1 pelanggan");
      return;
    }
    onSend(selected);
  };

  return (
    <div style={{
      position: "fixed",
      inset: 0,
      background: "rgba(17, 24, 39, 0.7)",
      backdropFilter: "blur(4px)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      zIndex: 101,
    }}>
      <div style={{
        background: "white",
        borderRadius: 24,
        padding: 32,
        width: "100%",
        maxWidth: 450,
        boxShadow: "0 20px 25px -5px rgba(0,0,0,0.1)",
        maxHeight: "80vh",
        overflowY: "auto",
      }}>
        <h2 style={{
          fontSize: 18,
          fontWeight: 800,
          color: GREEN,
          marginBottom: 4,
          margin: 0,
        }}>
          📨 Kirim Kupon {coupon.code}
        </h2>
        <p style={{ fontSize: 12, color: "#6B7280", marginBottom: 20 }}>
          Pilih pelanggan untuk menerima kupon ini
        </p>

        <input
          placeholder="Cari nama atau nomor…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{
            width: "100%",
            padding: "10px 14px",
            borderRadius: 10,
            border: "1px solid #D1D5DB",
            marginBottom: 16,
            fontSize: 13,
            outline: "none",
            boxSizing: "border-box",
          }}
        />

        <div style={{
          maxHeight: 300,
          overflowY: "auto",
          border: "1px solid #E5E7EB",
          borderRadius: 12,
          marginBottom: 20,
        }}>
          {filtered.length === 0 ? (
            <p style={{
              textAlign: "center",
              padding: 20,
              color: "#9CA3AF",
              margin: 0,
              fontSize: 13,
            }}>
              Tidak ada pelanggan
            </p>
          ) : (
            filtered.map((c) => {
              const checked = selected.includes(c.id);
              return (
                <div
                  key={c.id}
                  onClick={() => toggle(c.id)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    padding: "12px 14px",
                    borderBottom: "1px solid #F3F4F6",
                    cursor: "pointer",
                    background: checked ? "#F0FDF4" : "white",
                  }}
                >
                  <div style={{
                    width: 18,
                    height: 18,
                    borderRadius: 5,
                    border: `2px solid ${checked ? GREEN : "#D1D5DB"}`,
                    background: checked ? GREEN : "white",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}>
                    {checked && <span style={{ color: "white", fontSize: 11, fontWeight: 900 }}>✓</span>}
                  </div>
                  <div style={{ flex: 1 }}>
                    <p style={{ margin: 0, fontWeight: 700, fontSize: 13, color: GREEN }}>
                      {c.name || "Tanpa Nama"}
                    </p>
                    <p style={{ margin: 0, fontSize: 11, color: "#9CA3AF" }}>
                      +{c.phone}
                    </p>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div style={{
          display: "flex",
          gap: 12,
          alignItems: "center",
          marginBottom: 20,
        }}>
          <span style={{ fontSize: 13, fontWeight: 700, color: "#6B7280" }}>
            {selected.length} dipilih
          </span>
        </div>

        <div style={{ display: "flex", gap: 12 }}>
          <button
            onClick={handleSend}
            disabled={sending}
            style={{
              flex: 1,
              padding: "12px 0",
              background: GREEN,
              color: "white",
              border: "none",
              borderRadius: 12,
              fontWeight: 800,
              cursor: sending ? "not-allowed" : "pointer",
              opacity: sending ? 0.6 : 1,
            }}
          >
            {sending ? "Mengirim…" : "📨 Kirim"}
          </button>
          <button
            onClick={onClose}
            style={{
              flex: 1,
              padding: "12px 0",
              background: "#F3F4F6",
              color: "#374151",
              border: "none",
              borderRadius: 12,
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            Batal
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────
export default function CouponsPage() {
  const [business, setBusiness] = useState<Business | null>(null);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loyalCustomers, setLoyalCustomers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [sendingCouponId, setSendingCouponId] = useState<string | null>(null);
  const [showSendModal, setShowSendModal] = useState<string | null>(null);

  // Load business
  useEffect(() => {
    authApi
      .me()
      .then((res) => setBusiness(res.data))
      .catch(() => toast.error("Gagal memuat data bisnis"))
      .finally(() => setLoading(false));
  }, []);

  // Load coupons & loyal customers
  const loadCoupons = useCallback(async () => {
    if (!business) return;
    try {
      // TODO: Replace with actual API calls when routes are ready
      // const couponsRes = await api.get("/coupons/");
      // const customersRes = await api.get("/coupons/loyal/customers");
      // setCoupons(couponsRes.data);
      // setLoyalCustomers(customersRes.data);
      setCoupons([]);
      setLoyalCustomers([]);
    } catch (err) {
      toast.error("Gagal memuat kupon");
    }
  }, [business]);

  useEffect(() => {
    loadCoupons();
  }, [loadCoupons]);

  const handleToggleCoupons = async (enabled: boolean) => {
    if (!business) return;
    try {
      await authApi.updateSettings({ coupons_enabled: enabled });
      setBusiness({ ...business, coupons_enabled: enabled });
      toast.success(enabled ? "✅ Kupon diaktifkan" : "❌ Kupon dinonaktifkan");
    } catch {
      toast.error("Gagal mengubah pengaturan");
    }
  };

  const handleSaveCoupon = async (data: any) => {
    SetSaving(true);
    try {
      // TODO: Replace with actual API calls
      // if (editingId) {
      //   await api.patch(`/coupons/${editingId}`, data);
      // } else {
      //   await api.post("/coupons/", data);
      // }
      toast.success("Kupon berhasil disimpan!");
      setShowForm(false);
      setEditingId(null);
      loadCoupons();
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || "Gagal menyimpan kupon");
    } finally {
      SetSaving(false);
    }
  };

  const handleGenerateCode = async (): Promise<string> => {
    // Generate random code
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    let code = "";
    for (let i = 0; i < 8; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
  };

  const handleDeleteCoupon = async (id: string) => {
    if (!confirm("Hapus kupon ini?")) return;
    try {
      // TODO: await api.delete(`/coupons/${id}`);
      toast.success("Kupon dihapus");
      loadCoupons();
    } catch {
      toast.error("Gagal menghapus kupon");
    }
  };

  const handleSendCoupon = async (couponId: string, customerIds: string[]) => {
    setSendingCouponId(couponId);
    try {
      // TODO: await api.post(`/coupons/${couponId}/send`, { customer_ids: customerIds });
      toast.success(`Kupon dikirim ke ${customerIds.length} pelanggan`);
      setShowSendModal(null);
      loadCoupons();
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || "Gagal mengirim kupon");
    } finally {
      setSendingCouponId(null);
    }
  };

  if (loading) return null;
  if (!business) return <p>Gagal memuat data</p>;

  return (
    <div style={{ maxWidth: 1000, margin: "0 auto" }}>
      {/* Enable toggle */}
      <Card>
        <SectionTitle icon="🎟️" title="Sistem Kupon" />
        <Toggle
          checked={business.coupons_enabled ?? false}
          onChange={handleToggleCoupons}
          label="Aktifkan Sistem Kupon"
          desc={
            (business.coupons_enabled ?? false)
              ? "✅ Pelanggan dapat menggunakan kupon"
              : "❌ Fitur kupon dinonaktifkan"
          }
        />
      </Card>

      {(business.coupons_enabled ?? false) && (
        <>
          {/* Coupon list */}
          <Card>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
              <SectionTitle icon="📋" title="Daftar Kupon" />
              <button
                onClick={() => { setEditingId(null); setShowForm(true); }}
                style={{
                  padding: "10px 20px",
                  background: GREEN,
                  color: "white",
                  border: "none",
                  borderRadius: 12,
                  fontWeight: 800,
                  cursor: "pointer",
                  fontSize: 14,
                }}
              >
                + Kupon Baru
              </button>
            </div>

            {coupons.length === 0 ? (
              <div style={{
                textAlign: "center",
                padding: 40,
                background: "#F9FAFB",
                borderRadius: 16,
                border: "1px dashed #D1D5DB",
              }}>
                <p style={{ fontSize: 32, margin: "0 0 8px" }}>🎟️</p>
                <p style={{ fontWeight: 700, color: GREEN, margin: "0 0 4px" }}>Belum ada kupon</p>
                <p style={{ color: "#9CA3AF", fontSize: 13, margin: 0 }}>
                  Buat kupon pertama Anda untuk mulai program loyalitas
                </p>
              </div>
            ) : (
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse" }}>
                  <thead>
                    <tr style={{ borderBottom: "2px solid #E5E7EB" }}>
                      <th style={{ textAlign: "left", padding: 12, fontWeight: 700, color: "#6B7280" }}>Kode</th>
                      <th style={{ textAlign: "left", padding: 12, fontWeight: 700, color: "#6B7280" }}>Tipe</th>
                      <th style={{ textAlign: "left", padding: 12, fontWeight: 700, color: "#6B7280" }}>Diskon</th>
                      <th style={{ textAlign: "left", padding: 12, fontWeight: 700, color: "#6B7280" }}>Min Pembelian</th>
                      <th style={{ textAlign: "left", padding: 12, fontWeight: 700, color: "#6B7280" }}>Penggunaan</th>
                      <th style={{ textAlign: "center", padding: 12, fontWeight: 700, color: "#6B7280" }}>Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {coupons.map((coupon) => (
                      <tr key={coupon.id} style={{ borderBottom: "1px solid #E5E7EB" }}>
                        <td style={{ padding: 12 }}>
                          <span style={{ fontWeight: 700, color: GREEN }}>
                            {coupon.code}
                          </span>
                        </td>
                        <td style={{ padding: 12 }}>
                          <CouponTypeBadge type={coupon.coupon_type} />
                        </td>
                        <td style={{ padding: 12 }}>
                          <DiscountDisplay type={coupon.discount_type} value={coupon.discount_value} />
                        </td>
                        <td style={{ padding: 12, fontSize: 13, color: "#6B7280" }}>
                          {coupon.minimum_purchase ? formatCurrency(coupon.minimum_purchase) : "—"}
                        </td>
                        <td style={{ padding: 12, fontSize: 13, color: "#6B7280" }}>
                          {coupon.times_used}/{coupon.max_uses || "∞"}
                        </td>
                        <td style={{ padding: 12, textAlign: "center" }}>
                          <div style={{ display: "flex", gap: 8, justifyContent: "center" }}>
                            <button
                              onClick={() => setShowSendModal(coupon.id)}
                              style={{
                                padding: "6px 12px",
                                background: TEAL,
                                color: "white",
                                border: "none",
                                borderRadius: 8,
                                fontSize: 11,
                                fontWeight: 700,
                                cursor: "pointer",
                              }}
                            >
                              📨
                            </button>
                            <button
                              onClick={() => setEditingId(coupon.id as any)}
                              style={{
                                padding: "6px 12px",
                                background: "#F3F4F6",
                                color: "#374151",
                                border: "none",
                                borderRadius: 8,
                                fontSize: 11,
                                fontWeight: 700,
                                cursor: "pointer",
                              }}
                            >
                              ✏️
                            </button>
                            <button
                              onClick={() => handleDeleteCoupon(coupon.id as any)}
                              style={{
                                padding: "6px 12px",
                                background: "#FEE2E2",
                                color: "#DC2626",
                                border: "none",
                                borderRadius: 8,
                                fontSize: 11,
                                fontWeight: 700,
                                cursor: "pointer",
                              }}
                            >
                              🗑️
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>

          {/* Loyal customers */}
          <Card>
            <SectionTitle icon="👥" title="Pelanggan Paling Setia" />
            {loyalCustomers.length === 0 ? (
              <p style={{ textAlign: "center", color: "#9CA3AF", margin: 0 }}>
                Belum ada pelanggan dengan pesanan
              </p>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {loyalCustomers.map((customer) => (
                  <div
                    key={customer.id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      padding: "12px 14px",
                      background: "#F9FAFB",
                      borderRadius: 12,
                      border: "1px solid #E5E7EB",
                    }}
                  >
                    <div style={{ flex: 1 }}>
                      <p style={{ fontWeight: 700, color: GREEN, margin: 0, fontSize: 13 }}>
                        {customer.name || "Tanpa Nama"}
                      </p>
                      <p style={{ fontSize: 11, color: "#9CA3AF", margin: "2px 0 0" }}>
                        +{customer.phone} · {customer.order_count} pesanan
                      </p>
                    </div>
                    <button
                      onClick={() => setShowSendModal("temp")}
                      style={{
                        padding: "6px 14px",
                        background: GOLD,
                        color: "white",
                        border: "none",
                        borderRadius: 8,
                        fontSize: 12,
                        fontWeight: 700,
                        cursor: "pointer",
                      }}
                    >
                      📨 Kirim
                    </button>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </>
      )}

      {/* Modals */}
      {showForm && (
        <CouponModal
          onClose={() => { setShowForm(false); setEditingId(null); }}
          onSave={handleSaveCoupon}
          onGenerateCode={handleGenerateCode}
          saving={saving}
          editingId={editingId ?? undefined}
        />
      )}

      {showSendModal && coupons.find((c) => c.id === showSendModal) && (
        <SendCouponModal
          coupon={coupons.find((c) => c.id === showSendModal)!}
          customers={loyalCustomers}
          onSend={(customerIds) => handleSendCoupon(showSendModal, customerIds)}
          onClose={() => setShowSendModal(null)}
          sending={sendingCouponId === showSendModal}
        />
      )}
    </div>
  );
}