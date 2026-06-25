"use client";
import { useState, useEffect } from "react";
import { analyticsApi } from "@/lib/api";
import { AnalyticsData } from "@/types";
import {
  LineChart, Banknote, ShoppingCart, Users, MessageSquare, Bot, Megaphone,
  CheckCircle, AlertCircle, Loader2, TrendingUp, TrendingDown, Info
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

function StatCard({ icon, label, value, sub, color, bg, border }: {
  icon: React.ReactNode; label: string; value: string | number; sub?: string; color: string; bg: string; border: string;
}) {
  return (
    <div style={{
      background: C.white, border: `1px solid ${C.border}`, borderRadius: 24, padding: "24px",
      display: "flex", alignItems: "flex-start", gap: 16,
      boxShadow: "0 4px 24px rgba(0,0,0,0.02)", transition: "transform 0.2s, box-shadow 0.2s",
    }}
      onMouseEnter={e => { e.currentTarget.style.transform = "translateY(-2px)"; e.currentTarget.style.boxShadow = "0 8px 32px rgba(0,0,0,0.04)"; }}
      onMouseLeave={e => { e.currentTarget.style.transform = "none"; e.currentTarget.style.boxShadow = "0 4px 24px rgba(0,0,0,0.02)"; }}
    >
      <div style={{
        width: 48, height: 48, borderRadius: 14, background: bg, border: `1px solid ${border}`,
        display: "flex", alignItems: "center", justifyContent: "center", color: color, flexShrink: 0
      }}>
        {icon}
      </div>
      <div>
        <p style={{ margin: "0 0 6px", fontSize: 13, fontWeight: 800, color: C.muted, textTransform: "uppercase", letterSpacing: "0.05em" }}>{label}</p>
        <p style={{ margin: 0, fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 28, fontWeight: 800, color: C.text, letterSpacing: "-0.02em" }}>{value}</p>
        {sub && <p style={{ margin: "6px 0 0", fontSize: 13, color: C.muted, fontWeight: 500 }}>{sub}</p>}
      </div>
    </div>
  );
}

function BarChart({ data, valueKey, color, label }: {
  data: { date: string; [k: string]: any }[];
  valueKey: string; color: string; label: string;
}) {
  const max = Math.max(...data.map(d => d[valueKey]), 1);
  return (
    <div>
      <p style={{ margin: "0 0 20px", fontSize: 15, fontWeight: 800, color: C.text, display: "flex", alignItems: "center", gap: 8 }}>
        <LineChart size={18} color={color} /> {label}
      </p>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 8, height: 160 }}>
        {data.map((d, i) => {
          const pct = (d[valueKey] / max) * 100;
          return (
            <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 8, height: "100%", justifyContent: "flex-end" }}>
              <span style={{ fontSize: 11, color: C.muted, fontWeight: 800 }}>{d[valueKey] > 0 ? d[valueKey] : ""}</span>
              <div style={{
                width: "100%", background: color, borderRadius: "6px 6px 0 0",
                height: `${Math.max(pct, d[valueKey] > 0 ? 4 : 0)}%`,
                transition: "height 0.6s cubic-bezier(0.4, 0, 0.2, 1)",
                opacity: 0.9,
                maxWidth: 48
              }} />
              <span style={{ fontSize: 11, color: C.muted, fontWeight: 600 }}>{d.date}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function AnalyticsPage() {
  const [data,    setData]    = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    analyticsApi.get()
      .then(res => setData(res.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "60vh", gap: 16 }}>
        <div className="animate-spin"><Loader2 size={32} color={C.muted} /></div>
        <p style={{ color: C.muted, fontSize: 15, fontWeight: 600, margin: 0 }}>Memuat laporan analitik…</p>
      </div>
    );
  }
  if (!data) return null;

  const { totals, charts } = data;

  return (
    <div style={{ maxWidth: 1100, margin: "0 auto", paddingBottom: 40 }}>
      <header style={{ marginBottom: 32, marginTop: 8 }}>
        <h1 style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 32, fontWeight: 800, color: C.text, margin: 0, letterSpacing: "-0.02em", display: "flex", alignItems: "center", gap: 12 }}>
          <LineChart size={36} color={C.teal} /> Laporan & Analitik
        </h1>
        <p style={{ color: C.muted, fontSize: 15, margin: "6px 0 0", fontWeight: 500 }}>
          Pantau performa bisnis dan efektivitas AI dalam satu tempat
        </p>
      </header>

      {/* KPIs */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 20, marginBottom: 32 }}>
        <StatCard
          icon={<Banknote size={24} />} label="Omzet"
          value={`Rp${totals.revenue.toLocaleString("id-ID")}`} sub="Pembayaran terkonfirmasi"
          color={C.emerald} bg={C.emeraldLight} border={C.emeraldBorder}
        />
        <StatCard
          icon={<ShoppingCart size={24} />} label="Pesanan"
          value={totals.orders} sub="Total sejak awal"
          color={C.blue} bg={C.blueLight} border={C.blueBorder}
        />
        <StatCard
          icon={<Users size={24} />} label="Pelanggan"
          value={totals.customers} sub="Di database Anda"
          color={C.purple} bg={C.purpleLight} border={C.purpleBorder}
        />
        <StatCard
          icon={<MessageSquare size={24} />} label="Pesan"
          value={totals.messages} sub="Chat WhatsApp"
          color={C.orange} bg={C.orangeLight} border={C.orangeBorder}
        />
      </div>

      {/* Charts */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, marginBottom: 32 }}>
        <div style={{ background: C.white, border: `1px solid ${C.border}`, borderRadius: 24, padding: 32, boxShadow: "0 4px 24px rgba(0,0,0,0.02)" }}>
          <BarChart data={charts.daily_messages} valueKey="messages" color={C.blue} label="Pesan per Hari (7 hari terakhir)" />
        </div>
        <div style={{ background: C.white, border: `1px solid ${C.border}`, borderRadius: 24, padding: 32, boxShadow: "0 4px 24px rgba(0,0,0,0.02)" }}>
          <BarChart data={charts.daily_revenue} valueKey="revenue" color={C.teal} label="Pendapatan per Hari (7 hari terakhir)" />
        </div>
      </div>

      {/* AI + Promos */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
        <div style={{ background: C.white, border: `1px solid ${C.border}`, borderRadius: 24, padding: 32, boxShadow: "0 4px 24px rgba(0,0,0,0.02)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 24 }}>
            <div style={{ width: 40, height: 40, borderRadius: 12, background: C.tealLight, border: `1px solid ${C.tealBorder}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Bot size={20} color={C.teal} />
            </div>
            <h3 style={{ margin: 0, fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 18, fontWeight: 800, color: C.text }}>Performa AI</h3>
          </div>
          <div style={{ marginBottom: 20 }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
              <span style={{ fontSize: 14, color: C.muted, fontWeight: 600 }}>Pesan dikirim AI</span>
              <span style={{ fontWeight: 800, color: C.text }}>{totals.outbound_messages}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 16 }}>
              <span style={{ fontSize: 14, color: C.muted, fontWeight: 600 }}>Tingkat respons otomatis</span>
              <span style={{ fontWeight: 800, color: C.teal, fontSize: 16 }}>{totals.ai_rate}%</span>
            </div>
            <div style={{ height: 12, background: C.bg, borderRadius: 100, overflow: "hidden", border: `1px solid ${C.border}` }}>
              <div style={{
                width: `${totals.ai_rate}%`, height: "100%",
                background: totals.ai_rate >= 60 ? C.teal : totals.ai_rate >= 30 ? C.orange : C.red,
                borderRadius: 100, transition: "width 0.8s cubic-bezier(0.4, 0, 0.2, 1)"
              }} />
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "flex-start", gap: 10, padding: "16px", background: totals.ai_rate >= 60 ? C.emeraldLight : totals.ai_rate >= 40 ? C.blueLight : C.redLight, borderRadius: 16, border: `1px solid ${totals.ai_rate >= 60 ? C.emeraldBorder : totals.ai_rate >= 40 ? C.blueBorder : C.redBorder}` }}>
            {totals.ai_rate >= 70 ? <TrendingUp size={18} color={C.emerald} style={{ flexShrink: 0 }} /> :
             totals.ai_rate >= 40 ? <Info size={18} color={C.blue} style={{ flexShrink: 0 }} /> :
             <AlertCircle size={18} color={C.red} style={{ flexShrink: 0 }} />}
            <p style={{ margin: 0, fontSize: 13, color: totals.ai_rate >= 60 ? C.emerald : totals.ai_rate >= 40 ? C.blue : C.red, fontWeight: 700, lineHeight: 1.5 }}>
              {totals.ai_rate >= 70
                ? "Luar biasa! AI Anda mengelola percakapan dengan sangat baik."
                : totals.ai_rate >= 40
                ? "Bagus. AI sudah cukup aktif merespons pelanggan."
                : "AI kurang aktif. Silakan cek pengaturan instruksi bot Anda."}
            </p>
          </div>
        </div>

        <div style={{ background: C.white, border: `1px solid ${C.border}`, borderRadius: 24, padding: 32, boxShadow: "0 4px 24px rgba(0,0,0,0.02)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 24 }}>
            <div style={{ width: 40, height: 40, borderRadius: 12, background: C.blueLight, border: `1px solid ${C.blueBorder}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Megaphone size={20} color={C.blue} />
            </div>
            <h3 style={{ margin: 0, fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 18, fontWeight: 800, color: C.text }}>Promosi</h3>
          </div>
          <div style={{ marginBottom: 20 }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
              <span style={{ fontSize: 14, color: C.muted, fontWeight: 600 }}>Total kampanye dibuat</span>
              <span style={{ fontWeight: 800, color: C.text }}>{totals.promotions_total}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 16 }}>
              <span style={{ fontSize: 14, color: C.muted, fontWeight: 600 }}>Berhasil dikirim</span>
              <span style={{ fontWeight: 800, color: C.blue, fontSize: 16 }}>{totals.promotions_sent}</span>
            </div>
            <div style={{ height: 12, background: C.bg, borderRadius: 100, overflow: "hidden", border: `1px solid ${C.border}` }}>
              <div style={{
                width: totals.promotions_total > 0 ? `${Math.round(totals.promotions_sent / totals.promotions_total * 100)}%` : "0%",
                height: "100%", background: C.blue, borderRadius: 100, transition: "width 0.8s cubic-bezier(0.4, 0, 0.2, 1)"
              }} />
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "flex-start", gap: 10, padding: "16px", background: totals.promotions_sent === 0 ? C.orangeLight : C.emeraldLight, borderRadius: 16, border: `1px solid ${totals.promotions_sent === 0 ? C.orangeBorder : C.emeraldBorder}` }}>
            {totals.promotions_sent === 0 ? <AlertCircle size={18} color={C.orange} style={{ flexShrink: 0 }} /> : <CheckCircle size={18} color={C.emerald} style={{ flexShrink: 0 }} />}
            <p style={{ margin: 0, fontSize: 13, color: totals.promotions_sent === 0 ? C.orange : C.emerald, fontWeight: 700, lineHeight: 1.5 }}>
              {totals.promotions_sent === 0
                ? "Anda belum mengirim promosi kampanye. Coba sekarang untuk meningkatkan omzet!"
                : `${totals.promotions_sent} kampanye sukses terkirim ke pelanggan Anda.`}
            </p>
          </div>
         </div>
      </div>

      {/* Promotion Performance Detail */}
      {data.promotion_stats && data.promotion_stats.length > 0 && (
        <div style={{ background: C.white, border: `1px solid ${C.border}`, borderRadius: 24, padding: 32, marginTop: 20, boxShadow: "0 4px 24px rgba(0,0,0,0.02)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 24 }}>
            <div style={{ width: 40, height: 40, borderRadius: 12, background: C.purpleLight, border: `1px solid ${C.purpleBorder}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <TrendingUp size={20} color={C.purple} />
            </div>
            <h3 style={{ margin: 0, fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 18, fontWeight: 800, color: C.text }}>Performa Promosi</h3>
          </div>
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ borderBottom: `2px solid ${C.bg}` }}>
                  {["Judul Promosi", "Terkirim", "Pembelian", "Pelanggan Baru", "Konversi"].map(h => (
                    <th key={h} style={{ textAlign: "left", padding: "12px 16px", fontSize: 12, color: C.muted, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.05em" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.promotion_stats.map((p: any, i: number) => {
                  const conv = p.recipient_count > 0 && p.resulted_in_purchase > 0
                    ? Math.round((p.resulted_in_purchase / p.recipient_count) * 100)
                    : 0;
                  return (
                    <tr key={i} style={{ borderBottom: `1px solid ${C.bg}` }}>
                      <td style={{ padding: "14px 16px", fontWeight: 700, color: C.text, fontSize: 14 }}>{p.title}</td>
                      <td style={{ padding: "14px 16px", color: C.muted, fontWeight: 600 }}>{p.recipient_count}</td>
                      <td style={{ padding: "14px 16px" }}>
                        <span style={{ fontWeight: 800, color: p.resulted_in_purchase > 0 ? C.emerald : C.muted }}>
                          {p.resulted_in_purchase ?? 0}
                        </span>
                      </td>
                      <td style={{ padding: "14px 16px" }}>
                        <span style={{ fontWeight: 800, color: p.customers_acquired > 0 ? C.purple : C.muted }}>
                          {p.customers_acquired ?? 0}
                        </span>
                      </td>
                      <td style={{ padding: "14px 16px" }}>
                        {conv > 0 ? (
                          <span style={{
                            fontSize: 12, fontWeight: 900, padding: "4px 10px", borderRadius: 100,
                            background: conv >= 10 ? C.emeraldLight : conv >= 5 ? C.orangeLight : C.redLight,
                            color: conv >= 10 ? C.emerald : conv >= 5 ? C.orange : C.red,
                          }}>
                            {conv}%
                          </span>
                        ) : <span style={{ color: C.muted, fontSize: 13 }}>—</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}