"use client";
import { useEffect, useState, useCallback } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import Cookies from "js-cookie";
import { authApi, subscriptionApi } from "@/lib/api";
import { Business, BusinessType, SubscriptionInfo } from "@/types";

declare global {
  interface Window {
    snap?: {
      pay: (token: string, options: {
        onSuccess: (result: any) => void;
        onPending: (result: any) => void;
        onError:   (result: any) => void;
        onClose:   () => void;
      }) => void;
    };
  }
}

// ── Midtrans Snap script loader ────────────────────────────────────────────────
function useMidtransSnap(clientKey: string | null) {
  useEffect(() => {
    if (!clientKey) return;
    const existing = document.getElementById("midtrans-snap-script");
    if (existing) return;
    const script  = document.createElement("script");
    script.id     = "midtrans-snap-script";
    script.src    = process.env.NEXT_PUBLIC_MIDTRANS_IS_PRODUCTION === "true"
      ? "https://app.midtrans.com/snap/snap.js"
      : "https://app.sandbox.midtrans.com/snap/snap.js";
    script.setAttribute("data-client-key", clientKey);
    script.async  = true;
    document.body.appendChild(script);
  }, [clientKey]);
}

// ── Subscription Banner ────────────────────────────────────────────────────────
function SubscriptionBanner() {
  const router = useRouter();
  const [info, setInfo]           = useState<SubscriptionInfo | null>(null);
  const [paying, setPaying]       = useState(false);
  const [clientKey, setClientKey] = useState<string | null>(null);

  useMidtransSnap(clientKey);

  const load = useCallback(async () => {
    try {
      const r = await subscriptionApi.status();
      setInfo(r.data);
    } catch { /* silent */ }
  }, []);

  useEffect(() => { load(); }, [load]);

  // Poll every 60s so the banner refreshes automatically
  useEffect(() => {
    const t = setInterval(load, 60_000);
    return () => clearInterval(t);
  }, [load]);

  const handlePay = async () => {
    setPaying(true);
    try {
      const r = await subscriptionApi.createTransaction();
      const { snap_token, client_key } = r.data;
      setClientKey(client_key);
      await new Promise(res => setTimeout(res, 800));
      if (!window.snap) {
        alert("Midtrans Snap belum siap. Refresh halaman dan coba lagi.");
        setPaying(false);
        return;
      }
      window.snap.pay(snap_token, {
        onSuccess: () => {
          load();
          router.push("/dashboard/settings?payment=done");
        },
        onPending: () => {
          load();
          alert("Pembayaran tertunda. Selesaikan pembayaran Anda dan halaman akan diperbarui secara otomatis.");
        },
        onError: () => { alert("Pembayaran gagal. Silakan coba lagi."); },
        onClose:  () => {},
      });
    } catch (e: any) {
      alert(e?.response?.data?.detail || "Gagal membuat transaksi. Coba lagi.");
    } finally {
      setPaying(false);
    }
  };

  if (!info) return null;

  // ── Expired / suspended ────────────────────────────────────────────────────
  if (info.is_expired) {
    return (
      <div style={{
        background: "linear-gradient(90deg, #7F1D1D, #991B1B)", color: "white",
        padding: "14px 24px", display: "flex", alignItems: "center",
        justifyContent: "space-between", flexWrap: "wrap", gap: 12,
        fontSize: 14, fontWeight: 600,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span style={{ fontSize: 20 }}>🔴</span>
          <div>
            <strong style={{ fontSize: 15 }}>Langganan Anda telah berakhir.</strong>
            <span style={{ marginLeft: 8, opacity: 0.9 }}>
              WhatsApp AI Anda tidak aktif. Bayar sekarang untuk mengaktifkan kembali.
            </span>
          </div>
        </div>
        <button onClick={handlePay} disabled={paying} style={{
          background: "white", color: "#991B1B", border: "none", borderRadius: 100,
          padding: "10px 24px", fontWeight: 800, fontSize: 14,
          cursor: paying ? "not-allowed" : "pointer", opacity: paying ? 0.7 : 1, whiteSpace: "nowrap",
        }}>
          {paying ? "⏳ Memuat…" : "💳 Bayar Rp 350.000"}
        </button>
      </div>
    );
  }

  // ── Trial countdown ────────────────────────────────────────────────────────
  if (info.subscription_status === "trial" && info.days_remaining !== null) {
    const daysLeft = info.days_remaining;
    const urgent   = daysLeft <= 2;
    const bg       = urgent
      ? "linear-gradient(90deg, #92400E, #B45309)"
      : "linear-gradient(90deg, #1B2A6B, #2A9D8F)";
    return (
      <div style={{
        background: bg, color: "white", padding: "12px 24px",
        display: "flex", alignItems: "center", justifyContent: "space-between",
        flexWrap: "wrap", gap: 12, fontSize: 14, fontWeight: 600,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span style={{ fontSize: 20 }}>{urgent ? "⚠️" : "🎁"}</span>
          <span>
            {daysLeft === 0 ? "Trial Anda berakhir hari ini!" : `Trial gratis: ${daysLeft} hari tersisa.`}
            <span style={{ marginLeft: 8, opacity: 0.85, fontWeight: 400 }}>
              Langganan Rp 350.000/bulan untuk tetap aktif.
            </span>
          </span>
        </div>
        <button onClick={handlePay} disabled={paying} style={{
          background: "rgba(255,255,255,0.15)", color: "white",
          border: "2px solid rgba(255,255,255,0.4)", borderRadius: 100,
          padding: "8px 20px", fontWeight: 800, fontSize: 13,
          cursor: paying ? "not-allowed" : "pointer", opacity: paying ? 0.7 : 1,
          whiteSpace: "nowrap", backdropFilter: "blur(4px)",
        }}>
          {paying ? "⏳ Memuat…" : "💳 Berlangganan Sekarang"}
        </button>
      </div>
    );
  }

  // ── Active — soft reminder in last 5 days ─────────────────────────────────
  if (
    info.subscription_status === "active" &&
    info.days_remaining !== null &&
    info.days_remaining <= 5
  ) {
    return (
      <div style={{
        background: "linear-gradient(90deg, #1E3A5F, #1B4332)", color: "white",
        padding: "10px 24px", display: "flex", alignItems: "center",
        justifyContent: "space-between", flexWrap: "wrap", gap: 12,
        fontSize: 13, fontWeight: 600,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span>🔔</span>
          <span>
            Langganan Anda berakhir dalam {info.days_remaining} hari.
            <span style={{ marginLeft: 6, opacity: 0.8, fontWeight: 400 }}>Perpanjang sekarang agar tidak terputus.</span>
          </span>
        </div>
        <button onClick={handlePay} disabled={paying} style={{
          background: "rgba(255,255,255,0.15)", color: "white",
          border: "2px solid rgba(255,255,255,0.3)", borderRadius: 100,
          padding: "7px 18px", fontWeight: 800, fontSize: 12,
          cursor: paying ? "not-allowed" : "pointer", opacity: paying ? 0.7 : 1, whiteSpace: "nowrap",
        }}>
          {paying ? "⏳" : "💳 Perpanjang"}
        </button>
      </div>
    );
  }

  return null;
}

// ── Nav items (capability-driven) ───────────────────────────────────────────
// Replaces the old hardcoded per-type switch. Which items appear is now
// determined by resolved capability flags on the Business object
// (has_catalog / supports_order / supports_booking) instead of duplicating
// a full nav array per business_type. Label/icon variety per type is kept
// (e.g. "Pesanan" vs "Reservasi" vs "Janji Temu") via small lookup maps,
// since that's what reads naturally in Indonesian for each vertical —
// only the *gating* (whether the item shows at all) is now capability-driven.
interface NavItem {
  href: string;
  label: string;
  icon: string;
}

// Catalog page label/icon per type — purely cosmetic, catalog SHAPE itself
// is still controlled by getConfig() in products/page.tsx (unaffected by
// this refactor — has_catalog only gates whether the nav link shows, and per
// your instruction the catalog nav link always shows regardless of has_catalog).
const CATALOG_NAV: Record<BusinessType, { label: string; icon: string }> = {
  products_seller:    { label: "Produk",        icon: "📦" },
  fnb:                 { label: "Menu",          icon: "🍽️" },
  service_information: { label: "Layanan Saya",  icon: "🛠️" },
  transport:           { label: "Layanan Saya",  icon: "🚗" },
  health:              { label: "Layanan Saya",  icon: "🏥" },
  education:           { label: "Layanan Saya",  icon: "📚" },
  real_estate:         { label: "Properti Saya", icon: "🏠" },
  events:              { label: "Acara Saya",    icon: "🎉" },
  travel_packages:     { label: "Paket",         icon: "🕌" },
  custom:              { label: "Produk",        icon: "📦" },
};

// Order page label/icon per type (only products_seller / fnb have supports_order = true today)
const ORDER_NAV: Record<string, { label: string; icon: string }> = {
  products_seller:     { label: "Pesanan", icon: "💳" },
  fnb:                  { label: "Pesanan", icon: "🧾" },
  service_information:  { label: "Pesanan", icon: "💳" },
};

// Booking (appointments) page label/icon per type
const BOOKING_NAV: Record<string, { label: string; icon: string }> = {
  service_information: { label: "Janji Temu", icon: "📅" },
  health:               { label: "Janji Temu", icon: "📅" },
  education:            { label: "Janji Temu", icon: "📅" },
  real_estate:          { label: "Janji Temu", icon: "📅" },
  events:               { label: "Reservasi",  icon: "🎟️" },
  transport:            { label: "Reservasi",  icon: "📅" },
  travel_packages:      { label: "Janji Temu", icon: "📋" },
};

const SHARED_TAIL: NavItem[] = [
  { href: "/dashboard/settings",      label: "Pengaturan", icon: "⚙️" },
  { href: "/dashboard/conversations", label: "Pesan",      icon: "💬" },
  { href: "/dashboard/promotions",    label: "Promosi",    icon: "📢" },
  { href: "/dashboard/coupons",       label: "Kupon",      icon: "🎟️" },
  { href: "/dashboard/analytics",     label: "Analitik",   icon: "📊" },
  { href: "/dashboard/account",       label: "Akun Saya",  icon: "👤" },
];

// NOTE: catalog nav item ALWAYS shows regardless of has_catalog, per
// product decision — has_catalog is not used to gate /dashboard/products.
function getNavItems(business: Business): NavItem[] {
  const type = business.business_type;

  // Fall back to legacy per-type defaults if capability fields aren't present
  // yet (e.g. backend hasn't shipped the refactor for this account). This
  // keeps the dashboard usable mid-rollout instead of showing an empty nav.
  const supportsOrder   = business.has_order   ?? (type === "products_seller" || type === "fnb");
  const supportsBooking = business.has_booking ?? !["products_seller", "fnb", "custom"].includes(type);

  const items: NavItem[] = [
    { href: "/dashboard", label: "Beranda", icon: "🏠" },
  ];

  const catalogCfg = CATALOG_NAV[type] ?? CATALOG_NAV.products_seller;
  items.push({ href: "/dashboard/products", label: catalogCfg.label, icon: catalogCfg.icon });

  if (supportsOrder && ORDER_NAV[type]) {
    items.push({ href: "/dashboard/orders", ...ORDER_NAV[type] });
  }

  if (supportsBooking && BOOKING_NAV[type]) {
    items.push({ href: "/dashboard/appointments", ...BOOKING_NAV[type] });
  }

  // FnB gets table booking as its own page, separate from order-based /orders.
  // This is the one case where a type can have BOTH supportsOrder and a
  // booking-shaped page, since "table booking" isn't the generic
  // supports_booking capability (FnB has no consultations/appointments) —
  // it's a fixed FnB-only add-on per the capability matrix.
  if (type === "fnb") {
    items.push({ href: "/dashboard/table-bookings", label: "Reservasi Meja", icon: "🍽️" });
  }

  items.push(...SHARED_TAIL);
  return items;
}

const TYPE_LABELS: Record<BusinessType, string> = {
  products_seller:     "🛒 Penjualan",
  service_information: "💼 Layanan",
  fnb:                 "🍽️ Resto / Kafe",
  custom:              "🤖 Bot Info",
  transport:           "🚗 Transportasi",
  health:              "🏥 Kesehatan",
  education:           "📚 Pendidikan",
  real_estate:         "🏠 Properti",
  events:              "🎉 Event",
  travel_packages:     "🕌 Travel Haji & Umrah",
};

// ── Layout ─────────────────────────────────────────────────────────────────────
export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [business, setBusiness] = useState<Business | null>(null);
  const [loading, setLoading]   = useState(true);
  const router   = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const token = Cookies.get("access_token");
    if (!token) { router.push("/login"); return; }
    authApi.me()
      .then((res) => setBusiness(res.data))
      .catch((err) => {
  if (err.response?.status === 401 || !err.response) {
    Cookies.remove("access_token");
    router.push("/login");
  } else {
    setLoading(false);
  }
})
      .finally(() => setLoading(false));
  }, [router]);

  const logout = () => { Cookies.remove("access_token"); router.push("/login"); };

  if (loading) return (
  <div style={{ display:"flex", alignItems:"center", justifyContent:"center", minHeight:"100vh", fontFamily:"Nunito, sans-serif" }}>
    <p style={{ color:"#6B7280", fontSize:16 }}>Memuat dasbor…</p>
  </div>
);
if (!business) return null;

  const isConnected = business.whatsapp_connected === true;
  const navItems    = getNavItems(business);
  const pageLabel   = navItems.find((n) => n.href === pathname)?.label || "Dasbor";

  return (
    <div className="dash-container">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Nunito:wght@400;600;700;800&family=Baloo+2:wght@700;800&display=swap');
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        body { font-family: 'Nunito', sans-serif; background: #F3F4F6; }

        .dash-container {
          display: flex;
          min-height: 100vh;
          background-color: #F3F4F6;
        }

        .dash-sidebar {
          width: 280px;
          height: 100vh;
          background: #111C4E;
          color: white;
          position: fixed;
          top: 0; left: 0;
          display: flex;
          flex-direction: column;
          z-index: 100;
        }

        .sidebar-header { padding: 28px 20px 20px; }

        .sidebar-logo {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-bottom: 20px;
        }
        .sidebar-logo h2 {
          font-family: 'Baloo 2', sans-serif;
          font-size: 20px;
          font-weight: 800;
          margin: 0;
          color: white;
        }
        .sidebar-logo span { color: #2A9D8F; }

        .biz-badge {
          background: rgba(255,255,255,0.06);
          border: 1px solid rgba(255,255,255,0.12);
          padding: 14px 16px;
          border-radius: 14px;
        }
        .biz-badge-name {
          font-size: 15px;
          font-weight: 700;
          margin: 0 0 6px;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .biz-type-pill {
          display: inline-block;
          background: rgba(42,157,143,0.18);
          color: #2A9D8F;
          font-size: 11px;
          font-weight: 700;
          padding: 3px 10px;
          border-radius: 100px;
          margin-bottom: 8px;
        }
        .status-indicator {
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 11px;
          font-weight: 700;
          text-transform: uppercase;
        }
        .dot { width: 7px; height: 7px; border-radius: 50%; }

        .sidebar-nav {
          flex: 1;
          padding: 8px 14px;
          overflow-y: auto;
        }

        .nav-btn {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 13px 16px;
          border-radius: 12px;
          color: rgba(255,255,255,0.6);
          text-decoration: none;
          font-weight: 600;
          font-size: 15px;
          margin-bottom: 3px;
          transition: all 0.2s;
        }
        .nav-btn:hover { background: rgba(255,255,255,0.06); color: white; }
        .nav-btn.active { background: #2A9D8F; color: white; font-weight: 800; }
        .nav-icon { font-size: 20px; flex-shrink: 0; }

        .sidebar-footer {
          padding: 16px;
          border-top: 1px solid rgba(255,255,255,0.1);
        }
        .btn-logout {
          width: 100%;
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 12px 16px;
          background: none;
          border: none;
          color: #ff6b6b;
          font-weight: 700;
          font-size: 14px;
          cursor: pointer;
          border-radius: 12px;
          transition: background 0.2s;
        }
        .btn-logout:hover { background: rgba(255,107,107,0.1); }

        .dash-main {
          flex: 1;
          margin-left: 280px;
          width: calc(100% - 280px);
          min-height: 100vh;
          display: flex;
          flex-direction: column;
        }

        /* Sticky topbar holds both subscription banner and page header */
        .dash-topbar {
          position: sticky;
          top: 0;
          z-index: 90;
          display: flex;
          flex-direction: column;
        }

        .dash-header {
          height: 72px;
          background: white;
          border-bottom: 1px solid #E5E7EB;
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0 36px;
        }
        .header-title {
          font-family: 'Baloo 2', sans-serif;
          font-size: 20px;
          font-weight: 800;
          color: #1B2A6B;
        }
        .avatar {
          width: 40px; height: 40px;
          background: linear-gradient(135deg, #1B2A6B 0%, #2A9D8F 100%);
          color: white;
          border-radius: 12px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: 800;
          font-size: 16px;
        }

        .dash-content { padding: 36px; flex: 1; }

        @media (max-width: 1024px) {
          .dash-sidebar { width: 72px; }
          .dash-main { margin-left: 72px; width: calc(100% - 72px); }
          .sidebar-logo h2,
          .biz-badge,
          .nav-btn span:not(.nav-icon),
          .btn-logout span:not(.nav-icon) { display: none; }
          .nav-btn { justify-content: center; padding: 14px; }
          .btn-logout { justify-content: center; }
          .sidebar-header { padding: 20px 10px; }
        }

        @media (max-width: 768px) {
          .dash-sidebar { display: none; }
          .dash-main { margin-left: 0; width: 100%; }
          .dash-content { padding: 16px; }
        }
      `}</style>

      <aside className="dash-sidebar">
        <div className="sidebar-header">
          <div className="sidebar-logo">
            <h2>Intara Sales<span> AI</span></h2>
          </div>
          <div className="biz-badge">
            <p className="biz-badge-name">{business.name}</p>
            <div className="biz-type-pill">{TYPE_LABELS[business.business_type] ?? business.business_type}</div>
            <div className="status-indicator">
              <div className="dot" style={{ background: isConnected ? "#22C55E" : "#F59E0B" }} />
              <span style={{ color: isConnected ? "#22C55E" : "#F59E0B" }}>
                {isConnected ? "WhatsApp Aktif" : "Terputus"}
              </span>
            </div>
          </div>
        </div>

        <nav className="sidebar-nav">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`nav-btn ${pathname === item.href ? "active" : ""}`}
            >
              <span className="nav-icon">{item.icon}</span>
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>

        <div className="sidebar-footer">
          <button onClick={logout} className="btn-logout">
            <span className="nav-icon">🚪</span>
            <span>Keluar</span>
          </button>
        </div>
      </aside>

      <main className="dash-main">
        {/* Sticky area: subscription banner + page header stacked */}
        <div className="dash-topbar">
          <SubscriptionBanner />
          <header className="dash-header">
            <div className="header-title">{pageLabel}</div>
            <div className="avatar">{business.name.charAt(0).toUpperCase()}</div>
          </header>
        </div>

        <div className="dash-content">{children}</div>
      </main>
    </div>
  );
}