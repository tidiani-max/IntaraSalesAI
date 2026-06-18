"use client";
import { useState, useEffect, useCallback, useRef } from "react";
import { Business, Coupon } from "@/types";
import { authApi, couponsApi } from "@/lib/api";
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
  const [sendToCustomer, setSendToCustomer] = useState<any | null>(null);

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
        maxHeight: "90vh",
        overflowY: "auto",
      }}>
        <h3 style={{ margin: "0 0 24px", color: GREEN, fontSize: 18, fontWeight: 800 }}>
          {editingId ? "Edit Kupon" : "Kupon Baru"}
        </h3>

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: 20 }}>
            <label style={labelStyle}>Kode Kupon *</label>
            <div style={{ display: "flex", gap: 8 }}>
              <input
                type="text"
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                placeholder="PROMO2024"
                style={inputStyle}
              />
              <button
                type="button"
                onClick={handleGenerateCode}
                disabled={generatingCode}
                style={{
                  padding: "10px 14px",
                  background: TEAL,
                  color: "white",
                  border: "none",
                  borderRadius: 10,
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: generatingCode ? "not-allowed" : "pointer",
                  whiteSpace: "nowrap",
                  opacity: generatingCode ? 0.6 : 1,
                }}
              >
                {generatingCode ? "..." : "🎲 Acak"}
              </button>
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 20 }}>
            <div>
              <label style={labelStyle}>Tipe Kupon *</label>
              <select
                value={form.coupon_type}
                onChange={(e) => setForm({ ...form, coupon_type: e.target.value as any })}
                style={inputStyle as any}
              >
                <option value="loyalty">🎁 Loyalitas</option>
                <option value="referral">👥 Referral</option>
              </select>
            </div>
            <div>
              <label style={labelStyle}>Tipe Diskon *</label>
              <select
                value={form.discount_type}
                onChange={(e) => setForm({ ...form, discount_type: e.target.value as any })}
                style={inputStyle as any}
              >
                <option value="amount">Rp Jumlah</option>
                <option value="percentage">% Persen</option>
              </select>
            </div>
          </div>

          <div style={{ marginBottom: 20 }}>
            <label style={labelStyle}>Nilai Diskon *</label>
            <input
              type="number"
              value={form.discount_value}
              onChange={(e) => setForm({ ...form, discount_value: e.target.value })}
              placeholder={form.discount_type === "percentage" ? "15" : "50000"}
              style={inputStyle}
            />
          </div>

          <div style={{ marginBottom: 20 }}>
            <label style={labelStyle}>Minimum Pembelian (Rp)</label>
            <input
              type="number"
              value={form.minimum_purchase}
              onChange={(e) => setForm({ ...form, minimum_purchase: e.target.value })}
              placeholder="100000"
              style={inputStyle}
            />
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 20 }}>
            <div>
              <label style={labelStyle}>Tanggal Kadaluarsa</label>
              <input
                type="date"
                value={form.expiry_date}
                onChange={(e) => setForm({ ...form, expiry_date: e.target.value })}
                style={inputStyle}
              />
            </div>
            <div>
              <label style={labelStyle}>Maksimal Penggunaan</label>
              <input
                type="number"
                value={form.max_uses}
                onChange={(e) => setForm({ ...form, max_uses: e.target.value })}
                placeholder="Tidak terbatas"
                style={inputStyle}
              />
            </div>
          </div>

          {form.coupon_type === "referral" && (
            <div style={{ marginBottom: 20 }}>
              <label style={labelStyle}>Threshold Referral (jumlah referral)</label>
              <input
                type="number"
                value={form.referral_threshold}
                onChange={(e) => setForm({ ...form, referral_threshold: e.target.value })}
                placeholder="5"
                style={inputStyle}
              />
            </div>
          )}

          <div style={{ display: "flex", gap: 12 }}>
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

// ── Send Coupon Modal ─────────────────────────────────────────────────────────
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
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const toggleCustomer = (id: string) => {
    const newSelected = new Set(selected);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelected(newSelected);
  };

  const toggleAll = () => {
    if (selected.size === customers.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(customers.map((c) => c.id)));
    }
  };

  const handleSend = () => {
    if (selected.size === 0) {
      toast.error("Pilih minimal 1 pelanggan");
      return;
    }
    onSend(Array.from(selected));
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
        maxHeight: "90vh",
        overflowY: "auto",
      }}>
        <h3 style={{ margin: "0 0 8px", color: GREEN, fontSize: 18, fontWeight: 800 }}>
          📨 Kirim "{coupon.code}"
        </h3>
        <p style={{ margin: "0 0 20px", color: "#6B7280", fontSize: 13 }}>
          Pilih pelanggan penerima kupon ini
        </p>

        <div style={{
          padding: "12px 14px",
          background: "#F9FAFB",
          borderRadius: 12,
          marginBottom: 16,
          cursor: "pointer",
          display: "flex",
          alignItems: "center",
          gap: 10,
        }}>
          <input
            type="checkbox"
            checked={selected.size === customers.length && customers.length > 0}
            onChange={toggleAll}
            style={{ cursor: "pointer" }}
          />
          <label style={{ flex: 1, margin: 0, fontWeight: 700, cursor: "pointer" }}>
            Pilih Semua ({customers.length})
          </label>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 20, maxHeight: 300, overflowY: "auto" }}>
          {customers.map((customer) => (
            <div
              key={customer.id}
              style={{
                padding: "12px 14px",
                background: "#F9FAFB",
                borderRadius: 12,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: 10,
                border: selected.has(customer.id) ? "2px solid " + GREEN : "1px solid #E5E7EB",
              }}
            >
              <input
                type="checkbox"
                checked={selected.has(customer.id)}
                onChange={() => toggleCustomer(customer.id)}
                style={{ cursor: "pointer" }}
              />
              <div style={{ flex: 1 }}>
                <p style={{ fontWeight: 700, color: GREEN, margin: 0, fontSize: 13 }}>
                  {customer.name || "Tanpa Nama"}
                </p>
                <p style={{ fontSize: 11, color: "#9CA3AF", margin: "2px 0 0" }}>
                  +{customer.phone}
                </p>
              </div>
              <span style={{ fontSize: 11, color: "#6B7280" }}>
                {customer.order_count} pesanan
              </span>
            </div>
          ))}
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

  // ✅ FIX #1: Load business AND coupons in proper sequence
  useEffect(() => {
    const loadInitialData = async () => {
      try {
        // Step 1: Load business data first
        const businessRes = await authApi.me();
        const businessData = businessRes.data as Business;
        setBusiness(businessData);

        // Step 2: Load coupons (now business data exists)
        if (businessData?.id) {
          const [couponsRes, customersRes] = await Promise.all([
            couponsApi.list(),
            couponsApi.loyalCustomers(),
          ]);
          setCoupons(couponsRes.data);
          setLoyalCustomers(customersRes.data);
        }
      } catch (err) {
        console.error("Failed to load initial data:", err);
        toast.error("Gagal memuat data bisnis");
      } finally {
        setLoading(false);
      }
    };

    loadInitialData();
  }, []);

  const loadCoupons = useCallback(async () => {
    try {
      const [couponsRes, customersRes] = await Promise.all([
        couponsApi.list(),
        couponsApi.loyalCustomers(),
      ]);
      setCoupons(couponsRes.data);
      setLoyalCustomers(customersRes.data);
    } catch (err) {
      console.error("Failed to load coupons:", err);
      toast.error("Gagal memuat kupon");
    }
  }, []);

  const handleToggleCoupons = async (enabled: boolean) => {
    if (!business) return;
    try {
      await authApi.updateSettings({ coupons_enabled: enabled });
      setBusiness({ ...business, coupons_enabled: enabled });
      toast.success(enabled ? "✅ Kupon diaktifkan" : "❌ Kupon dinonaktifkan");
    } catch (err) {
      console.error("Failed to toggle coupons:", err);
      toast.error("Gagal mengubah pengaturan");
    }
  };

  const handleSaveCoupon = async (data: any) => {
    setSaving(true);
    try {
      if (editingId) {
        await couponsApi.update(editingId, data);
      } else {
        await couponsApi.create(data);
      }
      toast.success("Kupon berhasil disimpan!");
      setShowForm(false);
      setEditingId(null);
      await loadCoupons();
    } catch (err: any) {
      console.error("Failed to save coupon:", err);
      toast.error(err?.response?.data?.detail || "Gagal menyimpan kupon");
    } finally {
      setSaving(false);
    }
  };

  const handleGenerateCode = async (): Promise<string> => {
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    let code = "";
    for (let i = 0; i < 8; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
  };

  // ✅ FIX #2: Enhanced delete with better error handling
  const handleDeleteCoupon = async (id: string) => {
    if (!confirm("Hapus kupon ini?")) {
      console.log("Delete cancelled by user");
      return;
    }

    try {
      console.log("Deleting coupon:", id);
      await couponsApi.delete(id);
      toast.success("Kupon dihapus");
      await loadCoupons();
    } catch (err: any) {
      console.error("Delete failed:", err);
      const errorMsg = err?.response?.data?.detail || err?.message || "Gagal menghapus kupon";
      toast.error(`Gagal menghapus kupon: ${errorMsg}`);
    }
  };

  const handleSendCoupon = async (couponId: string, customerIds: string[]) => {
    setSendingCouponId(couponId);
    try {
      await couponsApi.send(couponId, customerIds);
      toast.success(`Kupon dikirim ke ${customerIds.length} pelanggan`);
      setShowSendModal(null);
      await loadCoupons();
    } catch (err: any) {
      console.error("Failed to send coupon:", err);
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
                    onClick={() => setShowSendModal("loyalty-to-" + customer.id)}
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