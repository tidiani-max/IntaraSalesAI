"use client";
import { useEffect, useState, useCallback } from "react";
import { api, authApi } from "@/lib/api";
import Link from "next/link";
import {
  Business, DashboardStats,
  SellDashboardStats, ServiceDashboardStats, CustomDashboardStats,
} from "@/types";

// ── Extended stats type for combined businesses ───────────────────────────────
interface CombinedDashboardStats {
  type: "combined";
  // Sell side
  orders_count:   number;
  pending_orders: number;
  total_revenue:  number;
  unpaid_revenue: number;
  top_products:   { product_name: string; total_sold: number; revenue: number }[];
  // Service side
  total_appointments:     number;
  pending_appointments:   number;
  confirmed_appointments: number;
  done_appointments:      number;
  today_appointments:     number;
  top_services:           { service_name: string; total_bookings: number }[];
  // Shared
  messages_count: number;
  period:         string;
}

type AllStats = DashboardStats | CombinedDashboardStats;

// ── Intara colors ─────────────────────────────────────────────────────────────
const NAVY = "#1B2A6B";
const TEAL = "#2A9D8F";

type Period = "today" | "week" | "month" | "all";
const PERIODS: { key: Period; label: string }[] = [
  { key: "today", label: "Hari ini" },
  { key: "week",  label: "7 hari" },
  { key: "month", label: "30 hari" },
  { key: "all",   label: "Semua" },
];
const PERIOD_LABELS: Record<Period, string> = {
  today: "hari ini",
  week:  "7 hari terakhir",
  month: "30 hari terakhir",
  all:   "sejak awal",
};

// ── Capability helpers (mirrors layout.tsx + backend dashboard.py) ────────────
function hasOrder(business: Business): boolean {
  if (business.has_order !== undefined && business.has_order !== null)
    return !!business.has_order;
  return business.business_type === "products_seller" || business.business_type === "fnb";
}
function hasBooking(business: Business): boolean {
  if (business.has_booking !== undefined && business.has_booking !== null)
    return !!business.has_booking;
  return !["products_seller", "fnb", "custom"].includes(business.business_type);
}

// ── Shared UI pieces ──────────────────────────────────────────────────────────
function PeriodFilter({ value, onChange }: { value: Period; onChange: (p: Period) => void }) {
  return (
    <div style={{ display: "inline-flex", background: "#F3F4F6", borderRadius: 12, padding: 4, gap: 2 }}>
      {PERIODS.map(({ key, label }) => (
        <button key={key} onClick={() => onChange(key)} style={{
          padding: "7px 16px", borderRadius: 9, border: "none", cursor: "pointer",
          fontWeight: 700, fontSize: 13, transition: "all 0.2s",
          background: value === key ? NAVY : "transparent",
          color: value === key ? "#fff" : "#6B7280",
          boxShadow: value === key ? "0 2px 8px rgba(27,42,107,.2)" : "none",
        }}>{label}</button>
      ))}
    </div>
  );
}

function StatCard({ icon, label, value, sub, color, badge }: {
  icon: string; label: string; value: string | number;
  sub?: string; color: string; badge?: string;
}) {
  return (
    <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 20, padding: "22px 24px", display: "flex", alignItems: "flex-start", gap: 14 }}>
      <div style={{ width: 48, height: 48, borderRadius: 14, flexShrink: 0, background: color + "18", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22 }}>{icon}</div>
      <div style={{ flex: 1 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
          <p style={{ margin: 0, fontSize: 12, fontWeight: 700, color: "#9CA3AF", textTransform: "uppercase", letterSpacing: "0.05em" }}>{label}</p>
          {badge && <span style={{ background: color + "18", color, fontSize: 10, fontWeight: 800, padding: "2px 8px", borderRadius: 100 }}>{badge}</span>}
        </div>
        <p style={{ margin: 0, fontFamily: "'Baloo 2', sans-serif", fontSize: 26, fontWeight: 800, color: NAVY, lineHeight: 1.2 }}>{value}</p>
        {sub && <p style={{ margin: "4px 0 0", fontSize: 12, color: "#9CA3AF" }}>{sub}</p>}
      </div>
    </div>
  );
}

function QuickLink({ href, icon, title, sub }: { href: string; icon: string; title: string; sub: string }) {
  return (
    <Link href={href} style={{ background: "#fff", border: "2px solid #F3F4F6", borderRadius: 18, padding: 18, textDecoration: "none", display: "flex", alignItems: "center", gap: 14, transition: "all 0.2s" }}
      onMouseEnter={e => { const el = e.currentTarget as HTMLAnchorElement; el.style.borderColor = TEAL; el.style.background = "#F0FDFA"; }}
      onMouseLeave={e => { const el = e.currentTarget as HTMLAnchorElement; el.style.borderColor = "#F3F4F6"; el.style.background = "#fff"; }}
    >
      <span style={{ fontSize: 24 }}>{icon}</span>
      <div style={{ flex: 1 }}>
        <p style={{ margin: 0, fontWeight: 800, color: NAVY, fontSize: 14 }}>{title}</p>
        <p style={{ margin: "3px 0 0", fontSize: 12, color: "#9CA3AF" }}>{sub}</p>
      </div>
      <span style={{ color: TEAL, fontWeight: 900, fontSize: 18 }}>→</span>
    </Link>
  );
}

function WhatsAppAlert() {
  return (
    <div style={{ background: "#FFFBEB", border: "2px solid #FEF3C7", borderRadius: 20, padding: "20px 24px", marginBottom: 24, display: "flex", alignItems: "center", gap: 18, flexWrap: "wrap" }}>
      <span style={{ fontSize: 26 }}>⚠️</span>
      <div style={{ flex: 1 }}>
        <p style={{ margin: 0, fontWeight: 800, color: "#92400E", fontSize: 15 }}>WhatsApp belum terhubung</p>
        <p style={{ margin: "3px 0 0", fontSize: 13, color: "#B45309" }}>Asisten sedang tidak aktif. Hubungkan untuk menerima pesan dari pelanggan Anda.</p>
      </div>
      <Link href="/dashboard/settings" style={{ background: TEAL, color: "#fff", padding: "12px 22px", borderRadius: 12, textDecoration: "none", fontWeight: 800, fontSize: 14 }}>Aktifkan →</Link>
    </div>
  );
}

function BotBanner({ connected }: { connected: boolean }) {
  if (!connected) return null;
  return (
    <div style={{ background: `linear-gradient(135deg, ${NAVY} 0%, #2A3F8F 50%, ${TEAL} 100%)`, borderRadius: 24, padding: "28px 36px", color: "#fff", display: "flex", alignItems: "center", justifyContent: "space-between", boxShadow: "0 16px 32px rgba(27,42,107,.2)" }}>
      <div>
        <div style={{ display: "inline-flex", alignItems: "center", gap: 8, background: "rgba(42,157,143,.25)", color: "#5EEAD4", padding: "4px 12px", borderRadius: 100, fontSize: 11, fontWeight: 800, marginBottom: 12 }}>
          <div style={{ width: 7, height: 7, background: "#2A9D8F", borderRadius: "50%" }} />
          INTARA AI AKTIF
        </div>
        <h4 style={{ fontFamily: "'Baloo 2'", fontSize: 20, margin: "0 0 6px" }}>Asisten Anda bekerja untuk Anda</h4>
        <p style={{ opacity: 0.65, fontSize: 13, maxWidth: 420, margin: 0, lineHeight: 1.6 }}>AI merespons pelanggan Anda di WhatsApp 24 jam sehari, bahkan saat Anda tidur.</p>
      </div>
      <span style={{ fontSize: 52, flexShrink: 0, marginLeft: 20 }}>🤖</span>
    </div>
  );
}

function UnpaidRevenueAlert({ unpaidRevenue, pendingCount, period }: {
  unpaidRevenue: number; pendingCount: number; period: Period;
}) {
  if (unpaidRevenue <= 0) return null;
  return (
    <div style={{ background: "#FFFBEB", border: "2px solid #FDE68A", borderRadius: 20, padding: "18px 24px", marginBottom: 24, display: "flex", alignItems: "center", gap: 18, flexWrap: "wrap" }}>
      <div style={{ width: 44, height: 44, borderRadius: 12, background: "#FEF3C7", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22, flexShrink: 0 }}>💳</div>
      <div style={{ flex: 1 }}>
        <p style={{ margin: 0, fontWeight: 800, color: "#92400E", fontSize: 15 }}>
          Rp{unpaidRevenue.toLocaleString("id-ID")} menunggu pembayaran
        </p>
        <p style={{ margin: "4px 0 0", fontSize: 13, color: "#B45309", lineHeight: 1.5 }}>
          {pendingCount} pesanan {PERIOD_LABELS[period]} belum dibayar.
        </p>
      </div>
      <Link href="/dashboard/orders" style={{ background: "#D97706", color: "#fff", padding: "10px 18px", borderRadius: 12, textDecoration: "none", fontWeight: 800, fontSize: 13, whiteSpace: "nowrap" }}>
        Lihat Pesanan →
      </Link>
    </div>
  );
}

function PromotionSummaryWidget() {
  const [promos, setPromos] = useState<any[]>([]);
  useEffect(() => {
    api.get("/promotions/").then(res => {
      const sent = (res.data as any[]).filter((p: any) => p.status === "sent");
      setPromos(sent.slice(0, 3));
    }).catch(() => {});
  }, []);
  if (promos.length === 0) return null;
  const totalPurchases = promos.reduce((s, p) => s + (p.resulted_in_purchase ?? 0), 0);
  const totalAcquired  = promos.reduce((s, p) => s + (p.customers_acquired   ?? 0), 0);
  const bestPromo      = [...promos].sort((a, b) => (b.resulted_in_purchase ?? 0) - (a.resulted_in_purchase ?? 0))[0];
  return (
    <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 20, padding: "22px 24px", marginBottom: 28 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span style={{ fontSize: 20 }}>📢</span>
          <h3 style={{ margin: 0, fontFamily: "'Baloo 2'", fontSize: 17, fontWeight: 800, color: NAVY }}>Hasil Promosi Terbaru</h3>
        </div>
        <Link href="/dashboard/promotions" style={{ fontSize: 13, fontWeight: 700, color: TEAL, textDecoration: "none" }}>Lihat semua →</Link>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 14 }}>
        <div style={{ background: "#F0FDF4", borderRadius: 14, padding: "16px 18px" }}>
          <p style={{ margin: "0 0 4px", fontSize: 11, fontWeight: 700, color: "#9CA3AF", textTransform: "uppercase" }}>Pembelian dari Promosi</p>
          <p style={{ margin: 0, fontFamily: "'Baloo 2'", fontSize: 28, fontWeight: 800, color: "#059669" }}>{totalPurchases}</p>
        </div>
        <div style={{ background: "#EFF6FF", borderRadius: 14, padding: "16px 18px" }}>
          <p style={{ margin: "0 0 4px", fontSize: 11, fontWeight: 700, color: "#9CA3AF", textTransform: "uppercase" }}>Pelanggan Baru</p>
          <p style={{ margin: 0, fontFamily: "'Baloo 2'", fontSize: 28, fontWeight: 800, color: "#2563EB" }}>{totalAcquired}</p>
        </div>
        <div style={{ background: "#FEF9C3", borderRadius: 14, padding: "16px 18px" }}>
          <p style={{ margin: "0 0 4px", fontSize: 11, fontWeight: 700, color: "#9CA3AF", textTransform: "uppercase" }}>Promosi Terbaik</p>
          <p style={{ margin: 0, fontWeight: 800, color: "#854D0E", fontSize: 14, lineHeight: 1.4 }}>
            {bestPromo?.resulted_in_purchase > 0 ? bestPromo.title : "—"}
          </p>
        </div>
      </div>
    </div>
  );
}

// ── Sell panel (orders side) ──────────────────────────────────────────────────
function SellPanel({ stats, business, period, loading }: {
  stats: { orders_count: number; pending_orders: number; total_revenue: number; unpaid_revenue: number; top_products: any[]; messages_count?: number };
  business: Business; period: Period; loading: boolean;
}) {
  const isFnb = business.business_type === "fnb";
  const unpaidRevenue = stats.unpaid_revenue ?? 0;
  return (
    <>
      <UnpaidRevenueAlert unpaidRevenue={unpaidRevenue} pendingCount={stats.pending_orders} period={period} />
      <div className="dash-stats-grid" style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 16, marginBottom: 28, opacity: loading ? 0.5 : 1, transition: "opacity 0.3s" }}>
        <StatCard icon={isFnb ? "🧾" : "🛍️"} label="Pesanan" value={stats.orders_count} sub="Total periode ini" color={NAVY} />
        <StatCard icon="⏳" label="Menunggu Pembayaran" value={stats.pending_orders} sub="Pelanggan belum bayar" color="#F59E0B" badge="Live" />
        {stats.messages_count !== undefined && (
          <StatCard icon="💬" label="Pesan Diterima" value={stats.messages_count} sub="Pesan WhatsApp masuk" color="#3B82F6" />
        )}
        <div style={{ background: "#fff", border: `2px solid ${NAVY}20`, borderRadius: 20, padding: "22px 24px", display: "flex", alignItems: "flex-start", gap: 14, position: "relative", overflow: "hidden" }}>
          <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 4, background: TEAL, borderRadius: "20px 0 0 20px" }} />
          <div style={{ width: 48, height: 48, borderRadius: 14, flexShrink: 0, background: `${TEAL}18`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22 }}>💰</div>
          <div style={{ flex: 1 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
              <p style={{ margin: 0, fontSize: 12, fontWeight: 700, color: "#9CA3AF", textTransform: "uppercase", letterSpacing: "0.05em" }}>Omzet</p>
              <span style={{ background: `${TEAL}18`, color: TEAL, fontSize: 10, fontWeight: 800, padding: "2px 8px", borderRadius: 100 }}>Lunas ✓</span>
            </div>
            <p style={{ margin: 0, fontFamily: "'Baloo 2', sans-serif", fontSize: 26, fontWeight: 800, color: NAVY, lineHeight: 1.2 }}>
              Rp{stats.total_revenue.toLocaleString("id-ID")}
            </p>
            <p style={{ margin: "4px 0 0", fontSize: 12, color: "#9CA3AF" }}>
              Pembayaran terkonfirmasi
              {unpaidRevenue > 0 && <span style={{ color: "#D97706", fontWeight: 700 }}> · +Rp{unpaidRevenue.toLocaleString("id-ID")} menunggu</span>}
            </p>
          </div>
        </div>
      </div>

      <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 20, padding: "24px", marginBottom: 24 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 20 }}>
          <span style={{ fontSize: 20 }}>🏆</span>
          <h3 style={{ margin: 0, fontFamily: "'Baloo 2'", fontSize: 17, fontWeight: 800, color: NAVY }}>
            {isFnb ? "Menu Terlaris" : "Produk Terlaris"}
          </h3>
          <Link href="/dashboard/orders" style={{ marginLeft: "auto", fontSize: 13, fontWeight: 700, color: TEAL, textDecoration: "none" }}>Lihat semua →</Link>
        </div>
        {stats.top_products.length === 0 ? (
          <div style={{ textAlign: "center", padding: "24px 0", color: "#9CA3AF" }}>
            <div style={{ fontSize: 36, marginBottom: 8 }}>{isFnb ? "🍽️" : "📦"}</div>
            <p style={{ margin: 0, fontWeight: 600, fontSize: 14 }}>Belum ada penjualan terkonfirmasi periode ini</p>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {stats.top_products.map((p, i) => {
              const medals = ["🥇", "🥈", "🥉"];
              const colors = [TEAL, NAVY, "#6B7280"];
              const max = Math.max(...stats.top_products.map(x => x.total_sold));
              const pct = Math.round((p.total_sold / max) * 100);
              return (
                <div key={p.product_name}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <span>{i < 3 ? medals[i] : `${i + 1}.`}</span>
                      <span style={{ fontWeight: 700, color: NAVY, fontSize: 14 }}>{p.product_name}</span>
                    </div>
                    <div style={{ display: "flex", gap: 16 }}>
                      <span style={{ fontSize: 13, color: "#6B7280" }}>{p.total_sold} terjual</span>
                      <span style={{ fontFamily: "'Baloo 2'", fontSize: 14, fontWeight: 800, color: NAVY }}>Rp{p.revenue.toLocaleString("id-ID")}</span>
                    </div>
                  </div>
                  <div style={{ height: 6, background: "#F3F4F6", borderRadius: 100, overflow: "hidden" }}>
                    <div style={{ width: `${pct}%`, height: "100%", background: colors[i] ?? "#E5E7EB", borderRadius: 100 }} />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}

// ── Service panel (appointments side) ────────────────────────────────────────
function ServicePanel({ stats, business, period, loading }: {
  stats: { total_appointments: number; pending_appointments: number; confirmed_appointments: number; today_appointments: number; top_services: any[]; messages_count?: number };
  business: Business; period: Period; loading: boolean;
}) {
  const isTravel = business.business_type === "travel_packages";
  return (
    <>
      {stats.today_appointments > 0 && (
        <div style={{ background: "#EEF2FF", border: "2px solid #C7D2FE", borderRadius: 18, padding: "18px 24px", marginBottom: 24, display: "flex", alignItems: "center", gap: 16 }}>
          <span style={{ fontSize: 32 }}>📅</span>
          <div>
            <p style={{ margin: 0, fontWeight: 800, color: NAVY, fontSize: 16 }}>
              {stats.today_appointments} {isTravel ? "konsultasi" : "janji temu"} hari ini
            </p>
            <p style={{ margin: "3px 0 0", fontSize: 13, color: "#6B7280" }}>Cek jadwal Anda untuk detailnya</p>
          </div>
          <Link href="/dashboard/appointments" style={{ marginLeft: "auto", background: NAVY, color: "#fff", padding: "10px 20px", borderRadius: 12, textDecoration: "none", fontWeight: 800, fontSize: 13 }}>Lihat →</Link>
        </div>
      )}
      <div className="dash-stats-grid" style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 16, marginBottom: 28, opacity: loading ? 0.5 : 1, transition: "opacity 0.3s" }}>
        <StatCard icon={isTravel ? "🕌" : "📋"} label={isTravel ? "Total Pendaftar" : "Total Permintaan"} value={stats.total_appointments} sub="Diterima periode ini" color={NAVY} />
        <StatCard icon="⏳" label="Perlu Konfirmasi" value={stats.pending_appointments} sub="Menunggu respons Anda" color="#F59E0B" badge="Live" />
        <StatCard icon="✅" label="Dikonfirmasi" value={stats.confirmed_appointments} sub={isTravel ? "Proses berjalan" : "Janji temu mendatang"} color={TEAL} />
        {stats.messages_count !== undefined && (
          <StatCard icon="💬" label="Pesan Diterima" value={stats.messages_count} sub="Pesan WhatsApp" color="#3B82F6" />
        )}
      </div>

      <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 20, padding: "24px", marginBottom: 24 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 20 }}>
          <span style={{ fontSize: 20 }}>🏆</span>
          <h3 style={{ margin: 0, fontFamily: "'Baloo 2'", fontSize: 17, fontWeight: 800, color: NAVY }}>
            {isTravel ? "Paket Paling Diminati" : "Layanan Paling Diminati"}
          </h3>
          <Link href="/dashboard/appointments" style={{ marginLeft: "auto", fontSize: 13, fontWeight: 700, color: TEAL, textDecoration: "none" }}>Lihat semua →</Link>
        </div>
        {(stats.top_services ?? []).length === 0 ? (
          <div style={{ textAlign: "center", padding: "24px 0", color: "#9CA3AF" }}>
            <div style={{ fontSize: 36, marginBottom: 8 }}>{isTravel ? "🕌" : "🛠️"}</div>
            <p style={{ margin: 0, fontWeight: 600, fontSize: 14 }}>
              {isTravel ? "Belum ada pendaftaran periode ini" : "Belum ada janji temu periode ini"}
            </p>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {(stats.top_services ?? []).map((s, i) => {
              const medals = ["🥇", "🥈", "🥉"];
              const max = Math.max(...(stats.top_services ?? []).map(x => x.total_bookings));
              const pct = Math.round((s.total_bookings / max) * 100);
              return (
                <div key={s.service_name}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 5 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <span>{i < 3 ? medals[i] : `${i + 1}.`}</span>
                      <span style={{ fontWeight: 700, color: NAVY, fontSize: 14 }}>{s.service_name}</span>
                    </div>
                    <span style={{ fontSize: 13, color: "#6B7280" }}>
                      {s.total_bookings}{isTravel ? " pendaftar" : "x dipesan"}
                    </span>
                  </div>
                  <div style={{ height: 6, background: "#F3F4F6", borderRadius: 100, overflow: "hidden" }}>
                    <div style={{ width: `${pct}%`, height: "100%", background: i === 0 ? TEAL : NAVY, borderRadius: 100 }} />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}

// ── Sell-only dashboard ───────────────────────────────────────────────────────
function SellDashboard({ stats, business, period, onPeriodChange, loading }: {
  stats: SellDashboardStats; business: Business;
  period: Period; onPeriodChange: (p: Period) => void; loading: boolean;
}) {
  const isFnb = business.business_type === "fnb";
  return (
    <div style={{ animation: "fadeIn 0.4s ease" }}>
      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", marginBottom: 28, flexWrap: "wrap", gap: 14 }}>
        <div>
          <h2 style={{ fontFamily: "'Baloo 2'", fontSize: 28, fontWeight: 800, color: NAVY, margin: 0 }}>Halo, {business.name} ✨</h2>
          <p style={{ color: "#9CA3AF", fontSize: 14, margin: "4px 0 0" }}>
            {isFnb ? "Pesanan dan pendapatan" : "Penjualan"} {PERIOD_LABELS[period]}
          </p>
        </div>
        <PeriodFilter value={period} onChange={onPeriodChange} />
      </div>
      {!business.whatsapp_connected && <WhatsAppAlert />}
      <SellPanel stats={stats} business={business} period={period} loading={loading} />
      <div style={{ display: "grid", gridTemplateColumns: "1fr 300px", gap: 22, marginBottom: 28 }}>
        <div /> {/* spacer — top products already rendered inside SellPanel */}
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <QuickLink href="/dashboard/orders" icon={isFnb ? "🧾" : "💳"} title={isFnb ? "Lihat Pesanan" : "Pantau Pesanan"} sub="Kelola pembayaran & pengiriman" />
          <QuickLink href="/dashboard/products" icon={isFnb ? "🍽️" : "📦"} title={isFnb ? "Menu Saya" : "Produk Saya"} sub={isFnb ? "Tambah atau edit menu" : "Tambah atau edit stok"} />
          <QuickLink href="/dashboard/conversations" icon="💬" title="Percakapan" sub="Lihat riwayat chat pelanggan" />
        </div>
      </div>
      <PromotionSummaryWidget />
      <BotBanner connected={business.whatsapp_connected} />
    </div>
  );
}

// ── Service-only dashboard ────────────────────────────────────────────────────
function ServiceDashboard({ stats, business, period, onPeriodChange, loading }: {
  stats: ServiceDashboardStats; business: Business;
  period: Period; onPeriodChange: (p: Period) => void; loading: boolean;
}) {
  const isTravel = business.business_type === "travel_packages";
  return (
    <div style={{ animation: "fadeIn 0.4s ease" }}>
      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", marginBottom: 28, flexWrap: "wrap", gap: 14 }}>
        <div>
          <h2 style={{ fontFamily: "'Baloo 2'", fontSize: 28, fontWeight: 800, color: NAVY, margin: 0 }}>Halo, {business.name} ✨</h2>
          <p style={{ color: "#9CA3AF", fontSize: 14, margin: "4px 0 0" }}>
            {isTravel ? "Pendaftaran Haji & Umrah" : "Janji temu"} {PERIOD_LABELS[period]}
          </p>
        </div>
        <PeriodFilter value={period} onChange={onPeriodChange} />
      </div>
      {!business.whatsapp_connected && <WhatsAppAlert />}
      {isTravel && (stats as any).pending_docs > 0 && (
        <div style={{ background: "#FFF5F5", border: "2px solid #FCA5A5", borderRadius: 18, padding: "18px 24px", marginBottom: 16, display: "flex", alignItems: "center", gap: 16 }}>
          <span style={{ fontSize: 28 }}>📎</span>
          <div style={{ flex: 1 }}>
            <p style={{ margin: 0, fontWeight: 800, color: "#991B1B", fontSize: 15 }}>{(stats as any).pending_docs} dokumen menunggu verifikasi</p>
            <p style={{ margin: "3px 0 0", fontSize: 13, color: "#B91C1C" }}>Paspor, KTP, atau BPJS calon jamaah perlu dikonfirmasi.</p>
          </div>
          <Link href="/dashboard/conversations" style={{ background: "#DC2626", color: "#fff", padding: "10px 18px", borderRadius: 12, textDecoration: "none", fontWeight: 800, fontSize: 13, whiteSpace: "nowrap" }}>Verifikasi →</Link>
        </div>
      )}
      <ServicePanel stats={stats} business={business} period={period} loading={loading} />
      <div style={{ display: "flex", flexDirection: "column", gap: 14, marginBottom: 28 }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 14 }}>
          <QuickLink href="/dashboard/appointments" icon="📅" title={isTravel ? "Data Pendaftar" : "Janji Temu Saya"} sub={isTravel ? "Lihat status tiap pendaftar" : "Konfirmasi atau batalkan"} />
          <QuickLink href="/dashboard/products" icon={isTravel ? "🕌" : "🛠️"} title={isTravel ? "Paket Haji & Umrah" : "Layanan Saya"} sub={isTravel ? "Tambah atau edit paket" : "Edit daftar layanan"} />
          <QuickLink href="/dashboard/conversations" icon="💬" title={isTravel ? "Pesan & Dokumen" : "Percakapan"} sub={isTravel ? "Verifikasi paspor, KTP, bukti DP" : "Lihat riwayat chat pelanggan"} />
        </div>
      </div>
      <PromotionSummaryWidget />
      <BotBanner connected={business.whatsapp_connected} />
    </div>
  );
}

// ── Combined dashboard (has_order + has_booking) ──────────────────────────────
function CombinedDashboard({ stats, business, period, onPeriodChange, loading }: {
  stats: CombinedDashboardStats; business: Business;
  period: Period; onPeriodChange: (p: Period) => void; loading: boolean;
}) {
  return (
    <div style={{ animation: "fadeIn 0.4s ease" }}>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", marginBottom: 28, flexWrap: "wrap", gap: 14 }}>
        <div>
          <h2 style={{ fontFamily: "'Baloo 2'", fontSize: 28, fontWeight: 800, color: NAVY, margin: 0 }}>Halo, {business.name} ✨</h2>
          <p style={{ color: "#9CA3AF", fontSize: 14, margin: "4px 0 0" }}>
            Pesanan & janji temu {PERIOD_LABELS[period]}
          </p>
        </div>
        <PeriodFilter value={period} onChange={onPeriodChange} />
      </div>

      {!business.whatsapp_connected && <WhatsAppAlert />}

      {/* ── Orders section ── */}
      <div style={{ marginBottom: 32 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
          <span style={{ fontSize: 20 }}>🛍️</span>
          <h3 style={{ margin: 0, fontFamily: "'Baloo 2'", fontSize: 19, fontWeight: 800, color: NAVY }}>Pesanan</h3>
          <Link href="/dashboard/orders" style={{ marginLeft: "auto", fontSize: 13, fontWeight: 700, color: TEAL, textDecoration: "none" }}>Lihat semua →</Link>
        </div>
        <SellPanel stats={stats} business={business} period={period} loading={loading} />
      </div>

      {/* Divider */}
      <div style={{ height: 1, background: "#E5E7EB", marginBottom: 32 }} />

      {/* ── Appointments section ── */}
      <div style={{ marginBottom: 32 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
          <span style={{ fontSize: 20 }}>📅</span>
          <h3 style={{ margin: 0, fontFamily: "'Baloo 2'", fontSize: 19, fontWeight: 800, color: NAVY }}>Janji Temu</h3>
          <Link href="/dashboard/appointments" style={{ marginLeft: "auto", fontSize: 13, fontWeight: 700, color: TEAL, textDecoration: "none" }}>Lihat semua →</Link>
        </div>
        <ServicePanel stats={stats} business={business} period={period} loading={loading} />
      </div>

      {/* Quick links — both sides */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 14, marginBottom: 28 }}>
        <QuickLink href="/dashboard/orders"       icon="💳" title="Pantau Pesanan"  sub="Kelola pembayaran & pengiriman" />
        <QuickLink href="/dashboard/appointments" icon="📅" title="Janji Temu"      sub="Konfirmasi atau batalkan" />
        <QuickLink href="/dashboard/conversations" icon="💬" title="Percakapan"     sub="Lihat riwayat chat pelanggan" />
      </div>

      <PromotionSummaryWidget />
      <BotBanner connected={business.whatsapp_connected} />
    </div>
  );
}

// ── Custom / info bot dashboard ───────────────────────────────────────────────
function CustomDashboard({ stats, business, period, onPeriodChange, loading }: {
  stats: CustomDashboardStats; business: Business;
  period: Period; onPeriodChange: (p: Period) => void; loading: boolean;
}) {
  return (
    <div style={{ animation: "fadeIn 0.4s ease" }}>
      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", marginBottom: 28, flexWrap: "wrap", gap: 14 }}>
        <div>
          <h2 style={{ fontFamily: "'Baloo 2'", fontSize: 28, fontWeight: 800, color: NAVY, margin: 0 }}>Halo, {business.name} ✨</h2>
          <p style={{ color: "#9CA3AF", fontSize: 14, margin: "4px 0 0" }}>Aktivitas {PERIOD_LABELS[period]}</p>
        </div>
        <PeriodFilter value={period} onChange={onPeriodChange} />
      </div>
      {!business.whatsapp_connected && <WhatsAppAlert />}
      <div className="dash-stats-grid" style={{ display: "grid", gridTemplateColumns: "repeat(2,1fr)", gap: 16, marginBottom: 28, opacity: loading ? 0.5 : 1, transition: "opacity 0.3s" }}>
        <StatCard icon="💬" label="Pesan Diterima"   value={stats.messages_count}      sub="Pesan pelanggan masuk" color="#3B82F6" />
        <StatCard icon="🗣️" label="Percakapan Aktif" value={stats.active_conversations} sub="Periode ini"           color={NAVY} />
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 300px", gap: 22, marginBottom: 28 }}>
        <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 20, padding: "32px 28px" }}>
          <div style={{ fontSize: 40, marginBottom: 16, textAlign: "center" }}>🤖</div>
          <h3 style={{ textAlign: "center", fontFamily: "'Baloo 2'", fontSize: 20, color: NAVY, margin: "0 0 10px" }}>Bot Anda menjawab pertanyaan</h3>
          <p style={{ textAlign: "center", color: "#6B7280", fontSize: 14, lineHeight: 1.7, maxWidth: 400, margin: "0 auto" }}>
            Asisten merespons pelanggan Anda secara otomatis di WhatsApp menggunakan informasi yang Anda konfigurasi di pengaturan.
          </p>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <QuickLink href="/dashboard/conversations" icon="💬" title="Percakapan"   sub="Lihat riwayat chat pelanggan" />
          <QuickLink href="/dashboard/settings"      icon="⚙️" title="Pengaturan Bot" sub="Edit respons AI" />
        </div>
      </div>
      <PromotionSummaryWidget />
      <BotBanner connected={business.whatsapp_connected} />
    </div>
  );
}

// ── Root page ─────────────────────────────────────────────────────────────────
export default function DashboardPage() {
  const [stats, setStats]       = useState<AllStats | null>(null);
  const [business, setBusiness] = useState<Business | null>(null);
  const [period, setPeriod]     = useState<Period>("today");
  const [loading, setLoading]   = useState(true);
  const [statsLoading, setStatsLoading] = useState(false);

  const fetchStats = useCallback(async (p: Period) => {
    setStatsLoading(true);
    try {
      const res = await api.get<AllStats>(`/dashboard/stats?period=${p}`);
      setStats(res.data);
    } catch (err) { console.error(err); }
    finally { setStatsLoading(false); }
  }, []);

  useEffect(() => {
    Promise.all([
      api.get<AllStats>("/dashboard/stats?period=today"),
      authApi.me(),
    ])
      .then(([statsRes, bizRes]) => { setStats(statsRes.data); setBusiness(bizRes.data); })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const handlePeriodChange = (p: Period) => { setPeriod(p); fetchStats(p); };

  if (loading) return null;
  if (!stats || !business) return (
    <div style={{ padding: 40, textAlign: "center", color: "#6B7280" }}>
      <div style={{ fontSize: 40, marginBottom: 12 }}>⚠️</div>
      <p style={{ fontWeight: 700 }}>Gagal memuat data dashboard</p>
      <p style={{ fontSize: 13, marginTop: 6 }}>Coba refresh halaman ini</p>
    </div>
  );

  const props = { business, period, onPeriodChange: handlePeriodChange, loading: statsLoading };

  // ── Capability-driven routing ─────────────────────────────────────────────
  const order   = hasOrder(business);
  const booking = hasBooking(business);

  return (
    <>
      <style>{`
        @keyframes fadeIn { from { opacity:0; transform:translateY(8px); } to { opacity:1; transform:translateY(0); } }
        @media (max-width: 1100px) {
          .dash-stats-grid { grid-template-columns: 1fr 1fr !important; }
          .dash-main-grid  { grid-template-columns: 1fr !important; }
        }
        @media (max-width: 600px) {
          .dash-stats-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>

      {/* Businesses with BOTH orders and appointments */}
      {order && booking && (
        <CombinedDashboard stats={stats as CombinedDashboardStats} {...props} />
      )}

      {/* Sell-only (products_seller, fnb) */}
      {order && !booking && (
        <SellDashboard stats={stats as SellDashboardStats} {...props} />
      )}

      {/* Booking-only (service_*, health, education, transport, real_estate, events, travel_packages) */}
      {!order && booking && (
        <ServiceDashboard stats={stats as ServiceDashboardStats} {...props} />
      )}

      {/* Info-bot / custom — no orders, no bookings */}
      {!order && !booking && (
        <CustomDashboard stats={stats as CustomDashboardStats} {...props} />
      )}
    </>
  );
}