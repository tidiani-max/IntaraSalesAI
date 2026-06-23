"use client";
import { useState, useEffect } from "react";
import { analyticsApi, authApi } from "@/lib/api";
import { AnalyticsData, Business, TopCustomer, PromotionPerformance } from "@/types";

const NAVY = "#1B2A6B";
const TEAL = "#2A9D8F";

const SELL_TYPES    = ["products_seller", "fnb"];
const SERVICE_TYPES = ["service_information", "health", "education",
                       "real_estate", "events", "transport", "travel_packages"];

function StatCard({ icon, label, value, sub, color = NAVY }: {
  icon: string; label: string; value: string | number; sub?: string; color?: string;
}) {
  return (
    <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 18,
      padding: "20px 22px", display: "flex", alignItems: "flex-start", gap: 14 }}>
      <div style={{ width: 46, height: 46, borderRadius: 13, background: color + "18",
        display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22, flexShrink: 0 }}>{icon}</div>
      <div>
        <p style={{ margin: "0 0 4px", fontSize: 11, fontWeight: 700, color: "#9CA3AF",
          textTransform: "uppercase", letterSpacing: "0.05em" }}>{label}</p>
        <p style={{ margin: 0, fontFamily: "'Baloo 2'", fontSize: 24, fontWeight: 800,
          color: NAVY, lineHeight: 1.2 }}>{value}</p>
        {sub && <p style={{ margin: "3px 0 0", fontSize: 12, color: "#9CA3AF" }}>{sub}</p>}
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
      <p style={{ margin: "0 0 12px", fontSize: 13, fontWeight: 700, color: "#374151" }}>{label}</p>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 6, height: 120 }}>
        {data.map((d, i) => {
          const pct = (d[valueKey] / max) * 100;
          return (
            <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column",
              alignItems: "center", gap: 4, height: "100%", justifyContent: "flex-end" }}>
              <span style={{ fontSize: 9, color: "#9CA3AF", fontWeight: 700 }}>
                {d[valueKey] > 0 ? d[valueKey] : ""}
              </span>
              <div style={{ width: "100%", background: color, borderRadius: "4px 4px 0 0",
                height: `${Math.max(pct, d[valueKey] > 0 ? 4 : 0)}%`,
                transition: "height 0.4s ease", opacity: 0.85 }} />
              <span style={{ fontSize: 10, color: "#9CA3AF" }}>{d.date}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function TopCustomersCard({ customers }: { customers: TopCustomer[] }) {
  if (customers.length === 0) return (
    <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 18, padding: 24 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
        <span style={{ fontSize: 22 }}>👑</span>
        <h3 style={{ margin: 0, fontFamily: "'Baloo 2'", fontSize: 16, fontWeight: 800, color: NAVY }}>
          Pelanggan Setia
        </h3>
      </div>
      <div style={{ textAlign: "center", padding: "24px 0", color: "#9CA3AF" }}>
        <div style={{ fontSize: 36, marginBottom: 8 }}>👥</div>
        <p style={{ margin: 0, fontWeight: 600, fontSize: 14 }}>Belum ada data pelanggan</p>
        <p style={{ margin: "4px 0 0", fontSize: 12 }}>Pelanggan yang paling sering bertransaksi akan muncul di sini.</p>
      </div>
    </div>
  );

  const maxOrders = Math.max(...customers.map(c => c.order_count), 1);

  return (
    <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 18, padding: 24 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 20 }}>
        <span style={{ fontSize: 22 }}>👑</span>
        <h3 style={{ margin: 0, fontFamily: "'Baloo 2'", fontSize: 16, fontWeight: 800, color: NAVY }}>
          Pelanggan Setia
        </h3>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        {customers.map((c, i) => {
          const medals = ["🥇","🥈","🥉"];
          const pct = Math.round((c.order_count / maxOrders) * 100);
          const displayName = c.name ?? `+${c.phone.replace("@s.whatsapp.net","").replace("@g.us","")}`;
          return (
            <div key={c.id}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 5 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span>{i < 3 ? medals[i] : `${i+1}.`}</span>
                  <span style={{ fontWeight: 700, color: NAVY, fontSize: 14 }}>{displayName}</span>
                </div>
                <div style={{ display: "flex", gap: 14 }}>
                  <span style={{ fontSize: 12, color: "#6B7280" }}>{c.order_count}x beli</span>
                  <span style={{ fontFamily: "'Baloo 2'", fontSize: 13, fontWeight: 800, color: NAVY }}>
                    Rp{c.total_spent.toLocaleString("id-ID")}
                  </span>
                </div>
              </div>
              <div style={{ height: 6, background: "#F3F4F6", borderRadius: 100, overflow: "hidden" }}>
                <div style={{ width: `${pct}%`, height: "100%",
                  background: i === 0 ? TEAL : i === 1 ? NAVY : "#6B7280", borderRadius: 100 }} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function PromotionPerformanceCard({ promos }: { promos: PromotionPerformance[] }) {
  const sent = promos.filter(p => p.status === "sent");

  return (
    <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 18, padding: 24 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 20 }}>
        <span style={{ fontSize: 22 }}>📢</span>
        <h3 style={{ margin: 0, fontFamily: "'Baloo 2'", fontSize: 16, fontWeight: 800, color: NAVY }}>
          Hasil Promosi
        </h3>
      </div>

      {sent.length === 0 ? (
        <div style={{ textAlign: "center", padding: "24px 0", color: "#9CA3AF" }}>
          <div style={{ fontSize: 36, marginBottom: 8 }}>📭</div>
          <p style={{ margin: 0, fontWeight: 600, fontSize: 14 }}>Belum ada promosi yang dikirim</p>
          <p style={{ margin: "4px 0 0", fontSize: 12 }}>Kirim promosi pertama Anda untuk melihat hasilnya di sini.</p>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {sent.map(p => {
            const isSuccess = (p.conversion_rate ?? 0) >= 5;
            const isMid     = (p.conversion_rate ?? 0) >= 1 && (p.conversion_rate ?? 0) < 5;
            const bgColor   = isSuccess ? "#DCFCE7" : isMid ? "#FEF9C3" : "#FEE2E2";
            const txColor   = isSuccess ? "#166534" : isMid ? "#854D0E" : "#991B1B";
            const label     = isSuccess ? "✅ Sukses" : isMid ? "⚠️ Sedang" : "❌ Rendah";

            return (
              <div key={p.id} style={{ border: "1px solid #F3F4F6", borderRadius: 12,
                padding: "14px 16px", display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
                <div style={{ flex: 1, minWidth: 160 }}>
                  <p style={{ margin: 0, fontWeight: 800, fontSize: 14, color: NAVY }}>{p.title}</p>
                  <p style={{ margin: "2px 0 0", fontSize: 12, color: "#9CA3AF" }}>
                    {p.sent_at ? new Date(p.sent_at).toLocaleDateString("id-ID") : "—"}
                    {" · "}
                    {p.recipient_count} penerima · {p.delivered_count} terkirim
                  </p>
                </div>
                <div style={{ display: "flex", gap: 16, flexWrap: "wrap", alignItems: "center" }}>
                  <div style={{ textAlign: "center" }}>
                    <p style={{ margin: 0, fontFamily: "'Baloo 2'", fontSize: 18,
                      fontWeight: 800, color: "#059669" }}>{p.resulted_in_purchase}</p>
                    <p style={{ margin: 0, fontSize: 11, color: "#9CA3AF" }}>Pembelian</p>
                  </div>
                  <div style={{ textAlign: "center" }}>
                    <p style={{ margin: 0, fontFamily: "'Baloo 2'", fontSize: 18,
                      fontWeight: 800, color: "#2563EB" }}>{p.customers_acquired}</p>
                    <p style={{ margin: 0, fontSize: 11, color: "#9CA3AF" }}>Pelanggan baru</p>
                  </div>
                  <span style={{ fontSize: 12, fontWeight: 800, padding: "4px 12px",
                    borderRadius: 100, background: bgColor, color: txColor }}>
                    {p.conversion_rate !== null ? `${p.conversion_rate}% konversi` : label}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function AnalyticsPage() {
const [data,     setData]     = useState<AnalyticsData | null>(null);
const [business, setBusiness] = useState<Business | null>(null);
const [loading,  setLoading]  = useState(true);
const [error,    setError]    = useState<string | null>(null);

useEffect(() => {
  Promise.all([analyticsApi.get(), authApi.me()])
    .then(([aRes, bRes]) => { setData(aRes.data); setBusiness(bRes.data); })
    .catch((err) => setError(err?.response?.data?.detail || "Gagal memuat data analitik."))
    .finally(() => setLoading(false));
}, []);

  if (loading) return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: 300 }}>
      <p style={{ color: "#9CA3AF", fontSize: 16 }}>Memuat data…</p>
    </div>
  );
  if (error) return <p style={{ color: "red", padding: 24 }}>{error}</p>;
  if (!data || !business) return <p style={{ padding: 24, color: "#9CA3AF" }}>Tidak ada data.</p>;

  const { totals, charts } = data;
  const isSell    = SELL_TYPES.includes(business.business_type);
  const isService = SERVICE_TYPES.includes(business.business_type);
  const isCustom  = business.business_type === "custom";
  const isTravel  = business.business_type === "travel_packages";

  return (
    <div style={{ maxWidth: 1000, margin: "0 auto" }}>
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontFamily: "'Baloo 2'", fontSize: 26, fontWeight: 800, color: NAVY, margin: 0 }}>
          📊 Laporan & Analitik
        </h1>
        <p style={{ color: "#9CA3AF", fontSize: 14, margin: "4px 0 0" }}>
          Semua performa bisnis Anda dalam satu tempat
        </p>
      </div>

      {/* ── KPIs — adapted per type ── */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 14, marginBottom: 24 }}>
        <StatCard icon="👥" label="Pelanggan" value={totals.customers} sub="Di database Anda" color="#7C3AED" />
        <StatCard icon="💬" label="Pesan" value={totals.messages} sub="Chat WhatsApp" color="#D97706" />

        {isSell && <>
          <StatCard icon="💰" label="Omzet" value={`Rp${totals.revenue.toLocaleString("id-ID")}`}
            sub="Pembayaran terkonfirmasi" color={NAVY} />
          <StatCard icon="🛒" label="Pesanan" value={totals.orders} sub="Total sejak awal" color="#2563EB" />
        </>}

        {(isService || isTravel) && <>
          <StatCard icon="📅" label="Janji Temu" value={totals.appointments}
            sub={isTravel ? "Total pendaftar" : "Total diterima"} color={TEAL} />
          <StatCard icon="🤖" label="Respons AI" value={`${totals.ai_rate}%`}
            sub="Otomatis dijawab AI" color={NAVY} />
        </>}

        {isCustom && <>
          <StatCard icon="🤖" label="Respons AI" value={`${totals.ai_rate}%`}
            sub="Otomatis dijawab AI" color={NAVY} />
          <StatCard icon="📢" label="Promosi Terkirim" value={totals.promotions_sent}
            sub={`Dari ${totals.promotions_total} dibuat`} color={TEAL} />
        </>}
      </div>

      {/* ── Charts — adapted per type ── */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 24 }}>
        <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 18, padding: 24 }}>
          <BarChart data={charts.daily_messages} valueKey="messages"
            color="#3B82F6" label="Pesan / hari (7 hari terakhir)" />
        </div>

        {isSell && (
          <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 18, padding: 24 }}>
            <BarChart data={charts.daily_revenue} valueKey="revenue"
              color={NAVY} label="Pendapatan / hari (7 hari terakhir)" />
          </div>
        )}

        {(isService || isTravel) && (
          <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 18, padding: 24 }}>
            <BarChart data={charts.daily_appointments} valueKey="appointments"
              color={TEAL} label={isTravel ? "Pendaftar / hari (7 hari terakhir)" : "Janji temu / hari (7 hari terakhir)"} />
          </div>
        )}

        {isCustom && (
          <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 18, padding: 24 }}>
            <BarChart data={charts.daily_messages} valueKey="messages"
              color={TEAL} label="Percakapan aktif / hari" />
          </div>
        )}
      </div>

      {/* ── AI performance ── */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 24 }}>
        <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 18, padding: 24 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 20 }}>
            <span style={{ fontSize: 22 }}>🤖</span>
            <h3 style={{ margin: 0, fontFamily: "'Baloo 2'", fontSize: 16, fontWeight: 800, color: NAVY }}>
              Performa AI
            </h3>
          </div>
          <div style={{ marginBottom: 16 }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
              <span style={{ fontSize: 13, color: "#6B7280" }}>Pesan dikirim AI</span>
              <span style={{ fontWeight: 800, color: NAVY }}>{totals.outbound_messages}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 12 }}>
              <span style={{ fontSize: 13, color: "#6B7280" }}>Tingkat respons otomatis</span>
              <span style={{ fontWeight: 800, color: TEAL, fontSize: 16 }}>{totals.ai_rate}%</span>
            </div>
            <div style={{ height: 10, background: "#F3F4F6", borderRadius: 100, overflow: "hidden" }}>
              <div style={{
                width: `${totals.ai_rate}%`, height: "100%",
                background: totals.ai_rate >= 60 ? TEAL : totals.ai_rate >= 30 ? "#F59E0B" : "#EF4444",
                borderRadius: 100, transition: "width 0.6s ease"
              }} />
            </div>
          </div>
          <p style={{ margin: 0, fontSize: 12, color: "#9CA3AF", lineHeight: 1.6,
            padding: "12px", background: "#F9FAFB", borderRadius: 10 }}>
            {totals.ai_rate >= 70
              ? "🚀 Luar biasa! AI Anda mengelola percakapan dengan sangat baik."
              : totals.ai_rate >= 40
              ? "👍 Bagus. AI sudah cukup aktif merespons pelanggan."
              : "⚙️ AI kurang aktif. Cek pengaturan bot Anda."}
          </p>
        </div>

        {/* Promotions summary */}
        <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 18, padding: 24 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 20 }}>
            <span style={{ fontSize: 22 }}>📢</span>
            <h3 style={{ margin: 0, fontFamily: "'Baloo 2'", fontSize: 16, fontWeight: 800, color: NAVY }}>
              Ringkasan Promosi
            </h3>
          </div>
          <div style={{ marginBottom: 16 }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
              <span style={{ fontSize: 13, color: "#6B7280" }}>Total dibuat</span>
              <span style={{ fontWeight: 800, color: NAVY }}>{totals.promotions_total}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 12 }}>
              <span style={{ fontSize: 13, color: "#6B7280" }}>Berhasil dikirim</span>
              <span style={{ fontWeight: 800, color: TEAL, fontSize: 16 }}>{totals.promotions_sent}</span>
            </div>
            <div style={{ height: 10, background: "#F3F4F6", borderRadius: 100, overflow: "hidden" }}>
              <div style={{
                width: totals.promotions_total > 0
                  ? `${Math.round(totals.promotions_sent / totals.promotions_total * 100)}%` : "0%",
                height: "100%", background: TEAL, borderRadius: 100, transition: "width 0.6s ease"
              }} />
            </div>
          </div>
          <p style={{ margin: 0, fontSize: 12, color: "#9CA3AF", lineHeight: 1.6,
            padding: "12px", background: "#F9FAFB", borderRadius: 10 }}>
            {totals.promotions_sent === 0
              ? "💡 Anda belum mengirim promosi. Coba sekarang!"
              : `✅ ${totals.promotions_sent} kampanye terkirim ke pelanggan Anda.`}
          </p>
        </div>
      </div>

      {/* ── Top customers (sell + travel only) ── */}
      {(isSell || isTravel) && (
        <div style={{ marginBottom: 24 }}>
          <TopCustomersCard customers={data.top_customers ?? []} />
        </div>
      )}

      {/* ── Promotion performance table ── */}
      <PromotionPerformanceCard promos={data.promotion_performance ?? []} />
    </div>
  );
}