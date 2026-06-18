"use client";
import { useState, useEffect, useCallback } from "react";
import { api } from "@/lib/api";

// ─── Design tokens ────────────────────────────────────────────────────────────
const C = {
  bg:      "#0A0C10",
  panel:   "#111318",
  border:  "#1E2330",
  accent:  "#00FF94",
  gold:    "#FFB800",
  red:     "#FF4444",
  blue:    "#3B82F6",
  purple:  "#8B5CF6",
  text:    "#E8EAF0",
  muted:   "#4A5268",
  green:   "#1B4332",
};

const TYPE_LABELS: Record<string, string> = {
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

// ─── Mesin Risiko Ban ─────────────────────────────────────────────────────────
function calcBanRisk(b: any): { score: number; level: "low" | "medium" | "high" | "critical"; reasons: string[] } {
  let score = 0;
  const reasons: string[] = [];

  if (!b.whatsapp_connected && b.is_active) {
    score += 25; reasons.push("WhatsApp terputus saat masih aktif");
  }
  if (b.messages_count > 5000) {
    score += 30; reasons.push(`Volume pesan sangat tinggi (${b.messages_count?.toLocaleString()})`);
  } else if (b.messages_count > 2000) {
    score += 15; reasons.push("Volume pesan meningkat");
  }
  if (b.orders_count > 500) {
    score += 10; reasons.push("Throughput pesanan tinggi");
  }
  const daysSinceCreation = (Date.now() - new Date(b.created_at).getTime()) / 86400000;
  if (daysSinceCreation < 7) {
    score += 20; reasons.push("Akun kurang dari 7 hari");
  } else if (daysSinceCreation < 30) {
    score += 10; reasons.push("Akun kurang dari 30 hari");
  }
  if (!b.is_active) {
    score += 15; reasons.push("Akun disuspend");
  }
  if (b.business_type === "custom") {
    score += 5; reasons.push("Bot kustom — alur belum terverifikasi");
  }

  score = Math.min(score, 100);
  const level = score >= 70 ? "critical" : score >= 45 ? "high" : score >= 20 ? "medium" : "low";
  return { score, level, reasons };
}

const RISK_COLOR = { low: "#00FF94", medium: "#FFB800", high: "#FF8C00", critical: "#FF4444" };
const RISK_BG    = { low: "#00FF9412", medium: "#FFB80012", high: "#FF8C0012", critical: "#FF444412" };

// ─── Komponen ─────────────────────────────────────────────────────────────────
function Pill({ children, color = C.accent, bg }: any) {
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 4,
      fontSize: 10, fontWeight: 700, letterSpacing: "0.07em", textTransform: "uppercase",
      padding: "3px 9px", borderRadius: 100,
      color, background: bg ?? color + "18", border: `1px solid ${color}30`,
    }}>{children}</span>
  );
}

function MetricCard({ icon, label, value, sub, accent = C.accent }: any) {
  return (
    <div style={{
      background: C.panel, border: `1px solid ${C.border}`,
      borderRadius: 16, padding: "20px 22px",
      display: "flex", flexDirection: "column", gap: 6,
      position: "relative", overflow: "hidden",
    }}>
      <div style={{
        position: "absolute", top: -20, right: -20,
        width: 80, height: 80, borderRadius: "50%",
        background: accent + "08",
      }} />
      <span style={{ fontSize: 22 }}>{icon}</span>
      <p style={{ margin: 0, fontSize: 11, fontWeight: 700, color: C.muted, textTransform: "uppercase", letterSpacing: "0.07em" }}>{label}</p>
      <p style={{ margin: 0, fontSize: 28, fontWeight: 800, color: accent, fontFamily: "'Space Mono', monospace", letterSpacing: "-0.02em" }}>{value}</p>
      {sub && <p style={{ margin: 0, fontSize: 11, color: C.muted }}>{sub}</p>}
    </div>
  );
}

function TabBtn({ active, onClick, children }: any) {
  return (
    <button onClick={onClick} style={{
      padding: "9px 18px", borderRadius: 10, border: "none", cursor: "pointer",
      fontWeight: 700, fontSize: 12, letterSpacing: "0.04em", transition: "all 0.15s",
      background: active ? C.accent : "transparent",
      color: active ? C.bg : C.muted,
    }}>{children}</button>
  );
}

function RiskBar({ score, level }: { score: number; level: string }) {
  const color = RISK_COLOR[level as keyof typeof RISK_COLOR];
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
      <div style={{ flex: 1, height: 5, background: C.border, borderRadius: 99 }}>
        <div style={{ width: `${score}%`, height: "100%", background: color, borderRadius: 99, transition: "width 0.5s" }} />
      </div>
      <span style={{ fontSize: 11, fontWeight: 800, color, minWidth: 28, textAlign: "right" }}>{score}</span>
    </div>
  );
}

// ─── Utama ────────────────────────────────────────────────────────────────────
export default function AdminPage() {
  const [authed,      setAuthed]      = useState(false);
  const [key,         setKey]         = useState("");
  const [stats,       setStats]       = useState<any>(null);
  const [businesses,  setBusinesses]  = useState<any[]>([]);
  const [otpStatus,   setOtpStatus]   = useState<any>(null);
  const [qrCode,      setQrCode]      = useState<string | null>(null);
  const [qrLoading,   setQrLoading]   = useState(false);
  const [loading,     setLoading]     = useState(false);
  const [tab,         setTab]         = useState<"overview" | "businesses" | "financials" | "risk" | "technical">("overview");
  const [search,      setSearch]      = useState("");
  const [sortBy,      setSortBy]      = useState<"revenue" | "messages" | "created">("revenue");
  const [expandedId,  setExpandedId]  = useState<string | null>(null);
  const [now,         setNow]         = useState(new Date());

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const fetchAll = useCallback(async (adminKey: string) => {
    setLoading(true);
    try {
      const h = { "x-admin-key": adminKey };
      const [s, b, o] = await Promise.all([
        api.get("/admin/stats",               { headers: h }),
        api.get("/admin/businesses",          { headers: h }),
        api.get("/admin/otp-instance/status", { headers: h }),
      ]);
      setStats(s.data);
      setBusinesses(b.data);
      setOtpStatus(o.data);
      setAuthed(true);
    } catch (err: any) {
      if (err?.response?.status === 403) alert("❌ Kunci admin salah");
      else alert("Gagal terhubung ke server");
    } finally {
      setLoading(false);
    }
  }, []);

  const handleLogin = (e: React.FormEvent) => { e.preventDefault(); fetchAll(key); };

  const toggleBusiness = async (id: string, current: boolean) => {
    await api.patch(`/admin/businesses/${id}`, { is_active: !current }, { headers: { "x-admin-key": key } });
    fetchAll(key);
  };

  const handleCreateInstance = async () => {
    setLoading(true);
    try {
      const res = await api.post("/admin/otp-instance/create", {}, { headers: { "x-admin-key": key } });
      if (res.data.ok) fetchAll(key);
      else alert(`Error: ${res.data.error}`);
    } finally { setLoading(false); }
  };

  const handleGetQr = async () => {
    setQrLoading(true); setQrCode(null);
    try {
      const res = await api.get("/admin/otp-instance/qr", { headers: { "x-admin-key": key } });
      const b64 = res.data?.base64 || res.data?.qrcode?.base64 || null;
      if (b64) setQrCode(b64.startsWith("data:") ? b64 : `data:image/png;base64,${b64}`);
      else alert("QR tidak tersedia. Periksa apakah instance sudah dibuat.");
    } finally { setQrLoading(false); }
  };

  // ── Data turunan ─────────────────────────────────────────────────────────────
  const filtered = businesses.filter(b =>
    b.name.toLowerCase().includes(search.toLowerCase()) ||
    b.phone_number?.includes(search)
  );

  const sorted = [...filtered].sort((a, b) => {
    if (sortBy === "revenue") return b.revenue - a.revenue;
    if (sortBy === "messages") return (b.messages_count ?? 0) - (a.messages_count ?? 0);
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });

  const totalRevenue = businesses.reduce((s, b) => s + b.revenue, 0);
  const avgRevenue   = businesses.length ? totalRevenue / businesses.length : 0;
  const topEarner    = [...businesses].sort((a, b) => b.revenue - a.revenue)[0];
  const connectedPct = businesses.length ? Math.round(businesses.filter(b => b.whatsapp_connected).length / businesses.length * 100) : 0;
  const criticalRisk = businesses.filter(b => calcBanRisk(b).level === "critical");
  const highRisk     = businesses.filter(b => calcBanRisk(b).level === "high");

  // ── Login ────────────────────────────────────────────────────────────────────
  if (!authed) {
    return (
      <div style={{
        minHeight: "100vh", background: C.bg,
        display: "flex", alignItems: "center", justifyContent: "center",
        fontFamily: "'Space Mono', monospace",
      }}>
        <div style={{
          position: "fixed", inset: 0, opacity: 0.03,
          backgroundImage: "linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)",
          backgroundSize: "40px 40px",
        }} />
        <div style={{
          background: C.panel, border: `1px solid ${C.border}`,
          borderRadius: 24, padding: "48px 40px", width: 380,
          boxShadow: `0 0 80px ${C.accent}18`, position: "relative", zIndex: 1,
        }}>
          <div style={{ textAlign: "center", marginBottom: 36 }}>
            <div style={{
              width: 64, height: 64, borderRadius: 20, background: C.accent + "15",
              border: `1px solid ${C.accent}40`, display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 28, margin: "0 auto 16px",
            }}>🛡</div>
            <h1 style={{ fontFamily: "'Space Mono'", fontSize: 20, fontWeight: 700, color: C.text, margin: 0 }}>SUGUAI ADMIN</h1>
            <p style={{ color: C.muted, fontSize: 12, margin: "6px 0 0", letterSpacing: "0.1em" }}>PANEL KONTROL AMAN</p>
          </div>
          <form onSubmit={handleLogin}>
            <input
              type="password" placeholder="Masukkan kunci admin"
              value={key} onChange={e => setKey(e.target.value)}
              style={{
                width: "100%", background: C.bg, border: `1px solid ${C.border}`,
                borderRadius: 12, padding: "13px 16px", fontSize: 14, outline: "none",
                boxSizing: "border-box", marginBottom: 14, color: C.text,
                fontFamily: "'Space Mono'", letterSpacing: "0.08em",
              }}
              required
            />
            <button type="submit" disabled={loading} style={{
              width: "100%", background: C.accent, color: C.bg,
              border: "none", borderRadius: 12, padding: "14px",
              fontSize: 13, fontWeight: 700, cursor: "pointer",
              fontFamily: "'Space Mono'", letterSpacing: "0.08em",
            }}>
              {loading ? "MENGAUTENTIKASI…" : "MASUK KE PANEL →"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // ── Dashboard ────────────────────────────────────────────────────────────────
  return (
    <div style={{ minHeight: "100vh", background: C.bg, fontFamily: "'Space Mono', monospace", color: C.text }}>

      <div style={{
        position: "fixed", inset: 0, opacity: 0.025, pointerEvents: "none",
        backgroundImage: "linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)",
        backgroundSize: "40px 40px", zIndex: 0,
      }} />

      {/* ── Header ── */}
      <div style={{
        position: "sticky", top: 0, zIndex: 100,
        background: C.panel + "EE", borderBottom: `1px solid ${C.border}`,
        backdropFilter: "blur(12px)",
        padding: "0 32px", display: "flex", alignItems: "center", justifyContent: "space-between", height: 60,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <span style={{ fontSize: 20 }}>🛡</span>
          <div>
            <p style={{ margin: 0, fontSize: 14, fontWeight: 700, color: C.accent, letterSpacing: "0.1em" }}>SUGUAI ADMIN</p>
            <p style={{ margin: 0, fontSize: 10, color: C.muted, letterSpacing: "0.08em" }}>
              {now.toLocaleTimeString("id-ID")} · {businesses.length} tenant
            </p>
          </div>
        </div>

        <div style={{ display: "flex", gap: 8 }}>
          {criticalRisk.length > 0 && (
            <Pill color={C.red}>🚨 {criticalRisk.length} RISIKO KRITIS</Pill>
          )}
          {!otpStatus?.connected && (
            <Pill color={C.gold}>⚠ OTP OFFLINE</Pill>
          )}
        </div>

        <div style={{ display: "flex", gap: 8 }}>
          <button onClick={() => fetchAll(key)} style={{
            background: C.accent + "18", color: C.accent,
            border: `1px solid ${C.accent}30`, borderRadius: 8,
            padding: "6px 14px", cursor: "pointer", fontSize: 11, fontWeight: 700,
          }}>↺ PERBARUI</button>
          <button onClick={() => { setAuthed(false); setKey(""); }} style={{
            background: C.red + "18", color: C.red,
            border: `1px solid ${C.red}30`, borderRadius: 8,
            padding: "6px 14px", cursor: "pointer", fontSize: 11, fontWeight: 700,
          }}>✕ KELUAR</button>
        </div>
      </div>

      <div style={{ maxWidth: 1280, margin: "0 auto", padding: "28px 28px", position: "relative", zIndex: 1 }}>

        {/* ── Tab ── */}
        <div style={{
          display: "inline-flex", background: C.panel, border: `1px solid ${C.border}`,
          borderRadius: 14, padding: 5, gap: 3, marginBottom: 28,
        }}>
          {([
            { k: "overview",    label: "◈ Ikhtisar" },
            { k: "businesses",  label: "▦ Bisnis" },
            { k: "financials",  label: "◎ Keuangan" },
            { k: "risk",        label: "⬡ Monitor Risiko" },
            { k: "technical",   label: "⌬ Teknis" },
          ] as const).map(t => (
            <TabBtn key={t.k} active={tab === t.k} onClick={() => setTab(t.k)}>{t.label}</TabBtn>
          ))}
        </div>

        {/* ══════════ TAB IKHTISAR ══════════ */}
        {tab === "overview" && stats && (
          <div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 14, marginBottom: 14 }}>
              <MetricCard icon="🏪" label="Total Tenant"      value={stats.total_businesses}  accent={C.accent} />
              <MetricCard icon="✅" label="WA Terhubung"       value={`${connectedPct}%`}       accent="#00CC77"
                sub={`${stats.active_businesses} dari ${stats.total_businesses}`} />
              <MetricCard icon="⛔" label="Disuspend"          value={stats.suspended_businesses} accent={C.red} />
              <MetricCard icon="👥" label="Total Pelanggan"    value={stats.total_customers.toLocaleString()} accent={C.purple} />
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 14, marginBottom: 28 }}>
              <MetricCard icon="🛒" label="Total Pesanan"      value={stats.total_orders.toLocaleString()} accent={C.blue} />
              <MetricCard icon="💰" label="Pendapatan Platform" value={`${(totalRevenue / 1000).toFixed(1)}K`}
                sub="Total Rupiah seluruh bisnis" accent={C.gold} />
              <MetricCard icon="💬" label="Pesan Terkirim"     value={stats.total_messages.toLocaleString()} accent="#EC4899" />
              <MetricCard icon="🎯" label="Promosi"            value={stats.total_promotions} accent="#F97316" />
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
              {/* Top earners */}
              <div style={{ background: C.panel, border: `1px solid ${C.border}`, borderRadius: 16, padding: 22 }}>
                <p style={{ margin: "0 0 16px", fontSize: 11, fontWeight: 700, color: C.muted, letterSpacing: "0.1em", textTransform: "uppercase" }}>
                  💰 Pendapatan Tertinggi
                </p>
                {[...businesses].sort((a, b) => b.revenue - a.revenue).slice(0, 5).map((b, i) => (
                  <div key={b.id} style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
                    <span style={{ fontSize: 11, color: C.muted, minWidth: 16, fontWeight: 700 }}>#{i + 1}</span>
                    <div style={{
                      width: 32, height: 32, borderRadius: 10, background: C.gold + "20",
                      color: C.gold, display: "flex", alignItems: "center", justifyContent: "center",
                      fontWeight: 800, fontSize: 13, flexShrink: 0,
                    }}>{b.name.charAt(0)}</div>
                    <div style={{ flex: 1 }}>
                      <p style={{ margin: 0, fontSize: 12, fontWeight: 700, color: C.text }}>{b.name}</p>
                      <p style={{ margin: 0, fontSize: 10, color: C.muted }}>{TYPE_LABELS[b.business_type] ?? b.business_type}</p>
                    </div>
                    <span style={{ fontSize: 12, fontWeight: 700, color: C.gold }}>
                      {b.revenue.toLocaleString()} <span style={{ fontSize: 9, color: C.muted }}>Rp</span>
                    </span>
                  </div>
                ))}
              </div>

              {/* Distribusi risiko */}
              <div style={{ background: C.panel, border: `1px solid ${C.border}`, borderRadius: 16, padding: 22 }}>
                <p style={{ margin: "0 0 16px", fontSize: 11, fontWeight: 700, color: C.muted, letterSpacing: "0.1em", textTransform: "uppercase" }}>
                  ⬡ Distribusi Risiko
                </p>
                {(["critical", "high", "medium", "low"] as const).map(level => {
                  const count = businesses.filter(b => calcBanRisk(b).level === level).length;
                  const color = RISK_COLOR[level];
                  const LEVEL_ID = { critical: "Kritis", high: "Tinggi", medium: "Sedang", low: "Rendah" };
                  return (
                    <div key={level} style={{ marginBottom: 14 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5 }}>
                        <span style={{ fontSize: 11, fontWeight: 700, color, textTransform: "uppercase" }}>{LEVEL_ID[level]}</span>
                        <span style={{ fontSize: 11, color: C.muted }}>{count} bisnis</span>
                      </div>
                      <div style={{ height: 4, background: C.border, borderRadius: 99 }}>
                        <div style={{
                          width: businesses.length ? `${count / businesses.length * 100}%` : "0%",
                          height: "100%", background: color, borderRadius: 99,
                        }} />
                      </div>
                    </div>
                  );
                })}

                {criticalRisk.length > 0 && (
                  <div style={{ marginTop: 16, padding: "12px 14px", background: C.red + "12", border: `1px solid ${C.red}30`, borderRadius: 10 }}>
                    <p style={{ margin: 0, fontSize: 11, fontWeight: 700, color: C.red }}>
                      🚨 {criticalRisk.length} bisnis dalam risiko ban KRITIS
                    </p>
                    <p style={{ margin: "4px 0 0", fontSize: 10, color: C.muted }}>
                      {criticalRisk.map(b => b.name).join(", ")}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ══════════ TAB BISNIS ══════════ */}
        {tab === "businesses" && (
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 18, flexWrap: "wrap" }}>
              <input
                placeholder="Cari nama atau nomor telepon…"
                value={search} onChange={e => setSearch(e.target.value)}
                style={{
                  flex: 1, minWidth: 200, background: C.panel, border: `1px solid ${C.border}`,
                  borderRadius: 10, padding: "9px 14px", fontSize: 12, outline: "none", color: C.text,
                  fontFamily: "'Space Mono'",
                }}
              />
              <div style={{ display: "flex", gap: 6 }}>
                {([
                  { k: "revenue",  label: "pendapatan" },
                  { k: "messages", label: "pesan" },
                  { k: "created",  label: "terbaru" },
                ] as const).map(s => (
                  <button key={s.k} onClick={() => setSortBy(s.k)} style={{
                    padding: "8px 14px", borderRadius: 8, border: "none", cursor: "pointer",
                    fontSize: 11, fontWeight: 700,
                    background: sortBy === s.k ? C.accent : C.panel,
                    color: sortBy === s.k ? C.bg : C.muted,
                  }}>{s.label}</button>
                ))}
              </div>
              <span style={{ fontSize: 11, color: C.muted }}>{sorted.length} hasil</span>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {sorted.map(b => {
                const risk = calcBanRisk(b);
                const expanded = expandedId === b.id;
                const daysSince = Math.floor((Date.now() - new Date(b.created_at).getTime()) / 86400000);

                return (
                  <div key={b.id} style={{
                    background: C.panel, border: `1px solid ${expanded ? C.accent + "40" : C.border}`,
                    borderRadius: 14, overflow: "hidden",
                    transition: "border-color 0.2s",
                  }}>
                    <div
                      style={{ padding: "14px 18px", display: "flex", alignItems: "center", gap: 14, cursor: "pointer" }}
                      onClick={() => setExpandedId(expanded ? null : b.id)}
                    >
                      <div style={{
                        width: 40, height: 40, borderRadius: 12,
                        background: RISK_BG[risk.level], border: `1px solid ${RISK_COLOR[risk.level]}30`,
                        color: RISK_COLOR[risk.level],
                        display: "flex", alignItems: "center", justifyContent: "center",
                        fontWeight: 800, fontSize: 16, flexShrink: 0,
                      }}>{b.name.charAt(0)}</div>

                      <div style={{ flex: 1 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 7, flexWrap: "wrap", marginBottom: 4 }}>
                          <span style={{ fontWeight: 700, fontSize: 13, color: C.text }}>{b.name}</span>
                          <Pill color={b.whatsapp_connected ? "#00CC77" : C.gold}>
                            {b.whatsapp_connected ? "✅ WA Aktif" : "⚠ WA Mati"}
                          </Pill>
                          {!b.is_active && <Pill color={C.red}>⛔ Disuspend</Pill>}
                          <Pill color={C.muted}>{TYPE_LABELS[b.business_type] ?? b.business_type}</Pill>
                          <Pill color={RISK_COLOR[risk.level]}>
                            RISIKO {risk.level.toUpperCase()} · {risk.score}
                          </Pill>
                        </div>
                        <div style={{ display: "flex", gap: 16, fontSize: 11, color: C.muted, flexWrap: "wrap" }}>
                          <span>📱 {b.phone_number || "—"}</span>
                          <span>👥 {b.customers_count} pelanggan</span>
                          <span>🛒 {b.orders_count} pesanan</span>
                          <span>💰 {b.revenue.toLocaleString()} Rp</span>
                          <span>📅 {daysSince} hari lalu</span>
                        </div>
                      </div>

                      <div style={{ display: "flex", gap: 8, flexShrink: 0 }}>
                        <button
                          onClick={e => { e.stopPropagation(); toggleBusiness(b.id, b.is_active); }}
                          style={{
                            padding: "7px 14px", borderRadius: 8, border: "none", cursor: "pointer",
                            fontWeight: 700, fontSize: 11,
                            background: b.is_active ? C.red + "18" : "#00CC7718",
                            color: b.is_active ? C.red : "#00CC77",
                          }}>
                          {b.is_active ? "⛔ Suspend" : "✅ Aktifkan"}
                        </button>
                        <span style={{ fontSize: 18, color: C.muted, userSelect: "none" }}>{expanded ? "▲" : "▼"}</span>
                      </div>
                    </div>

                    {/* Detail yang diperluas */}
                    {expanded && (
                      <div style={{ borderTop: `1px solid ${C.border}`, padding: "16px 18px", display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 16 }}>
                        {/* Identitas */}
                        <div>
                          <p style={{ margin: "0 0 10px", fontSize: 10, color: C.muted, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em" }}>Identitas</p>
                          {[
                            ["ID",          b.id?.substring(0, 8) + "…"],
                            ["Tipe",        TYPE_LABELS[b.business_type] ?? b.business_type],
                            ["Status",      b.is_active ? "Aktif" : "Disuspend"],
                            ["Dibuat",      new Date(b.created_at).toLocaleDateString("id-ID")],
                            ["Umur",        `${daysSince} hari`],
                          ].map(([k, v]) => (
                            <div key={k} style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                              <span style={{ fontSize: 11, color: C.muted }}>{k}</span>
                              <span style={{ fontSize: 11, color: C.text, fontWeight: 600 }}>{v}</span>
                            </div>
                          ))}
                        </div>

                        {/* Teknis */}
                        <div>
                          <p style={{ margin: "0 0 10px", fontSize: 10, color: C.muted, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em" }}>WhatsApp / Teknis</p>
                          {[
                            ["WA Terhubung",  b.whatsapp_connected ? "Ya" : "Tidak"],
                            ["Instance ID",   b.evolution_instance_id?.substring(0, 16) + "…" || "—"],
                            ["Telepon",       b.phone_number || "—"],
                          ].map(([k, v]) => (
                            <div key={k} style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                              <span style={{ fontSize: 11, color: C.muted }}>{k}</span>
                              <span style={{ fontSize: 11, color: C.text, fontWeight: 600 }}>{v}</span>
                            </div>
                          ))}
                        </div>

                        {/* Analisis Risiko Ban */}
                        <div>
                          <p style={{ margin: "0 0 10px", fontSize: 10, color: C.muted, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em" }}>
                            Analisis Risiko Ban
                          </p>
                          <RiskBar score={risk.score} level={risk.level} />
                          <div style={{ marginTop: 10 }}>
                            {risk.reasons.map((r, i) => (
                              <div key={i} style={{ display: "flex", gap: 6, marginBottom: 5, alignItems: "flex-start" }}>
                                <span style={{ color: RISK_COLOR[risk.level], fontSize: 9, marginTop: 2 }}>●</span>
                                <span style={{ fontSize: 10, color: C.muted }}>{r}</span>
                              </div>
                            ))}
                            {risk.reasons.length === 0 && (
                              <p style={{ fontSize: 10, color: "#00CC77", margin: 0 }}>✅ Tidak ada faktor risiko terdeteksi</p>
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ══════════ TAB KEUANGAN ══════════ */}
        {tab === "financials" && (
          <div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 14, marginBottom: 24 }}>
              <MetricCard icon="💰" label="Total GMV Platform"    value={`${(totalRevenue / 1000).toFixed(1)}K Rp`} accent={C.gold} />
              <MetricCard icon="📈" label="Rata-rata / Bisnis"    value={`${Math.round(avgRevenue).toLocaleString()}`}
                sub="Rupiah per bisnis" accent={C.accent} />
              <MetricCard icon="🏆" label="Pendapatan Tertinggi"
                value={topEarner?.revenue ? `${(topEarner.revenue / 1000).toFixed(1)}K` : "—"}
                sub={topEarner?.name ?? "—"} accent={C.gold} />
              <MetricCard icon="🛒" label="Total Pesanan"          value={stats?.total_orders?.toLocaleString() ?? "—"} accent={C.blue} />
            </div>

            {/* Tabel pendapatan */}
            <div style={{ background: C.panel, border: `1px solid ${C.border}`, borderRadius: 16, overflow: "hidden" }}>
              <div style={{ padding: "16px 20px", borderBottom: `1px solid ${C.border}`, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <p style={{ margin: 0, fontSize: 11, fontWeight: 700, color: C.muted, letterSpacing: "0.1em", textTransform: "uppercase" }}>
                  Rincian Pendapatan — Semua Bisnis
                </p>
                <span style={{ fontSize: 11, color: C.muted }}>Diurutkan berdasarkan pendapatan</span>
              </div>

              {/* header tabel */}
              <div style={{
                display: "grid", gridTemplateColumns: "2fr 1fr 1fr 1fr 1fr 100px",
                padding: "10px 20px", fontSize: 10, fontWeight: 700, color: C.muted,
                textTransform: "uppercase", letterSpacing: "0.08em", borderBottom: `1px solid ${C.border}`,
              }}>
                <span>Bisnis</span><span>Pendapatan</span><span>Pesanan</span><span>Pelanggan</span><span>Rata-rata</span><span>Porsi</span>
              </div>

              {[...businesses].sort((a, b) => b.revenue - a.revenue).map((b, i) => {
                const share = totalRevenue > 0 ? (b.revenue / totalRevenue * 100) : 0;
                const avgOrder = b.orders_count > 0 ? Math.round(b.revenue / b.orders_count) : 0;
                return (
                  <div key={b.id} style={{
                    display: "grid", gridTemplateColumns: "2fr 1fr 1fr 1fr 1fr 100px",
                    padding: "13px 20px", fontSize: 12, alignItems: "center",
                    borderBottom: `1px solid ${C.border}`,
                    background: i === 0 ? C.gold + "06" : "transparent",
                  }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <span style={{ fontSize: 10, color: C.muted, minWidth: 16 }}>#{i + 1}</span>
                      <div style={{
                        width: 28, height: 28, borderRadius: 8, background: C.gold + "20",
                        color: C.gold, display: "flex", alignItems: "center", justifyContent: "center",
                        fontWeight: 800, fontSize: 12, flexShrink: 0,
                      }}>{b.name.charAt(0)}</div>
                      <div>
                        <p style={{ margin: 0, fontWeight: 700, color: C.text, fontSize: 12 }}>{b.name}</p>
                        <p style={{ margin: 0, fontSize: 10, color: C.muted }}>{TYPE_LABELS[b.business_type] ?? b.business_type}</p>
                      </div>
                    </div>
                    <span style={{ fontWeight: 700, color: C.gold }}>{b.revenue.toLocaleString()}</span>
                    <span style={{ color: C.text }}>{b.orders_count}</span>
                    <span style={{ color: C.text }}>{b.customers_count}</span>
                    <span style={{ color: C.muted }}>{avgOrder > 0 ? avgOrder.toLocaleString() : "—"}</span>
                    <div>
                      <div style={{ height: 4, background: C.border, borderRadius: 99, marginBottom: 3 }}>
                        <div style={{ width: `${share}%`, height: "100%", background: C.gold, borderRadius: 99 }} />
                      </div>
                      <span style={{ fontSize: 10, color: C.muted }}>{share.toFixed(1)}%</span>
                    </div>
                  </div>
                );
              })}

              {/* total */}
              <div style={{
                display: "grid", gridTemplateColumns: "2fr 1fr 1fr 1fr 1fr 100px",
                padding: "13px 20px", fontSize: 12, alignItems: "center",
                background: C.accent + "08", borderTop: `2px solid ${C.accent}30`,
              }}>
                <span style={{ fontWeight: 700, color: C.accent, fontSize: 11, letterSpacing: "0.06em" }}>TOTAL</span>
                <span style={{ fontWeight: 800, color: C.accent }}>{totalRevenue.toLocaleString()}</span>
                <span style={{ fontWeight: 700, color: C.text }}>{stats?.total_orders ?? "—"}</span>
                <span style={{ fontWeight: 700, color: C.text }}>{stats?.total_customers ?? "—"}</span>
                <span style={{ color: C.muted }}>—</span>
                <span style={{ color: C.muted }}>100%</span>
              </div>
            </div>
          </div>
        )}

        {/* ══════════ TAB MONITOR RISIKO ══════════ */}
        {tab === "risk" && (
          <div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 14, marginBottom: 24 }}>
              <MetricCard icon="🚨" label="Risiko Kritis" value={criticalRisk.length}       accent={C.red} />
              <MetricCard icon="⚠️" label="Risiko Tinggi" value={highRisk.length}           accent="#FF8C00" />
              <MetricCard icon="⬡"  label="Risiko Sedang" value={businesses.filter(b => calcBanRisk(b).level === "medium").length} accent={C.gold} />
              <MetricCard icon="✅" label="Risiko Rendah"  value={businesses.filter(b => calcBanRisk(b).level === "low").length}    accent={C.accent} />
            </div>

            {/* Kartu info risiko */}
            <div style={{
              background: C.red + "0A", border: `1px solid ${C.red}25`,
              borderRadius: 14, padding: "16px 20px", marginBottom: 20,
              display: "flex", gap: 14, alignItems: "flex-start",
            }}>
              <span style={{ fontSize: 20 }}>ℹ</span>
              <div>
                <p style={{ margin: "0 0 4px", fontWeight: 700, fontSize: 12, color: C.red }}>Faktor Risiko Ban WhatsApp</p>
                <p style={{ margin: 0, fontSize: 11, color: C.muted, lineHeight: 1.8 }}>
                  Risiko dihitung dari: volume pesan tinggi (2K+ = meningkat, 5K+ = tinggi), akun baru (&lt;7 hari = +20 poin, &lt;30 hari = +10 poin),
                  instance aktif tapi terputus (+25 poin), status disuspend (+15 poin), tipe bot kustom (+5 poin). Skor maksimal 100.
                </p>
              </div>
            </div>

            {/* Daftar risiko — diurutkan berdasarkan skor */}
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {[...businesses].sort((a, b) => calcBanRisk(b).score - calcBanRisk(a).score).map(b => {
                const risk = calcBanRisk(b);
                const color = RISK_COLOR[risk.level];
                const LEVEL_ID: Record<string, string> = { critical: "KRITIS", high: "TINGGI", medium: "SEDANG", low: "RENDAH" };
                return (
                  <div key={b.id} style={{
                    background: C.panel, border: `1px solid ${color}25`,
                    borderRadius: 14, padding: "16px 20px",
                    display: "grid", gridTemplateColumns: "1fr 180px 1fr", gap: 20, alignItems: "center",
                  }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                      <div style={{
                        width: 36, height: 36, borderRadius: 10,
                        background: color + "18", color, display: "flex",
                        alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: 14,
                      }}>{b.name.charAt(0)}</div>
                      <div>
                        <p style={{ margin: 0, fontWeight: 700, fontSize: 13, color: C.text }}>{b.name}</p>
                        <p style={{ margin: 0, fontSize: 10, color: C.muted }}>{b.phone_number || "Tidak ada telepon"}</p>
                      </div>
                    </div>

                    <div>
                      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5 }}>
                        <Pill color={color}>{LEVEL_ID[risk.level] ?? risk.level.toUpperCase()}</Pill>
                        <span style={{ fontSize: 14, fontWeight: 800, color }}>{risk.score}<span style={{ fontSize: 10, color: C.muted }}>/100</span></span>
                      </div>
                      <RiskBar score={risk.score} level={risk.level} />
                    </div>

                    <div>
                      {risk.reasons.length === 0
                        ? <span style={{ fontSize: 11, color: C.accent }}>✅ Tidak ada faktor risiko</span>
                        : risk.reasons.map((r, i) => (
                          <div key={i} style={{ display: "flex", gap: 6, marginBottom: 3, alignItems: "flex-start" }}>
                            <span style={{ color, fontSize: 9, marginTop: 2 }}>●</span>
                            <span style={{ fontSize: 11, color: C.muted }}>{r}</span>
                          </div>
                        ))
                      }
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ══════════ TAB TEKNIS ══════════ */}
        {tab === "technical" && (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>

            {/* Instance OTP */}
            <div style={{ background: C.panel, border: `1px solid ${C.border}`, borderRadius: 16, padding: 24, gridColumn: "span 2" }}>
              <p style={{ margin: "0 0 16px", fontSize: 11, fontWeight: 700, color: C.muted, letterSpacing: "0.1em", textTransform: "uppercase" }}>
                📱 Instance OTP WhatsApp
              </p>
              <div style={{ display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <div style={{
                    width: 10, height: 10, borderRadius: "50%",
                    background: otpStatus?.connected ? C.accent : otpStatus?.configured ? C.gold : C.muted,
                    boxShadow: otpStatus?.connected ? `0 0 8px ${C.accent}` : "none",
                  }} />
                  <span style={{ fontWeight: 700, fontSize: 13, color: C.text }}>
                    {otpStatus?.connected ? "Terhubung & Siap"
                     : otpStatus?.configured ? "Dikonfigurasi — Terputus"
                     : "Belum Dikonfigurasi"}
                  </span>
                </div>
                {otpStatus?.instance && (
                  <Pill color={C.muted}>Instance: {otpStatus.instance}</Pill>
                )}
                {otpStatus?.state && (
                  <Pill color={otpStatus.state === "open" ? C.accent : C.gold}>
                    Status Evolution: {otpStatus.state}
                  </Pill>
                )}
              </div>

              <div style={{ display: "flex", gap: 10, marginTop: 18, flexWrap: "wrap" }}>
                {!otpStatus?.connected && (
                  <button onClick={handleCreateInstance} disabled={loading} style={{
                    background: C.accent, color: C.bg, border: "none", borderRadius: 10,
                    padding: "10px 18px", cursor: "pointer", fontWeight: 700, fontSize: 11,
                    fontFamily: "'Space Mono'",
                  }}>
                    {loading ? "MEMBUAT…" : "+ BUAT INSTANCE"}
                  </button>
                )}
                <button onClick={handleGetQr} disabled={qrLoading} style={{
                  background: C.gold + "20", color: C.gold, border: `1px solid ${C.gold}40`,
                  borderRadius: 10, padding: "10px 18px", cursor: "pointer", fontWeight: 700, fontSize: 11,
                  fontFamily: "'Space Mono'",
                }}>
                  {qrLoading ? "MEMUAT…" : "📷 TAMPILKAN KODE QR"}
                </button>
                <button onClick={() => fetchAll(key)} style={{
                  background: C.panel, color: C.muted, border: `1px solid ${C.border}`,
                  borderRadius: 10, padding: "10px 18px", cursor: "pointer", fontWeight: 700, fontSize: 11,
                  fontFamily: "'Space Mono'",
                }}>↺ PERBARUI</button>
              </div>

              {qrCode && (
                <div style={{ marginTop: 20, display: "flex", gap: 20, alignItems: "flex-start", flexWrap: "wrap" }}>
                  <div style={{ background: "#fff", padding: 12, borderRadius: 14 }}>
                    <img src={qrCode} alt="QR" style={{ width: 200, height: 200, display: "block" }} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <p style={{ fontWeight: 700, color: C.accent, margin: "0 0 8px", fontSize: 13 }}>📷 Scan dengan WhatsApp</p>
                    <ol style={{ margin: 0, paddingLeft: 18, fontSize: 12, color: C.muted, lineHeight: 2 }}>
                      <li>Buka WhatsApp di ponsel Anda</li>
                      <li>Ketuk ⋮ → Perangkat Tertaut</li>
                      <li>Ketuk "Tautkan Perangkat"</li>
                      <li>Scan kode QR ini</li>
                    </ol>
                    <button onClick={() => setQrCode(null)} style={{
                      marginTop: 12, background: C.border, color: C.muted, border: "none",
                      borderRadius: 8, padding: "7px 14px", cursor: "pointer", fontSize: 11,
                    }}>✕ Tutup QR</button>
                  </div>
                </div>
              )}

              {otpStatus?.message && (
                <div style={{ marginTop: 16, padding: "12px 14px", background: C.red + "12", border: `1px solid ${C.red}30`, borderRadius: 10 }}>
                  <p style={{ margin: 0, fontSize: 12, color: C.red }}>{otpStatus.message}</p>
                </div>
              )}
            </div>

            {/* Ringkasan koneksi WA tenant */}
            <div style={{ background: C.panel, border: `1px solid ${C.border}`, borderRadius: 16, padding: 24 }}>
              <p style={{ margin: "0 0 16px", fontSize: 11, fontWeight: 700, color: C.muted, letterSpacing: "0.1em", textTransform: "uppercase" }}>
                📶 Ringkasan Koneksi WA Tenant
              </p>
              {[
                { label: "Terhubung",  count: businesses.filter(b => b.whatsapp_connected).length,  color: C.accent },
                { label: "Terputus",   count: businesses.filter(b => !b.whatsapp_connected && b.is_active).length, color: C.gold },
                { label: "Disuspend",  count: businesses.filter(b => !b.is_active).length,          color: C.red },
              ].map(row => (
                <div key={row.label} style={{ marginBottom: 16 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5 }}>
                    <span style={{ fontSize: 12, color: row.color, fontWeight: 700 }}>{row.label}</span>
                    <span style={{ fontSize: 12, color: C.text, fontWeight: 700 }}>{row.count}</span>
                  </div>
                  <div style={{ height: 5, background: C.border, borderRadius: 99 }}>
                    <div style={{
                      width: businesses.length ? `${row.count / businesses.length * 100}%` : "0%",
                      height: "100%", background: row.color, borderRadius: 99,
                    }} />
                  </div>
                </div>
              ))}
              <div style={{ marginTop: 10, padding: "10px 14px", background: C.accent + "08", border: `1px solid ${C.accent}20`, borderRadius: 10 }}>
                <p style={{ margin: 0, fontSize: 12, color: C.accent, fontWeight: 700 }}>
                  {connectedPct}% tingkat konektivitas tenant
                </p>
              </div>
            </div>

            {/* Panduan setup */}
            <div style={{ background: C.panel, border: `1px solid ${C.border}`, borderRadius: 16, padding: 24 }}>
              <p style={{ margin: "0 0 16px", fontSize: 11, fontWeight: 700, color: C.muted, letterSpacing: "0.1em", textTransform: "uppercase" }}>
                📋 Panduan Setup Instance OTP
              </p>
              {[
                { n: "01", label: "Tambah env var",     detail: "OTP_EVOLUTION_INSTANCE=suguai-otp di file .env" },
                { n: "02", label: "Buat instance",      detail: "Klik BUAT INSTANCE di atas" },
                { n: "03", label: "Scan QR",            detail: "Klik TAMPILKAN KODE QR → scan dengan WhatsApp" },
                { n: "04", label: "Verifikasi",         detail: "Status menampilkan Terhubung & Siap dengan lampu hijau" },
              ].map(step => (
                <div key={step.n} style={{ display: "flex", gap: 12, marginBottom: 14 }}>
                  <span style={{ fontWeight: 800, color: C.accent, fontSize: 12, minWidth: 24 }}>{step.n}</span>
                  <div>
                    <p style={{ margin: 0, fontWeight: 700, fontSize: 12, color: C.text }}>{step.label}</p>
                    <p style={{ margin: 0, fontSize: 11, color: C.muted }}>{step.detail}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}