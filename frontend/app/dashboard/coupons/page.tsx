"use client";
import { useState, useEffect, useCallback, useRef } from "react";
import { Business, Coupon } from "@/types";
import { authApi, couponsApi } from "@/lib/api";
import toast from "react-hot-toast";
import {
  Ticket, ClipboardList, Users, Gift, Dices, Send, Edit2, Trash2, CheckCircle, Plus, X, BoxSelect,
  Check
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
      background: C.white,
      borderRadius: 24,
      border: `1px solid ${C.border}`,
      padding: 32,
      marginBottom: 24,
      boxShadow: "0 4px 24px rgba(0,0,0,0.03)",
    }}>
      {children}
    </div>
  );
}

// ── Section title ─────────────────────────────────────────────────────────────
function SectionTitle({ icon, title }: { icon: React.ReactNode; title: string }) {
  return (
    <h2 style={{
      fontFamily: "'Plus Jakarta Sans', sans-serif",
      fontSize: 22,
      fontWeight: 800,
      color: C.text,
      marginBottom: 24,
      display: "flex",
      alignItems: "center",
      gap: 12,
      letterSpacing: "-0.01em",
      margin: "0 0 24px"
    }}>
      {icon} {title}
    </h2>
  );
}

// ── Toggle switch ─────────────────────────────────────────────────────────────
function Toggle({ checked, onChange, label, desc }: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  desc?: React.ReactNode;
}) {
  return (
    <div
      onClick={() => onChange(!checked)}
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "20px 24px",
        borderRadius: 20,
        background: checked ? C.tealLight : C.white,
        border: `2px solid ${checked ? C.tealBorder : C.border}`,
        cursor: "pointer",
        transition: "all 0.2s",
      }}
    >
      <div>
        <p style={{ fontWeight: 800, color: checked ? C.teal : C.text, fontSize: 16, margin: 0 }}>
          {label}
        </p>
        {desc && <p style={{ fontSize: 13, color: C.muted, margin: "6px 0 0", fontWeight: 500 }}>
          {desc}
        </p>}
      </div>
      <div style={{
        width: 52,
        height: 32,
        borderRadius: 100,
        background: checked ? C.teal : C.muted,
        position: "relative",
        transition: "background 0.3s",
        flexShrink: 0,
      }}>
        <div style={{
          position: "absolute",
          top: 4,
          left: checked ? 24 : 4,
          width: 24,
          height: 24,
          borderRadius: "50%",
          background: C.white,
          transition: "left 0.3s cubic-bezier(0.4, 0.0, 0.2, 1)",
          boxShadow: "0 2px 4px rgba(0,0,0,0.1)",
        }} />
      </div>
    </div>
  );
}

// ── Coupon type badge ─────────────────────────────────────────────────────────
function CouponTypeBadge({ type }: { type: "loyalty" | "referral" }) {
  const colors = {
    loyalty: { bg: C.emeraldLight, text: C.emerald, label: "Loyalitas", icon: <Gift size={12} />, border: C.emeraldBorder },
    referral: { bg: C.blueLight, text: C.blue, label: "Referral", icon: <Users size={12} />, border: C.blueBorder },
  };
  const color = colors[type];
  return (
    <span style={{
      background: color.bg,
      color: color.text,
      border: `1px solid ${color.border}`,
      padding: "4px 12px",
      borderRadius: 100,
      fontSize: 12,
      fontWeight: 800,
      display: "inline-flex",
      alignItems: "center",
      gap: 6,
    }}>
      {color.icon} {color.label}
    </span>
  );
}

// ── Discount display ──────────────────────────────────────────────────────────
function DiscountDisplay({ type, value }: { type: "amount" | "percentage"; value: number }) {
  if (type === "percentage") {
    return <span style={{ fontWeight: 800, color: C.teal, fontSize: 15 }}>{value}%</span>;
  }
  return <span style={{ fontWeight: 800, color: C.teal, fontSize: 15 }}>{formatCurrency(value)}</span>;
}

// ── Create/Edit Modal ─────────────────────────────────────────────────────────
function CouponModal({
  onClose,
  onSave,
  onGenerateCode,
  saving,
  editingId,
  coupon,
}: {
  onClose: () => void;
  onSave: (data: any) => void;
  onGenerateCode: () => Promise<string>;
  saving: boolean;
  editingId?: string;
  coupon?: Coupon | null;
}) {
  const [form, setForm] = useState({
    code: coupon?.code ?? "",
    coupon_type: (coupon?.coupon_type ?? "loyalty") as "loyalty" | "referral",
    discount_type: (coupon?.discount_type ?? "amount") as "amount" | "percentage",
    discount_value: coupon?.discount_value != null ? String(coupon.discount_value) : "",
    minimum_purchase: coupon?.minimum_purchase != null ? String(coupon.minimum_purchase) : "",
    expiry_date: coupon?.expiry_date ? coupon.expiry_date.split("T")[0] : "",
    max_uses: coupon?.max_uses != null ? String(coupon.max_uses) : "",
    is_active: coupon?.is_active ?? true,
   referral_threshold: coupon?.referral_threshold != null ? String(coupon.referral_threshold) : "",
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
    padding: "12px 16px",
    borderRadius: 12,
    border: `1px solid ${C.border}`,
    fontSize: 14,
    outline: "none",
    boxSizing: "border-box",
    transition: "border-color 0.2s",
    fontFamily: "inherit"
  };

  const labelStyle: React.CSSProperties = {
    display: "block",
    fontSize: 13,
    fontWeight: 800,
    color: C.text,
    marginBottom: 8,
  };

  return (
    <div style={{
      position: "fixed",
      inset: 0,
      background: "rgba(15, 23, 42, 0.6)",
      backdropFilter: "blur(4px)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      zIndex: 100,
      animation: "fadeIn 0.2s ease"
    }}>
      <style>{`
        @keyframes fadeIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
      `}</style>
      <div style={{
        background: C.white,
        borderRadius: 24,
        padding: 36,
        width: "100%",
        maxWidth: 540,
        maxHeight: "90vh",
        overflowY: "auto",
        boxShadow: "0 24px 64px rgba(0,0,0,0.2)",
        animation: "fadeIn 0.3s ease",
        position: "relative"
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 28 }}>
          <h3 style={{ margin: 0, color: C.text, fontSize: 22, fontWeight: 800, display: "flex", alignItems: "center", gap: 10 }}>
            {editingId ? <Edit2 size={24} color={C.teal} /> : <Plus size={24} color={C.teal} />} 
            {editingId ? "Edit Kupon" : "Kupon Baru"}
          </h3>
          <button onClick={onClose} style={{ background: C.bg, border: "none", borderRadius: "50%", width: 36, height: 36, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: C.muted, transition: "background 0.2s" }} onMouseEnter={e => e.currentTarget.style.background = C.border} onMouseLeave={e => e.currentTarget.style.background = C.bg}>
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: 24 }}>
            <label style={labelStyle}>Kode Kupon <span style={{ color: C.red }}>*</span></label>
            <div style={{ display: "flex", gap: 12 }}>
              <input
                type="text"
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                placeholder="PROMO2024"
                style={inputStyle}
                onFocus={e => e.target.style.borderColor = C.teal}
                onBlur={e => e.target.style.borderColor = C.border}
              />
              <button
                type="button"
                onClick={handleGenerateCode}
                disabled={generatingCode}
                style={{
                  padding: "0 20px",
                  background: C.bg,
                  color: C.text,
                  border: `1px solid ${C.border}`,
                  borderRadius: 12,
                  fontSize: 14,
                  fontWeight: 800,
                  cursor: generatingCode ? "not-allowed" : "pointer",
                  whiteSpace: "nowrap",
                  opacity: generatingCode ? 0.6 : 1,
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  transition: "background 0.2s"
                }}
                onMouseEnter={e => !generatingCode && (e.currentTarget.style.background = C.border)}
                onMouseLeave={e => !generatingCode && (e.currentTarget.style.background = C.bg)}
              >
                <Dices size={18} /> {generatingCode ? "..." : "Acak"}
              </button>
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, marginBottom: 24 }}>
            <div>
              <label style={labelStyle}>Tipe Kupon <span style={{ color: C.red }}>*</span></label>
              <select
                value={form.coupon_type}
                onChange={(e) => setForm({ ...form, coupon_type: e.target.value as any })}
                style={{ ...inputStyle, background: C.white }}
                onFocus={e => e.target.style.borderColor = C.teal}
                onBlur={e => e.target.style.borderColor = C.border}
              >
                <option value="loyalty">🎁 Loyalitas</option>
                <option value="referral">👥 Referral</option>
              </select>
            </div>
            <div>
              <label style={labelStyle}>Tipe Diskon <span style={{ color: C.red }}>*</span></label>
              <select
                value={form.discount_type}
                onChange={(e) => setForm({ ...form, discount_type: e.target.value as any })}
                style={{ ...inputStyle, background: C.white }}
                onFocus={e => e.target.style.borderColor = C.teal}
                onBlur={e => e.target.style.borderColor = C.border}
              >
                <option value="amount">Rp Jumlah</option>
                <option value="percentage">% Persen</option>
              </select>
            </div>
          </div>

          <div style={{ marginBottom: 24 }}>
            <label style={labelStyle}>Nilai Diskon <span style={{ color: C.red }}>*</span></label>
            <input
              type="number"
              value={form.discount_value}
              onChange={(e) => setForm({ ...form, discount_value: e.target.value })}
              placeholder={form.discount_type === "percentage" ? "15" : "50000"}
              style={inputStyle}
              onFocus={e => e.target.style.borderColor = C.teal}
              onBlur={e => e.target.style.borderColor = C.border}
            />
          </div>

          <div style={{ marginBottom: 24 }}>
            <label style={labelStyle}>Minimum Pembelian (Rp)</label>
            <input
              type="number"
              value={form.minimum_purchase}
              onChange={(e) => setForm({ ...form, minimum_purchase: e.target.value })}
              placeholder="100000"
              style={inputStyle}
              onFocus={e => e.target.style.borderColor = C.teal}
              onBlur={e => e.target.style.borderColor = C.border}
            />
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, marginBottom: 24 }}>
            <div>
              <label style={labelStyle}>Tanggal Kadaluarsa</label>
              <input
                type="date"
                value={form.expiry_date}
                onChange={(e) => setForm({ ...form, expiry_date: e.target.value })}
                style={inputStyle}
                onFocus={e => e.target.style.borderColor = C.teal}
                onBlur={e => e.target.style.borderColor = C.border}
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
                onFocus={e => e.target.style.borderColor = C.teal}
                onBlur={e => e.target.style.borderColor = C.border}
              />
            </div>
          </div>

          {form.coupon_type === "referral" && (
            <div style={{ marginBottom: 24 }}>
              <label style={labelStyle}>Threshold Referral (jumlah referral)</label>
              <input
                type="number"
                value={form.referral_threshold}
                onChange={(e) => setForm({ ...form, referral_threshold: e.target.value })}
                placeholder="5"
                style={inputStyle}
                onFocus={e => e.target.style.borderColor = C.teal}
                onBlur={e => e.target.style.borderColor = C.border}
              />
            </div>
          )}

          <div style={{ marginBottom: 24 }}>
            <Toggle
              checked={form.is_active}
              onChange={(v) => setForm({ ...form, is_active: v })}
              label="Kupon Aktif"
              desc={form.is_active ? "Kupon ini dapat digunakan pelanggan" : "Kupon ini dinonaktifkan"}
            />
          </div>

          <div style={{ display: "flex", gap: 16, marginTop: 32 }}>
            <button
              type="submit"
              disabled={saving}
              style={{
                flex: 1,
                padding: "14px 0",
                background: C.teal,
                color: C.white,
                border: "none",
                borderRadius: 100,
                fontWeight: 800,
                fontSize: 15,
                cursor: saving ? "not-allowed" : "pointer",
                opacity: saving ? 0.7 : 1,
                boxShadow: "0 4px 12px rgba(13,148,136,0.2)"
              }}
            >
              {saving ? "Menyimpan…" : "Simpan Kupon"}
            </button>
            <button
              type="button"
              onClick={onClose}
              style={{
                flex: 1,
                padding: "14px 0",
                background: C.bg,
                color: C.text,
                border: `1px solid ${C.border}`,
                borderRadius: 100,
                fontWeight: 800,
                fontSize: 15,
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

// ── Send Coupon Modal ─────────────────────────────────────────────────────────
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
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "loyal" | "new">("all");

  const filtered = customers.filter((c) => {
    const matchesSearch =
      (c.name ?? "").toLowerCase().includes(search.toLowerCase()) ||
      (c.phone ?? "").includes(search);
    const matchesFilter =
      filter === "all" ? true :
      filter === "loyal" ? c.order_count > 0 :
      c.order_count === 0;
    return matchesSearch && matchesFilter;
  });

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
    const filteredIds = filtered.map((c) => c.id);
    const allFilteredSelected = filteredIds.length > 0 && filteredIds.every((id) => selected.has(id));
    const newSelected = new Set(selected);
    if (allFilteredSelected) {
      filteredIds.forEach((id) => newSelected.delete(id));
    } else {
      filteredIds.forEach((id) => newSelected.add(id));
    }
    setSelected(newSelected);
  };

  const handleSend = () => {
    if (selected.size === 0) {
      toast.error("Pilih minimal 1 pelanggan");
      return;
    }
    onSend(Array.from(selected));
  };

  const allFilteredSelected = filtered.length > 0 && filtered.every((c) => selected.has(c.id));

  return (
    <div style={{
      position: "fixed",
      inset: 0,
      background: "rgba(15, 23, 42, 0.6)",
      backdropFilter: "blur(4px)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      zIndex: 100,
      animation: "fadeIn 0.2s ease"
    }}>
      <style>{`
        @keyframes fadeIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
      `}</style>
      <div style={{
        background: C.white,
        borderRadius: 24,
        padding: 36,
        width: "100%",
        maxWidth: 520,
        maxHeight: "90vh",
        overflowY: "auto",
        boxShadow: "0 24px 64px rgba(0,0,0,0.2)",
        animation: "fadeIn 0.3s ease",
        position: "relative"
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
          <div>
            <h3 style={{ margin: "0 0 4px", color: C.text, fontSize: 22, fontWeight: 800, display: "flex", alignItems: "center", gap: 10 }}>
              <Send size={24} color={C.blue} /> Kirim Kupon
            </h3>
            <p style={{ margin: 0, color: C.muted, fontSize: 14, fontWeight: 500 }}>
              Pilih pelanggan penerima kupon <strong style={{ color: C.text }}>"{coupon.code}"</strong>
            </p>
          </div>
          <button onClick={onClose} style={{ background: C.bg, border: "none", borderRadius: "50%", width: 36, height: 36, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: C.muted, transition: "background 0.2s" }} onMouseEnter={e => e.currentTarget.style.background = C.border} onMouseLeave={e => e.currentTarget.style.background = C.bg}>
            <X size={20} />
          </button>
        </div>

        {/* Search */}
        <input
          placeholder="Cari nama atau nomor…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{
            width: "100%", border: `1px solid ${C.border}`, borderRadius: 12,
            padding: "12px 16px", fontSize: 14, outline: "none", boxSizing: "border-box",
            marginBottom: 12, transition: "border-color 0.2s", fontFamily: "inherit"
          }}
          onFocus={e => e.target.style.borderColor = C.blue}
          onBlur={e => e.target.style.borderColor = C.border}
        />

        {/* Filter tabs */}
        <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
          {([
            { key: "all", label: "Semua" },
            { key: "loyal", label: "Pelanggan Setia" },
            { key: "new", label: "Belum Pesan" },
          ] as const).map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setFilter(f.key)}
              style={{
                padding: "8px 16px", borderRadius: 100, fontSize: 13, fontWeight: 800,
                border: `1px solid ${filter === f.key ? C.blue : C.border}`,
                background: filter === f.key ? C.blueLight : C.white,
                color: filter === f.key ? C.blue : C.muted,
                cursor: "pointer", transition: "all 0.2s"
              }}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div style={{
          padding: "16px 20px",
          background: C.bg,
          borderRadius: 16,
          marginBottom: 20,
          cursor: "pointer",
          display: "flex",
          alignItems: "center",
          gap: 16,
          border: `1px solid ${C.border}`
        }} onClick={toggleAll}>
          <div style={{
            width: 20, height: 20, borderRadius: 6,
            border: `2px solid ${allFilteredSelected ? C.blue : C.border}`,
            background: allFilteredSelected ? C.blue : "transparent",
            display: "flex", alignItems: "center", justifyContent: "center", transition: "all 0.2s"
          }}>
            {allFilteredSelected && <Check size={14} color={C.white} strokeWidth={3} />}
          </div>
          <label style={{ flex: 1, margin: 0, fontWeight: 800, cursor: "pointer", color: C.text, fontSize: 14 }}>
            Pilih Semua ({filtered.length}) — {selected.size} dipilih total
          </label>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 24, maxHeight: 320, overflowY: "auto", paddingRight: 4 }}>
          {filtered.length === 0 ? (
            <p style={{ textAlign: "center", color: C.muted, fontSize: 14, fontWeight: 600, padding: "24px 0" }}>
              Tidak ada pelanggan yang cocok
            </p>
          ) : filtered.map((customer) => (
            <div
              key={customer.id}
              onClick={() => toggleCustomer(customer.id)}
              style={{
                padding: "16px 20px",
                background: selected.has(customer.id) ? C.blueLight : C.white,
                borderRadius: 16,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: 16,
                border: selected.has(customer.id) ? `2px solid ${C.blueBorder}` : `1px solid ${C.border}`,
                transition: "all 0.2s"
              }}
            >
              <div style={{
                width: 20, height: 20, borderRadius: 6,
                border: `2px solid ${selected.has(customer.id) ? C.blue : C.border}`,
                background: selected.has(customer.id) ? C.blue : "transparent",
                display: "flex", alignItems: "center", justifyContent: "center", transition: "all 0.2s"
              }}>
                {selected.has(customer.id) && <Check size={14} color={C.white} strokeWidth={3} />}
              </div>
              <div style={{ flex: 1 }}>
                <p style={{ fontWeight: 800, color: C.text, margin: 0, fontSize: 14 }}>
                  {customer.name || "Tanpa Nama"}
                </p>
                <p style={{ fontSize: 13, color: C.muted, margin: "2px 0 0", fontWeight: 500 }}>
                  +{customer.phone}
                </p>
              </div>
              {customer.order_count > 0 ? (
                <span style={{ fontSize: 12, color: C.blue, background: C.white, padding: "4px 10px", borderRadius: 100, border: `1px solid ${C.blueBorder}`, fontWeight: 800 }}>
                  {customer.order_count} pesanan
                </span>
              ) : (
                <span style={{ fontSize: 12, color: C.muted, background: C.bg, padding: "4px 10px", borderRadius: 100, border: `1px solid ${C.border}`, fontWeight: 800 }}>
                  Belum pesan
                </span>
              )}
            </div>
          ))}
        </div>

        <div style={{ display: "flex", gap: 16 }}>
          <button
            onClick={handleSend}
            disabled={sending}
            style={{
              flex: 1,
              padding: "14px 0",
              background: C.blue,
              color: C.white,
              border: "none",
              borderRadius: 100,
              fontWeight: 800,
              fontSize: 15,
              cursor: sending ? "not-allowed" : "pointer",
              opacity: sending ? 0.7 : 1,
              boxShadow: "0 4px 12px rgba(59,130,246,0.2)",
              display: "flex", alignItems: "center", justifyContent: "center", gap: 8
            }}
          >
            {sending ? "Mengirim…" : <><Send size={18} /> Kirim Kupon ({selected.size})</>}
          </button>
          <button
            onClick={onClose}
            style={{
              flex: 1,
              padding: "14px 0",
              background: C.bg,
              color: C.text,
              border: `1px solid ${C.border}`,
              borderRadius: 100,
              fontWeight: 800,
              fontSize: 15,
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

  useEffect(() => {
    const loadInitialData = async () => {
      try {
        const businessRes = await authApi.me();
        const businessData = businessRes.data as Business;
        setBusiness(businessData);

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
      toast.success(enabled ? "Kupon diaktifkan" : "Kupon dinonaktifkan");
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

  const handleDeleteCoupon = async (id: string) => {
    if (!confirm("Hapus kupon ini?")) {
      return;
    }
    try {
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

  if (loading) return (
    <div style={{ display: "flex", justifyContent: "center", padding: "80px 0" }}>
      <div className="animate-spin"><Ticket size={32} color={C.muted} /></div>
    </div>
  );
  if (!business) return <p>Gagal memuat data</p>;

  return (
    <div style={{ maxWidth: 1100, margin: "0 auto", paddingBottom: 40 }}>
      <header style={{ marginBottom: 32, marginTop: 8 }}>
        <h1 style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 32, fontWeight: 800, color: C.text, margin: 0, letterSpacing: "-0.02em", display: "flex", alignItems: "center", gap: 12 }}>
          <Ticket size={36} color={C.teal} /> Sistem Kupon
        </h1>
        <p style={{ color: C.muted, fontSize: 15, margin: "6px 0 0", fontWeight: 500 }}>
          Kelola program loyalitas dan referral untuk pelanggan setia Anda
        </p>
      </header>

      {/* Enable toggle */}
      <Card>
        <Toggle
          checked={business.coupons_enabled ?? false}
          onChange={handleToggleCoupons}
          label="Aktifkan Sistem Kupon"
          desc={
            <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
              {(business.coupons_enabled ?? false)
                ? <><CheckCircle size={14} color={C.emerald} /> Pelanggan dapat menggunakan kupon</>
                : <><BoxSelect size={14} /> Fitur kupon saat ini dinonaktifkan</>}
            </span>
          }
        />
      </Card>

      <>
        {/* Coupon list */}
        <Card>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 32 }}>
            <SectionTitle icon={<ClipboardList size={24} color={C.teal} />} title="Daftar Kupon" />
            <button
              onClick={() => { setEditingId(null); setShowForm(true); }}
              style={{
                padding: "12px 24px",
                background: C.navy,
                color: C.white,
                border: "none",
                borderRadius: 100,
                fontWeight: 800,
                cursor: "pointer",
                fontSize: 14,
                display: "flex",
                alignItems: "center",
                gap: 8,
                boxShadow: "0 4px 12px rgba(30,41,59,0.15)"
              }}
            >
              <Plus size={16} /> Kupon Baru
            </button>
          </div>

          {coupons.length === 0 ? (
            <div style={{
              textAlign: "center",
              padding: "60px 20px",
              background: C.white,
              borderRadius: 20,
              border: `2px dashed ${C.border}`,
            }}>
              <Ticket size={48} color={C.muted} style={{ margin: "0 auto 16px", display: "block", opacity: 0.5 }} strokeWidth={1.5} />
              <p style={{ fontWeight: 800, color: C.text, fontSize: 18, margin: "0 0 8px" }}>Belum ada kupon</p>
              <p style={{ color: C.muted, fontSize: 15, margin: 0, fontWeight: 500 }}>
                Buat kupon pertama Anda untuk memulai program loyalitas
              </p>
            </div>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr style={{ borderBottom: `2px solid ${C.bg}` }}>
                    <th style={{ textAlign: "left", padding: "16px", fontWeight: 800, color: C.muted, fontSize: 13, textTransform: "uppercase", letterSpacing: "0.05em" }}>Kode Kupon</th>
                    <th style={{ textAlign: "left", padding: "16px", fontWeight: 800, color: C.muted, fontSize: 13, textTransform: "uppercase", letterSpacing: "0.05em" }}>Tipe</th>
                    <th style={{ textAlign: "left", padding: "16px", fontWeight: 800, color: C.muted, fontSize: 13, textTransform: "uppercase", letterSpacing: "0.05em" }}>Diskon</th>
                    <th style={{ textAlign: "left", padding: "16px", fontWeight: 800, color: C.muted, fontSize: 13, textTransform: "uppercase", letterSpacing: "0.05em" }}>Min Pembelian</th>
                    <th style={{ textAlign: "left", padding: "16px", fontWeight: 800, color: C.muted, fontSize: 13, textTransform: "uppercase", letterSpacing: "0.05em" }}>Penggunaan</th>
                    <th style={{ textAlign: "center", padding: "16px", fontWeight: 800, color: C.muted, fontSize: 13, textTransform: "uppercase", letterSpacing: "0.05em" }}>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {coupons.map((coupon) => (
                    <tr key={coupon.id} style={{ borderBottom: `1px solid ${C.bg}`, transition: "background 0.2s" }} onMouseEnter={e => e.currentTarget.style.background = C.bg} onMouseLeave={e => e.currentTarget.style.background = "transparent"}>
                      <td style={{ padding: "16px" }}>
                        <span style={{ fontWeight: 800, color: C.text, fontSize: 15 }}>
                          {coupon.code}
                        </span>
                      </td>
                      <td style={{ padding: "16px" }}>
                        <CouponTypeBadge type={coupon.coupon_type} />
                      </td>
                      <td style={{ padding: "16px" }}>
                        <DiscountDisplay type={coupon.discount_type} value={coupon.discount_value} />
                      </td>
                      <td style={{ padding: "16px", fontSize: 14, color: C.muted, fontWeight: 600 }}>
                        {coupon.minimum_purchase ? formatCurrency(coupon.minimum_purchase) : "—"}
                      </td>
                      <td style={{ padding: "16px", fontSize: 14, color: C.muted, fontWeight: 600 }}>
                        {coupon.times_used}/{coupon.max_uses || "∞"}
                      </td>
                      <td style={{ padding: "16px", textAlign: "center" }}>
                        <div style={{ display: "flex", gap: 8, justifyContent: "center" }}>
                          <button
  onClick={() => {
    if (!business.whatsapp_connected) {
      toast.error("Hubungkan WhatsApp Anda terlebih dahulu sebelum mengirim kupon.");
      return;
    }
    setShowSendModal(coupon.id);
  }}
  title={business.whatsapp_connected ? "Kirim" : "WhatsApp belum terhubung"}
  style={{
    ...(business.whatsapp_connected ? {} : { opacity: 0.4, cursor: "not-allowed" }),
    width: 36, height: 36,
    background: C.blueLight,
    color: C.blue,
    border: `1px solid ${C.blueBorder}`,
    borderRadius: 10,
    display: "flex", alignItems: "center", justifyContent: "center",
    cursor: "pointer", transition: "all 0.2s"
  }}
  onMouseEnter={e => e.currentTarget.style.background = C.blueBorder}
  onMouseLeave={e => e.currentTarget.style.background = C.blueLight}
>
  <Send size={16} />
</button>
                         <button
                            onClick={() => { setEditingId(coupon.id); setShowForm(true); }}
                            title="Edit"
                            style={{
                              width: 36, height: 36,
                              background: C.bg,
                              color: C.text,
                              border: `1px solid ${C.border}`,
                              borderRadius: 10,
                              display: "flex", alignItems: "center", justifyContent: "center",
                              cursor: "pointer", transition: "all 0.2s"
                            }}
                            onMouseEnter={e => e.currentTarget.style.background = C.border}
                            onMouseLeave={e => e.currentTarget.style.background = C.bg}
                          >
                            <Edit2 size={16} />
                          </button>
                          <button
                            onClick={() => handleDeleteCoupon(coupon.id as any)}
                            title="Hapus"
                            style={{
                              width: 36, height: 36,
                              background: C.redLight,
                              color: C.red,
                              border: `1px solid ${C.redBorder}`,
                              borderRadius: 10,
                              display: "flex", alignItems: "center", justifyContent: "center",
                              cursor: "pointer", transition: "all 0.2s"
                            }}
                            onMouseEnter={e => e.currentTarget.style.background = C.redBorder}
                            onMouseLeave={e => e.currentTarget.style.background = C.redLight}
                          >
                            <Trash2 size={16} />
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
          <SectionTitle icon={<Users size={24} color={C.teal} />} title="Pelanggan Paling Setia" />
          {loyalCustomers.length === 0 ? (
            <p style={{ textAlign: "center", color: C.muted, margin: "40px 0", fontSize: 14, fontWeight: 600 }}>
              Belum ada pelanggan dengan pesanan
            </p>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(340px, 1fr))", gap: 16 }}>
              {loyalCustomers.map((customer) => (
                <div
                  key={customer.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "20px",
                    background: C.white,
                    borderRadius: 16,
                    border: `1px solid ${C.border}`,
                    boxShadow: "0 2px 8px rgba(0,0,0,0.02)"
                  }}
                >
                  <div style={{ flex: 1 }}>
                    <p style={{ fontWeight: 800, color: C.text, margin: 0, fontSize: 15 }}>
                      {customer.name || "Tanpa Nama"}
                    </p>
                    <p style={{ fontSize: 13, color: C.muted, margin: "4px 0 0", fontWeight: 600, display: "flex", alignItems: "center", gap: 6 }}>
                      +{customer.phone} <span style={{ color: C.border }}>|</span> <span style={{ color: C.teal }}>{customer.order_count} pesanan</span>
                    </p>
                  </div>
                  <button
                    onClick={() => {
                    if (coupons.length === 0) {
                      toast.error("Buat kupon terlebih dahulu sebelum mengirim.");
                      return;
                    }
                    // Pre-select first active coupon and open modal with only this customer
                    setShowSendModal(coupons[0].id);
                    setLoyalCustomers(prev => prev.map(lc =>
                      lc.id === customer.id ? lc : lc
                    ));
                  }}
                    style={{
                      padding: "10px 16px",
                      background: C.tealLight,
                      color: C.teal,
                      border: `1px solid ${C.tealBorder}`,
                      borderRadius: 100,
                      fontSize: 13,
                      fontWeight: 800,
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                      transition: "all 0.2s"
                    }}
                    onMouseEnter={e => e.currentTarget.style.background = C.tealBorder}
                    onMouseLeave={e => e.currentTarget.style.background = C.tealLight}
                  >
                    <Gift size={14} /> Beri Kupon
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
          coupon={editingId ? coupons.find(c => c.id === editingId) : null}
        />
      )}

      {showSendModal && (() => {
        const targetCoupon = coupons.find(c => c.id === showSendModal);
        if (!targetCoupon) return null;
        return (
          <SendCouponModal
            coupon={targetCoupon}
            customers={loyalCustomers}
            onSend={(customerIds) => handleSendCoupon(showSendModal, customerIds)}
            onClose={() => setShowSendModal(null)}
            sending={sendingCouponId === showSendModal}
          />
        );
      })()}
    </div>
  );
}