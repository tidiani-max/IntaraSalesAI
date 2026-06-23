"use client";
import { useEffect, useState, useCallback, ReactNode } from "react";
import { api, authApi } from "@/lib/api";
import Link from "next/link";
import {
  Business, DashboardStats,
  SellDashboardStats, ServiceDashboardStats, CustomDashboardStats,
} from "@/types";
import {
  ShoppingCart,
  Clock,
  MessageCircle,
  CreditCard,
  AlertTriangle,
  ArrowRight,
  Bot,
  Package,
  Utensils,
  ClipboardList,
  CheckCircle,
  Calendar,
  Building,
  Wrench,
  FileText,
  Map,
  Settings,
  TrendingUp,
  Award,
  Sparkles,
  MessageSquare
} from "lucide-react";

// ── Intara colors ─────────────────────────────────────────────────────────────
const NAVY = "#0F172A"; // Slate 900
const TEAL = "#0D9488"; // Teal 600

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

function PeriodFilter({ value, onChange }: { value: Period; onChange: (p: Period) => void }) {
  return (
    <div style={{ display: "inline-flex", background: "#F1F5F9", borderRadius: 12, padding: 4, gap: 2 }}>
      {PERIODS.map(({ key, label }) => (
        <button key={key} onClick={() => onChange(key)} style={{
          padding: "8px 16px", borderRadius: 10, border: "none", cursor: "pointer",
          fontWeight: 600, fontSize: 13, transition: "all 0.2s ease",
          background: value === key ? "#FFFFFF" : "transparent",
          color: value === key ? NAVY : "#64748B",
          boxShadow: value === key ? "0 2px 8px rgba(0,0,0,0.06)" : "none",
        }}>{label}</button>
      ))}
    </div>
  );
}

function StatCard({ icon, label, value, sub, color, badge }: {
  icon: ReactNode; label: string; value: string | number;
  sub?: string; color: string; badge?: string;
}) {
  return (
    <div style={{ background: "#FFFFFF", border: "1px solid #E2E8F0", borderRadius: 20, padding: "24px", display: "flex", alignItems: "flex-start", gap: 16, boxShadow: "0 4px 20px rgba(0,0,0,0.02)" }}>
      <div style={{ width: 48, height: 48, borderRadius: 14, flexShrink: 0, background: color + "15", color: color, display: "flex", alignItems: "center", justifyContent: "center" }}>
        {icon}
      </div>
      <div style={{ flex: 1 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
          <p style={{ margin: 0, fontSize: 12, fontWeight: 700, color: "#64748B", textTransform: "uppercase", letterSpacing: "0.05em" }}>{label}</p>
          {badge && <span style={{ background: color + "15", color, fontSize: 10, fontWeight: 700, padding: "2px 8px", borderRadius: 100, textTransform: "uppercase", letterSpacing: "0.05em" }}>{badge}</span>}
        </div>
        <p style={{ margin: 0, fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 26, fontWeight: 800, color: NAVY, lineHeight: 1.2, letterSpacing: "-0.02em" }}>{value}</p>
        {sub && <p style={{ margin: "4px 0 0", fontSize: 13, color: "#64748B" }}>{sub}</p>}
      </div>
    </div>
  );
}

function QuickLink({ href, icon, title, sub }: { href: string; icon: ReactNode; title: string; sub: string }) {
  return (
    <Link href={href} style={{ background: "#FFFFFF", border: "1px solid #E2E8F0", borderRadius: 18, padding: 20, textDecoration: "none", display: "flex", alignItems: "center", gap: 16, transition: "all 0.2s ease" }}
      onMouseEnter={e => { const el = e.currentTarget as HTMLAnchorElement; el.style.borderColor = TEAL; el.style.boxShadow = "0 8px 24px rgba(13, 148, 136, 0.08)"; }}
      onMouseLeave={e => { const el = e.currentTarget as HTMLAnchorElement; el.style.borderColor = "#E2E8F0"; el.style.boxShadow = "none"; }}
    >
      <div style={{ color: "#64748B" }}>{icon}</div>
      <div style={{ flex: 1 }}>
        <p style={{ margin: 0, fontWeight: 700, color: NAVY, fontSize: 15 }}>{title}</p>
        <p style={{ margin: "4px 0 0", fontSize: 13, color: "#64748B" }}>{sub}</p>
      </div>
      <span style={{ color: TEAL }}><ArrowRight size={20} strokeWidth={2.5} /></span>
    </Link>
  );
}

function WhatsAppAlert() {
  return (
    <div style={{ background: "#FFFBEB", border: "1px solid #FDE68A", borderRadius: 20, padding: "20px 24px", marginBottom: 24, display: "flex", alignItems: "center", gap: 18, flexWrap: "wrap", boxShadow: "0 4px 12px rgba(245, 158, 11, 0.05)" }}>
      <div style={{ background: "#FEF3C7", color: "#D97706", padding: 10, borderRadius: "50%" }}>
        <AlertTriangle size={24} strokeWidth={2.5} />
      </div>
      <div style={{ flex: 1 }}>
        <p style={{ margin: 0, fontWeight: 800, color: "#92400E", fontSize: 15 }}>WhatsApp belum terhubung</p>
        <p style={{ margin: "4px 0 0", fontSize: 14, color: "#B45309" }}>Asisten sedang tidak aktif. Hubungkan untuk menerima pesan dari pelanggan Anda.</p>
      </div>
      <Link href="/dashboard/settings" style={{ background: "#D97706", color: "#fff", padding: "10px 20px", borderRadius: 100, textDecoration: "none", fontWeight: 700, fontSize: 14, boxShadow: "0 4px 12px rgba(217, 119, 6, 0.2)", transition: "transform 0.2s" }}>
        Aktifkan sekarang
      </Link>
    </div>
  );
}

function UnpaidRevenueAlert({ unpaidRevenue, pendingCount, period }: {
  unpaidRevenue: number; pendingCount: number; period: Period;
}) {
  if (unpaidRevenue <= 0) return null;
  return (
    <div style={{ background: "#F8FAFC", border: "1px solid #E2E8F0", borderRadius: 20, padding: "20px 24px", marginBottom: 24, display: "flex", alignItems: "center", gap: 18, flexWrap: "wrap" }}>
      <div style={{ background: "#F1F5F9", color: "#475569", padding: 10, borderRadius: "50%" }}>
        <CreditCard size={24} strokeWidth={2.5} />
      </div>
      <div style={{ flex: 1 }}>
        <p style={{ margin: 0, fontWeight: 800, color: NAVY, fontSize: 15 }}>
          Rp{unpaidRevenue.toLocaleString("id-ID")} menunggu pembayaran
        </p>
        <p style={{ margin: "4px 0 0", fontSize: 14, color: "#64748B", lineHeight: 1.5 }}>
          {pendingCount} pesanan {PERIOD_LABELS[period]} belum dibayar.
        </p>
      </div>
      <Link href="/dashboard/orders" style={{ background: "#FFFFFF", color: NAVY, border: "1px solid #CBD5E1", padding: "10px 20px", borderRadius: 100, textDecoration: "none", fontWeight: 700, fontSize: 14, whiteSpace: "nowrap", boxShadow: "0 2px 4px rgba(0,0,0,0.02)" }}>
        Lihat Pesanan
      </Link>
    </div>
  );
}

function BotBanner({ connected }: { connected: boolean }) {
  if (!connected) return null;
  return (
    <div style={{ background: `linear-gradient(135deg, ${NAVY} 0%, #1E293B 100%)`, borderRadius: 24, padding: "32px 40px", color: "#fff", display: "flex", alignItems: "center", justifyContent: "space-between", boxShadow: "0 20px 40px rgba(15, 23, 42, 0.15)", position: "relative", overflow: "hidden" }}>
      {/* Decorative abstract circles */}
      <div style={{ position: "absolute", top: -50, right: -20, width: 200, height: 200, background: "radial-gradient(circle, rgba(13,148,136,0.3) 0%, rgba(13,148,136,0) 70%)" }} />
      <div style={{ position: "absolute", bottom: -80, right: 100, width: 250, height: 250, background: "radial-gradient(circle, rgba(56,189,248,0.15) 0%, rgba(56,189,248,0) 70%)" }} />
      
      <div style={{ position: "relative", zIndex: 2 }}>
        <div style={{ display: "inline-flex", alignItems: "center", gap: 8, background: "rgba(204, 251, 241, 0.1)", color: "#5EEAD4", padding: "6px 14px", borderRadius: 100, fontSize: 12, fontWeight: 700, marginBottom: 16, border: "1px solid rgba(94, 234, 212, 0.2)", letterSpacing: "0.05em" }}>
          <Sparkles size={14} />
          INTARA AI AKTIF
        </div>
        <h4 style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 24, fontWeight: 800, margin: "0 0 8px", letterSpacing: "-0.02em" }}>Asisten Anda bekerja untuk Anda</h4>
        <p style={{ opacity: 0.8, fontSize: 15, maxWidth: 460, margin: 0, lineHeight: 1.6 }}>AI merespons pelanggan Anda di WhatsApp secara otomatis dan cerdas, bahkan saat Anda sedang istirahat.</p>
      </div>
      <div style={{ position: "relative", zIndex: 2, background: "rgba(255,255,255,0.1)", padding: 20, borderRadius: 24, backdropFilter: "blur(12px)", border: "1px solid rgba(255,255,255,0.1)" }}>
        <Bot size={48} color="#5EEAD4" strokeWidth={1.5} style={{ margin: "0 auto 16px", display: "block" }} />
      </div>
    </div>
  );
}

// ── Sell dashboard (products_seller, fnb) ─────────────────────────────────────
function SellDashboard({ stats, business, period, onPeriodChange, loading }: {
  stats: SellDashboardStats; business: Business;
  period: Period; onPeriodChange: (p: Period) => void; loading: boolean;
}) {
  const isFnb = business.business_type === "fnb";
  const unpaidRevenue = (stats as any).unpaid_revenue ?? 0;

  return (
    <div style={{ animation: "fadeIn 0.5s ease" }}>
      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", marginBottom: 32, flexWrap: "wrap", gap: 16 }}>
        <div>
          <h2 style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 28, fontWeight: 800, color: NAVY, margin: 0, letterSpacing: "-0.03em" }}>
            Halo, {business.name}
          </h2>
          <p style={{ color: "#64748B", fontSize: 15, margin: "6px 0 0" }}>
            Ringkasan {isFnb ? "pesanan" : "penjualan"} {PERIOD_LABELS[period]}
          </p>
        </div>
        <PeriodFilter value={period} onChange={onPeriodChange} />
      </div>

      {!business.whatsapp_connected && <WhatsAppAlert />}
      <UnpaidRevenueAlert unpaidRevenue={unpaidRevenue} pendingCount={stats.pending_orders} period={period} />

      <div className="dash-stats-grid" style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 20, marginBottom: 32, opacity: loading ? 0.5 : 1, transition: "opacity 0.3s" }}>
        <StatCard icon={isFnb ? <Utensils size={24} /> : <Package size={24} />} label="Pesanan" value={stats.orders_count} sub="Total periode ini" color="#3B82F6" />
        <StatCard icon={<Clock size={24} />} label="Menunggu Pembayaran" value={stats.pending_orders} sub="Pelanggan belum bayar" color="#F59E0B" badge="Live" />
        <StatCard icon={<MessageCircle size={24} />} label="Pesan Diterima" value={stats.messages_count} sub="Pesan WhatsApp masuk" color="#6366F1" />
        
        <div style={{ background: "#FFFFFF", border: "1px solid #E2E8F0", borderRadius: 20, padding: "24px", display: "flex", alignItems: "flex-start", gap: 16, position: "relative", overflow: "hidden", boxShadow: "0 10px 30px rgba(13, 148, 136, 0.08)" }}>
          <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 4, background: TEAL }} />
          <div style={{ width: 48, height: 48, borderRadius: 14, flexShrink: 0, background: `${TEAL}15`, color: TEAL, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <TrendingUp size={24} />
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
              <p style={{ margin: 0, fontSize: 12, fontWeight: 700, color: "#64748B", textTransform: "uppercase", letterSpacing: "0.05em" }}>Omzet</p>
              <span style={{ background: `${TEAL}15`, color: TEAL, fontSize: 10, fontWeight: 800, padding: "2px 8px", borderRadius: 100, textTransform: "uppercase", letterSpacing: "0.05em" }}>Lunas</span>
            </div>
            <p style={{ margin: 0, fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 26, fontWeight: 800, color: NAVY, lineHeight: 1.2, letterSpacing: "-0.02em" }}>
              Rp{stats.total_revenue.toLocaleString("id-ID")}
            </p>
            <p style={{ margin: "4px 0 0", fontSize: 13, color: "#64748B" }}>
              Terkonfirmasi
              {unpaidRevenue > 0 && <span style={{ color: "#D97706", fontWeight: 600 }}> · +Rp{unpaidRevenue.toLocaleString("id-ID")}</span>}
            </p>
          </div>
        </div>
      </div>

      <div className="dash-main-grid" style={{ display: "grid", gridTemplateColumns: "1fr 340px", gap: 24, marginBottom: 32 }}>
        <div style={{ background: "#FFFFFF", border: "1px solid #E2E8F0", borderRadius: 24, padding: "28px", boxShadow: "0 4px 20px rgba(0,0,0,0.02)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 24 }}>
            <div style={{ background: "#F1F5F9", padding: 8, borderRadius: 10, color: "#475569" }}>
              <Award size={20} />
            </div>
            <h3 style={{ margin: 0, fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 18, fontWeight: 800, color: NAVY }}>
              {isFnb ? "Menu Terlaris" : "Produk Terlaris"}
            </h3>
          </div>
          
          {stats.top_products.length === 0 ? (
            <div style={{ textAlign: "center", padding: "40px 0", color: "#94A3B8" }}>
              <Package size={48} strokeWidth={1} style={{ display: "block", margin: "0 auto 16px auto", opacity: 0.5 }} />
              <p style={{ margin: 0, fontWeight: 600, fontSize: 15, color: "#64748B" }}>Belum ada penjualan terkonfirmasi</p>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
              {stats.top_products.map((p, i) => {
                const colors = [TEAL, "#3B82F6", "#8B5CF6", "#CBD5E1", "#CBD5E1"];
                const max = Math.max(...stats.top_products.map(x => x.total_sold));
                const pct = Math.round((p.total_sold / max) * 100);
                return (
                  <div key={p.product_name}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                        <span style={{ fontSize: 13, fontWeight: 800, color: i < 3 ? colors[i] : "#94A3B8", background: i < 3 ? `${colors[i]}15` : "#F1F5F9", width: 24, height: 24, display: "flex", alignItems: "center", justifyContent: "center", borderRadius: "50%" }}>
                          {i + 1}
                        </span>
                        <span style={{ fontWeight: 600, color: NAVY, fontSize: 15 }}>{p.product_name}</span>
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                        <span style={{ fontSize: 14, color: "#64748B" }}>{p.total_sold}x</span>
                        <span style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 15, fontWeight: 800, color: NAVY }}>Rp{p.revenue.toLocaleString("id-ID")}</span>
                      </div>
                    </div>
                    <div style={{ height: 6, background: "#F1F5F9", borderRadius: 100, overflow: "hidden" }}>
                      <div style={{ width: `${pct}%`, height: "100%", background: colors[i] ?? "#CBD5E1", borderRadius: 100 }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
        
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <QuickLink href="/dashboard/orders" icon={isFnb ? <ClipboardList size={24} /> : <CreditCard size={24} />} title={isFnb ? "Lihat Pesanan" : "Pantau Pesanan"} sub="Kelola pembayaran & status" />
          <QuickLink href="/dashboard/products" icon={isFnb ? <Utensils size={24} /> : <Package size={24} />} title={isFnb ? "Menu Saya" : "Katalog Produk"} sub={isFnb ? "Tambah atau edit menu" : "Tambah atau edit stok"} />
          <QuickLink href="/dashboard/conversations" icon={<MessageCircle size={24} />} title="Percakapan" sub="Riwayat interaksi pelanggan" />
        </div>
      </div>
      <BotBanner connected={business.whatsapp_connected} />
    </div>
  );
}

// ── Service dashboard (service_information, health, education, real_estate, events, transport) ──
function ServiceDashboard({ stats, business, period, onPeriodChange, loading }: {
  stats: ServiceDashboardStats; business: Business;
  period: Period; onPeriodChange: (p: Period) => void; loading: boolean;
}) {
  return (
    <div style={{ animation: "fadeIn 0.5s ease" }}>
      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", marginBottom: 32, flexWrap: "wrap", gap: 16 }}>
        <div>
          <h2 style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 28, fontWeight: 800, color: NAVY, margin: 0, letterSpacing: "-0.03em" }}>Halo, {business.name}</h2>
          <p style={{ color: "#64748B", fontSize: 15, margin: "6px 0 0" }}>Ringkasan janji temu {PERIOD_LABELS[period]}</p>
        </div>
        <PeriodFilter value={period} onChange={onPeriodChange} />
      </div>
      
      {!business.whatsapp_connected && <WhatsAppAlert />}
      
      {stats.today_appointments > 0 && (
        <div style={{ background: "#F0FDF4", border: "1px solid #BBF7D0", borderRadius: 20, padding: "20px 24px", marginBottom: 24, display: "flex", alignItems: "center", gap: 18, boxShadow: "0 4px 12px rgba(22, 163, 74, 0.05)" }}>
          <div style={{ background: "#DCFCE7", color: "#16A34A", padding: 10, borderRadius: "50%" }}>
            <Calendar size={24} strokeWidth={2.5} />
          </div>
          <div style={{ flex: 1 }}>
            <p style={{ margin: 0, fontWeight: 800, color: "#14532D", fontSize: 15 }}>{stats.today_appointments} janji temu hari ini</p>
            <p style={{ margin: "4px 0 0", fontSize: 14, color: "#166534" }}>Ada jadwal yang menanti Anda hari ini. Cek rinciannya sekarang.</p>
          </div>
          <Link href="/dashboard/appointments" style={{ background: "#16A34A", color: "#fff", padding: "10px 20px", borderRadius: 100, textDecoration: "none", fontWeight: 700, fontSize: 14, boxShadow: "0 4px 12px rgba(22, 163, 74, 0.2)", transition: "transform 0.2s" }}>
            Lihat Jadwal
          </Link>
        </div>
      )}
      
      <div className="dash-stats-grid" style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 20, marginBottom: 32, opacity: loading ? 0.5 : 1, transition: "opacity 0.3s" }}>
        <StatCard icon={<ClipboardList size={24} />} label="Total Permintaan" value={stats.total_appointments} sub="Diterima periode ini" color="#3B82F6" />
        <StatCard icon={<Clock size={24} />} label="Perlu Konfirmasi" value={stats.pending_appointments} sub="Menunggu respons" color="#F59E0B" badge="Live" />
        <StatCard icon={<CheckCircle size={24} />} label="Dikonfirmasi" value={stats.confirmed_appointments} sub="Janji temu mendatang" color={TEAL} />
        <StatCard icon={<MessageCircle size={24} />} label="Pesan Diterima" value={stats.messages_count} sub="Interaksi via WhatsApp" color="#8B5CF6" />
      </div>
      
      <div className="dash-main-grid" style={{ display: "grid", gridTemplateColumns: "1fr 340px", gap: 24, marginBottom: 32 }}>
        <div style={{ background: "#FFFFFF", border: "1px solid #E2E8F0", borderRadius: 24, padding: "28px", boxShadow: "0 4px 20px rgba(0,0,0,0.02)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 24 }}>
            <div style={{ background: "#F1F5F9", padding: 8, borderRadius: 10, color: "#475569" }}>
              <TrendingUp size={20} />
            </div>
            <h3 style={{ margin: 0, fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 18, fontWeight: 800, color: NAVY }}>Layanan Paling Diminati</h3>
          </div>
          
          {(stats.top_services ?? []).length === 0 ? (
            <div style={{ textAlign: "center", padding: "40px 0", color: "#94A3B8" }}>
              <Wrench size={48} strokeWidth={1} style={{ display: "block", margin: "0 auto 16px auto", opacity: 0.5 }} />
              <p style={{ margin: 0, fontWeight: 600, fontSize: 15, color: "#64748B" }}>Belum ada janji temu tercatat</p>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
              {(stats.top_services ?? []).map((s, i) => {
                const colors = [TEAL, "#3B82F6", "#8B5CF6", "#CBD5E1"];
                const max = Math.max(...(stats.top_services ?? []).map(x => x.total_bookings));
                const pct = Math.round((s.total_bookings / max) * 100);
                return (
                  <div key={s.service_name}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                        <span style={{ fontSize: 13, fontWeight: 800, color: i < 3 ? colors[i] : "#94A3B8", background: i < 3 ? `${colors[i]}15` : "#F1F5F9", width: 24, height: 24, display: "flex", alignItems: "center", justifyContent: "center", borderRadius: "50%" }}>
                          {i + 1}
                        </span>
                        <span style={{ fontWeight: 600, color: NAVY, fontSize: 15 }}>{s.service_name}</span>
                      </div>
                      <span style={{ fontSize: 14, color: "#64748B" }}>{s.total_bookings}x dipesan</span>
                    </div>
                    <div style={{ height: 6, background: "#F1F5F9", borderRadius: 100, overflow: "hidden" }}>
                      <div style={{ width: `${pct}%`, height: "100%", background: colors[i] ?? "#CBD5E1", borderRadius: 100 }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
        
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <QuickLink href="/dashboard/appointments" icon={<Calendar size={24} />} title="Kelola Jadwal" sub="Konfirmasi atau batalkan" />
          <QuickLink href="/dashboard/products" icon={<Wrench size={24} />} title="Layanan Saya" sub="Edit daftar layanan" />
          <QuickLink href="/dashboard/conversations" icon={<MessageCircle size={24} />} title="Percakapan" sub="Lihat riwayat interaksi" />
        </div>
      </div>
      <BotBanner connected={business.whatsapp_connected} />
    </div>
  );
}

// ── Travel / Hajj & Umrah dashboard ───────────────────────────────────────────
function TravelDashboard({ stats, business, period, onPeriodChange, loading }: {
  stats: ServiceDashboardStats; business: Business;
  period: Period; onPeriodChange: (p: Period) => void; loading: boolean;
}) {
  const pendingDocs  = (stats as any).pending_docs  ?? 0;
  const pendingDp    = (stats as any).pending_dp    ?? 0;

  return (
    <div style={{ animation: "fadeIn 0.5s ease" }}>
      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", marginBottom: 32, flexWrap: "wrap", gap: 16 }}>
        <div>
          <h2 style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 28, fontWeight: 800, color: NAVY, margin: 0, letterSpacing: "-0.03em" }}>
            Halo, {business.name}
          </h2>
          <p style={{ color: "#64748B", fontSize: 15, margin: "6px 0 0" }}>
            Pendaftaran Haji & Umrah {PERIOD_LABELS[period]}
          </p>
        </div>
        <PeriodFilter value={period} onChange={onPeriodChange} />
      </div>

      {!business.whatsapp_connected && <WhatsAppAlert />}

      {/* Urgent alerts */}
      {pendingDocs > 0 && (
        <div style={{ background: "#FEF2F2", border: "1px solid #FECACA", borderRadius: 20, padding: "20px 24px", marginBottom: 16, display: "flex", alignItems: "center", gap: 18, boxShadow: "0 4px 12px rgba(220, 38, 38, 0.05)" }}>
          <div style={{ background: "#FEE2E2", color: "#DC2626", padding: 10, borderRadius: "50%" }}>
            <FileText size={24} strokeWidth={2.5} />
          </div>
          <div style={{ flex: 1 }}>
            <p style={{ margin: 0, fontWeight: 800, color: "#991B1B", fontSize: 15 }}>{pendingDocs} dokumen menunggu verifikasi</p>
            <p style={{ margin: "4px 0 0", fontSize: 14, color: "#B91C1C" }}>Paspor, KTP, atau bukti vaksin calon jamaah perlu dikonfirmasi.</p>
          </div>
          <Link href="/dashboard/conversations" style={{ background: "#DC2626", color: "#fff", padding: "10px 20px", borderRadius: 100, textDecoration: "none", fontWeight: 700, fontSize: 14, whiteSpace: "nowrap", boxShadow: "0 4px 12px rgba(220, 38, 38, 0.2)" }}>
            Verifikasi
          </Link>
        </div>
      )}
      {pendingDp > 0 && (
        <div style={{ background: "#F0FDF4", border: "1px solid #BBF7D0", borderRadius: 20, padding: "20px 24px", marginBottom: 24, display: "flex", alignItems: "center", gap: 18, boxShadow: "0 4px 12px rgba(22, 163, 74, 0.05)" }}>
          <div style={{ background: "#DCFCE7", color: "#16A34A", padding: 10, borderRadius: "50%" }}>
            <CreditCard size={24} strokeWidth={2.5} />
          </div>
          <div style={{ flex: 1 }}>
            <p style={{ margin: 0, fontWeight: 800, color: "#14532D", fontSize: 15 }}>{pendingDp} bukti bayar menunggu konfirmasi</p>
            <p style={{ margin: "4px 0 0", fontSize: 14, color: "#166534" }}>Calon jamaah sudah mengirimkan bukti transfer pendaftaran.</p>
          </div>
          <Link href="/dashboard/conversations" style={{ background: "#16A34A", color: "#fff", padding: "10px 20px", borderRadius: 100, textDecoration: "none", fontWeight: 700, fontSize: 14, whiteSpace: "nowrap", boxShadow: "0 4px 12px rgba(22, 163, 74, 0.2)" }}>
            Konfirmasi
          </Link>
        </div>
      )}

      {/* Stats */}
      <div className="dash-stats-grid" style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 20, marginBottom: 32, opacity: loading ? 0.5 : 1, transition: "opacity 0.3s" }}>
        <StatCard icon={<Building size={24} />} label="Pendaftar" value={stats.total_appointments} sub="Periode ini" color="#3B82F6" />
        <StatCard icon={<Clock size={24} />} label="Perlu Tindakan" value={stats.pending_appointments} sub="Menunggu proses" color="#F59E0B" badge="Live" />
        <StatCard icon={<CheckCircle size={24} />} label="Berjalan" value={stats.confirmed_appointments} sub="Terkonfirmasi" color={TEAL} />
        <StatCard icon={<MessageCircle size={24} />} label="Interaksi" value={stats.messages_count} sub="Pesan WhatsApp" color="#8B5CF6" />
      </div>

      <div className="dash-main-grid" style={{ display: "grid", gridTemplateColumns: "1fr 340px", gap: 24, marginBottom: 32 }}>
        {/* Top packages */}
        <div style={{ background: "#FFFFFF", border: "1px solid #E2E8F0", borderRadius: 24, padding: "28px", boxShadow: "0 4px 20px rgba(0,0,0,0.02)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 24 }}>
            <div style={{ background: "#F1F5F9", padding: 8, borderRadius: 10, color: "#475569" }}>
              <TrendingUp size={20} />
            </div>
            <h3 style={{ margin: 0, fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 18, fontWeight: 800, color: NAVY }}>Paket Paling Diminati</h3>
          </div>
          
          {(stats.top_services ?? []).length === 0 ? (
            <div style={{ textAlign: "center", padding: "40px 0", color: "#94A3B8" }}>
              <Map size={48} strokeWidth={1} style={{ display: "block", margin: "0 auto 16px auto", opacity: 0.5 }} />
              <p style={{ margin: 0, fontWeight: 600, fontSize: 15, color: "#64748B" }}>Belum ada pendaftaran</p>
              <p style={{ margin: "6px 0 0", fontSize: 14 }}>Paket perjalanan yang dipilih jamaah akan muncul di sini.</p>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
              {(stats.top_services ?? []).map((s, i) => {
                const colors = [TEAL, "#3B82F6", "#8B5CF6", "#CBD5E1"];
                const max = Math.max(...(stats.top_services ?? []).map(x => x.total_bookings));
                const pct = Math.round((s.total_bookings / max) * 100);
                return (
                  <div key={s.service_name}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                        <span style={{ fontSize: 13, fontWeight: 800, color: i < 3 ? colors[i] : "#94A3B8", background: i < 3 ? `${colors[i]}15` : "#F1F5F9", width: 24, height: 24, display: "flex", alignItems: "center", justifyContent: "center", borderRadius: "50%" }}>
                          {i + 1}
                        </span>
                        <span style={{ fontWeight: 600, color: NAVY, fontSize: 15 }}>{s.service_name}</span>
                      </div>
                      <span style={{ fontSize: 14, color: "#64748B" }}>{s.total_bookings} jamaah</span>
                    </div>
                    <div style={{ height: 6, background: "#F1F5F9", borderRadius: 100, overflow: "hidden" }}>
                      <div style={{ width: `${pct}%`, height: "100%", background: colors[i] ?? "#CBD5E1", borderRadius: 100 }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Quick links — travel specific */}
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <QuickLink href="/dashboard/products"     icon={<Map size={24} />} title="Katalog Paket"    sub="Edit paket perjalanan umrah/haji" />
          <QuickLink href="/dashboard/appointments" icon={<ClipboardList size={24} />} title="Data Jamaah"         sub="Pantau pendaftar & status" />
          <QuickLink href="/dashboard/conversations" icon={<MessageCircle size={24} />} title="Chat & Berkas"       sub="Verifikasi dokumen jamaah" />
        </div>
      </div>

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
    <div style={{ animation: "fadeIn 0.5s ease" }}>
      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", marginBottom: 32, flexWrap: "wrap", gap: 16 }}>
        <div>
          <h2 style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 28, fontWeight: 800, color: NAVY, margin: 0, letterSpacing: "-0.03em" }}>Halo, {business.name}</h2>
          <p style={{ color: "#64748B", fontSize: 15, margin: "6px 0 0" }}>Ringkasan aktivitas {PERIOD_LABELS[period]}</p>
        </div>
        <PeriodFilter value={period} onChange={onPeriodChange} />
      </div>
      
      {!business.whatsapp_connected && <WhatsAppAlert />}
      
      <div className="dash-stats-grid" style={{ display: "grid", gridTemplateColumns: "repeat(2,1fr)", gap: 20, marginBottom: 32, opacity: loading ? 0.5 : 1, transition: "opacity 0.3s" }}>
        <StatCard icon={<MessageCircle size={24} />} label="Total Pesan" value={stats.messages_count} sub="Pesan diterima" color="#3B82F6" />
        <StatCard icon={<MessageSquare size={24} />} label="Percakapan Aktif" value={stats.active_conversations} sub="Sesi komunikasi berjalan" color={TEAL} />
      </div>
      
      <div className="dash-main-grid" style={{ display: "grid", gridTemplateColumns: "1fr 340px", gap: 24, marginBottom: 32 }}>
        <div style={{ background: "#FFFFFF", border: "1px solid #E2E8F0", borderRadius: 24, padding: "40px 32px", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", boxShadow: "0 4px 20px rgba(0,0,0,0.02)" }}>
          <div style={{ background: "#F0FDFA", color: TEAL, padding: 20, borderRadius: "50%", marginBottom: 24 }}>
            <Bot size={40} strokeWidth={1.5} />
          </div>
          <h3 style={{ textAlign: "center", fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 22, color: NAVY, margin: "0 0 12px", fontWeight: 800 }}>Bot Anda siap merespons</h3>
          <p style={{ textAlign: "center", color: "#64748B", fontSize: 15, lineHeight: 1.7, maxWidth: 460, margin: 0 }}>
            Asisten merespons pelanggan Anda secara otomatis di WhatsApp menggunakan informasi yang telah dikonfigurasi di pengaturan.
          </p>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <QuickLink href="/dashboard/conversations" icon={<MessageCircle size={24} />} title="Riwayat Chat" sub="Pantau aktivitas pelanggan" />
          <QuickLink href="/dashboard/settings" icon={<Settings size={24} />} title="Pengaturan AI" sub="Edit instruksi & identitas bot" />
        </div>
      </div>
      <BotBanner connected={business.whatsapp_connected} />
    </div>
  );
}

// ── Root page ─────────────────────────────────────────────────────────────────
export default function DashboardPage() {
  const [stats, setStats]       = useState<DashboardStats | null>(null);
  const [business, setBusiness] = useState<Business | null>(null);
  const [period, setPeriod]     = useState<Period>("today");
  const [loading, setLoading]   = useState(true);
  const [statsLoading, setStatsLoading] = useState(false);

  const fetchStats = useCallback(async (p: Period) => {
    setStatsLoading(true);
    try {
      const res = await api.get<DashboardStats>(`/dashboard/stats?period=${p}`);
      setStats(res.data);
    } catch (err) { console.error(err); }
    finally { setStatsLoading(false); }
  }, []);

  useEffect(() => {
    Promise.all([
      api.get<DashboardStats>("/dashboard/stats?period=today"),
      authApi.me(),
    ])
      .then(([statsRes, bizRes]) => { setStats(statsRes.data); setBusiness(bizRes.data); })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const handlePeriodChange = (p: Period) => { setPeriod(p); fetchStats(p); };

  if (loading) return null;
  if (!stats || !business) return (
    <div style={{ padding: 60, textAlign: "center", color: "#64748B", background: "#FFFFFF", borderRadius: 24, border: "1px solid #E2E8F0", margin: 40 }}>
      <AlertTriangle size={48} strokeWidth={1.5} style={{ margin: "0 auto 16px", display: "block", opacity: 0.5, color: "#94A3B8" }} />
      <p style={{ fontWeight: 700, fontSize: 16, color: "#0F172A", margin: "0 0 8px" }}>Gagal memuat data dashboard</p>
      <p style={{ fontSize: 14, margin: 0 }}>Coba refresh halaman ini untuk memuat ulang data.</p>
    </div>
  );

  const props = { business, period, onPeriodChange: handlePeriodChange, loading: statsLoading };

  const type = business.business_type;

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

      {/* Sell types */}
      {(type === "products_seller" || type === "fnb") && (
        <SellDashboard stats={stats as SellDashboardStats} {...props} />
      )}

      {/* Service / appointment types */}
      {(type === "service_information" ||
        type === "health" ||
        type === "education" ||
        type === "real_estate" ||
        type === "events" ||
        type === "transport") && (
        <ServiceDashboard stats={stats as ServiceDashboardStats} {...props} />
      )}

      {/* Travel / Haji & Umrah — reuses ServiceDashboardStats shape from backend */}
      {type === "travel_packages" && (
        <TravelDashboard stats={stats as ServiceDashboardStats} {...props} />
      )}

      {/* Generic info bot */}
      {type === "custom" && (
        <CustomDashboard stats={stats as CustomDashboardStats} {...props} />
      )}

      {/* Safety net — unknown future types show custom bot view */}
      {!["products_seller","fnb","service_information","health","education",
         "real_estate","events","transport","travel_packages","custom"].includes(type) && (
        <CustomDashboard stats={stats as CustomDashboardStats} {...props} />
      )}
    </>
  );
}