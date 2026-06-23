"use client";
import { useEffect, useState, useCallback, ReactNode } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import Cookies from "js-cookie";
import { authApi, subscriptionApi } from "@/lib/api";
import { Business, BusinessType, SubscriptionInfo } from "@/types";
import {
  Home,
  Settings,
  MessageSquare,
  Megaphone,
  Ticket,
  BarChart2,
  User,
  Package,
  CreditCard,
  Utensils,
  Calendar,
  Wrench,
  HeartPulse,
  GraduationCap,
  Building,
  PartyPopper,
  Car,
  MoonStar,
  LogOut,
  AlertTriangle,
  Gift,
  Bell,
  ShoppingCart,
  Briefcase,
  Bot,
  Loader2
} from "lucide-react";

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
        background: "linear-gradient(90deg, #FEF2F2, #FEE2E2)", color: "#991B1B",
        padding: "16px 32px", display: "flex", alignItems: "center",
        justifyContent: "space-between", flexWrap: "wrap", gap: 16,
        borderBottom: "1px solid #FCA5A5",
        boxShadow: "0 2px 10px rgba(220, 38, 38, 0.05)"
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div style={{ background: "#FEE2E2", padding: 8, borderRadius: "50%", color: "#DC2626" }}>
            <AlertTriangle size={24} strokeWidth={2.5} />
          </div>
          <div>
            <strong style={{ fontSize: 15, fontWeight: 800, color: "#7F1D1D" }}>Langganan Anda telah berakhir.</strong>
            <span style={{ marginLeft: 8, color: "#991B1B", fontSize: 14 }}>
              WhatsApp AI Anda tidak aktif. Bayar sekarang untuk mengaktifkan kembali.
            </span>
          </div>
        </div>
        <button onClick={handlePay} disabled={paying} style={{
          background: "#DC2626", color: "white", border: "none", borderRadius: 100,
          padding: "10px 24px", fontWeight: 700, fontSize: 14,
          cursor: paying ? "not-allowed" : "pointer", opacity: paying ? 0.7 : 1, whiteSpace: "nowrap",
          boxShadow: "0 4px 12px rgba(220, 38, 38, 0.2)",
          transition: "transform 0.2s, box-shadow 0.2s",
          display: "inline-flex", alignItems: "center", gap: 8
        }}>
          {paying ? <><Loader2 size={16} /> Memuat…</> : <><CreditCard size={16} /> Bayar Rp 350.000</>}
        </button>
      </div>
    );
  }

  // ── Trial countdown ────────────────────────────────────────────────────────
  if (info.subscription_status === "trial" && info.days_remaining !== null) {
    const daysLeft = info.days_remaining;
    const urgent   = daysLeft <= 2;
    const bg       = urgent ? "#FFFBEB" : "#F0FDFA";
    const border   = urgent ? "#FDE68A" : "#CCFBF1";
    const textCol  = urgent ? "#92400E" : "#0F766E";
    const iconCol  = urgent ? "#D97706" : "#0D9488";
    const btnBg    = urgent ? "#D97706" : "#0D9488";
    
    return (
      <div style={{
        background: bg, color: textCol, padding: "14px 32px",
        display: "flex", alignItems: "center", justifyContent: "space-between",
        flexWrap: "wrap", gap: 16, borderBottom: `1px solid ${border}`
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div style={{ color: iconCol }}>
            {urgent ? <AlertTriangle size={24} /> : <Gift size={24} />}
          </div>
          <div style={{ fontSize: 14 }}>
            <strong style={{ fontWeight: 800 }}>
              {daysLeft === 0 ? "Trial Anda berakhir hari ini!" : `Trial gratis: ${daysLeft} hari tersisa.`}
            </strong>
            <span style={{ marginLeft: 8, opacity: 0.9 }}>
              Langganan Rp 350.000/bulan untuk tetap aktif.
            </span>
          </div>
        </div>
        <button onClick={handlePay} disabled={paying} style={{
          background: btnBg, color: "white",
          border: "none", borderRadius: 100,
          padding: "8px 20px", fontWeight: 700, fontSize: 13,
          cursor: paying ? "not-allowed" : "pointer", opacity: paying ? 0.7 : 1,
          whiteSpace: "nowrap", boxShadow: `0 4px 12px ${btnBg}40`,
          display: "inline-flex", alignItems: "center", gap: 8
        }}>
          {paying ? <><Loader2 size={16} /> Memuat…</> : "Berlangganan Sekarang"}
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
        background: "#F8FAFC", color: "#334155",
        padding: "12px 32px", display: "flex", alignItems: "center",
        justifyContent: "space-between", flexWrap: "wrap", gap: 12,
        borderBottom: "1px solid #E2E8F0"
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <Bell size={20} color="#64748B" />
          <span style={{ fontSize: 14 }}>
            <strong style={{ fontWeight: 700, color: "#1E293B" }}>Langganan Anda berakhir dalam {info.days_remaining} hari.</strong>
            <span style={{ marginLeft: 6, opacity: 0.8 }}>Perpanjang sekarang agar tidak terputus.</span>
          </span>
        </div>
        <button onClick={handlePay} disabled={paying} style={{
          background: "#FFF", color: "#0F172A",
          border: "1px solid #CBD5E1", borderRadius: 100,
          padding: "7px 18px", fontWeight: 700, fontSize: 13,
          cursor: paying ? "not-allowed" : "pointer", opacity: paying ? 0.7 : 1, whiteSpace: "nowrap",
          boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
          display: "inline-flex", alignItems: "center", gap: 6
        }}>
          {paying ? <Loader2 size={16} /> : "Perpanjang"}
        </button>
      </div>
    );
  }

  return null;
}

// ── Nav items (per business type) ─────────────────────────────────────────────
interface NavItem {
  href: string;
  label: string;
  icon: ReactNode;
}

function getNavItems(type: BusinessType): NavItem[] {
  const shared: NavItem[] = [
    { href: "/dashboard",               label: "Beranda",    icon: <Home size={20} /> },
    { href: "/dashboard/settings",      label: "Pengaturan", icon: <Settings size={20} /> },
    { href: "/dashboard/conversations", label: "Pesan",      icon: <MessageSquare size={20} /> },
    { href: "/dashboard/promotions",    label: "Promosi",    icon: <Megaphone size={20} /> },
    { href: "/dashboard/coupons",       label: "Kupon",      icon: <Ticket size={20} /> },
    { href: "/dashboard/analytics",     label: "Analitik",   icon: <BarChart2 size={20} /> },
    { href: "/dashboard/account",       label: "Akun Saya",  icon: <User size={20} /> },
  ];

  if (type === "products_seller") {
    return [
      { href: "/dashboard",          label: "Beranda",  icon: <Home size={20} /> },
      { href: "/dashboard/products", label: "Produk",   icon: <Package size={20} /> },
      { href: "/dashboard/orders",   label: "Pesanan",  icon: <CreditCard size={20} /> },
      ...shared.slice(1),
    ];
  }
  if (type === "fnb") {
    return [
      { href: "/dashboard",          label: "Beranda",  icon: <Home size={20} /> },
      { href: "/dashboard/products", label: "Menu",     icon: <Utensils size={20} /> },
      { href: "/dashboard/orders",   label: "Pesanan",  icon: <CreditCard size={20} /> },
      ...shared.slice(1),
    ];
  }
  if (type === "service_information") {
    return [
      { href: "/dashboard",              label: "Beranda",      icon: <Home size={20} /> },
      { href: "/dashboard/appointments", label: "Janji Temu",   icon: <Calendar size={20} /> },
      { href: "/dashboard/products",     label: "Layanan Saya", icon: <Wrench size={20} /> },
      ...shared.slice(1),
    ];
  }
  if (type === "health") {
    return [
      { href: "/dashboard",              label: "Beranda",      icon: <Home size={20} /> },
      { href: "/dashboard/appointments", label: "Janji Temu",   icon: <Calendar size={20} /> },
      { href: "/dashboard/products",     label: "Layanan Saya", icon: <HeartPulse size={20} /> },
      ...shared.slice(1),
    ];
  }
  if (type === "education") {
    return [
      { href: "/dashboard",              label: "Beranda",      icon: <Home size={20} /> },
      { href: "/dashboard/appointments", label: "Janji Temu",   icon: <Calendar size={20} /> },
      { href: "/dashboard/products",     label: "Layanan Saya", icon: <GraduationCap size={20} /> },
      ...shared.slice(1),
    ];
  }
  if (type === "real_estate") {
    return [
      { href: "/dashboard",              label: "Beranda",       icon: <Home size={20} /> },
      { href: "/dashboard/appointments", label: "Janji Temu",    icon: <Calendar size={20} /> },
      { href: "/dashboard/products",     label: "Properti Saya", icon: <Building size={20} /> },
      ...shared.slice(1),
    ];
  }
  if (type === "events") {
    return [
      { href: "/dashboard",              label: "Beranda",    icon: <Home size={20} /> },
      { href: "/dashboard/appointments", label: "Reservasi",  icon: <Ticket size={20} /> },
      { href: "/dashboard/products",     label: "Acara Saya", icon: <PartyPopper size={20} /> },
      ...shared.slice(1),
    ];
  }
  if (type === "transport") {
    return [
      { href: "/dashboard",              label: "Beranda",      icon: <Home size={20} /> },
      { href: "/dashboard/appointments", label: "Reservasi",    icon: <Calendar size={20} /> },
      { href: "/dashboard/products",     label: "Layanan Saya", icon: <Car size={20} /> },
      ...shared.slice(1),
    ];
  }
  if (type === "travel_packages") {
    return [
      { href: "/dashboard",               label: "Beranda",    icon: <Home size={20} /> },
      { href: "/dashboard/products",      label: "Paket",      icon: <MoonStar size={20} /> },
      { href: "/dashboard/appointments",  label: "Pendaftar",  icon: <Calendar size={20} /> },
      { href: "/dashboard/conversations", label: "Pesan",      icon: <MessageSquare size={20} /> },
      { href: "/dashboard/promotions",    label: "Promosi",    icon: <Megaphone size={20} /> },
      { href: "/dashboard/coupons",       label: "Kupon",      icon: <Ticket size={20} /> },
      { href: "/dashboard/analytics",     label: "Analitik",   icon: <BarChart2 size={20} /> },
      { href: "/dashboard/settings",      label: "Pengaturan", icon: <Settings size={20} /> },
      { href: "/dashboard/account",       label: "Akun Saya",  icon: <User size={20} /> },
    ];
  }
  return shared;
}

const TYPE_ICONS: Record<BusinessType, ReactNode> = {
  products_seller:     <ShoppingCart size={14} />,
  service_information: <Briefcase size={14} />,
  fnb:                 <Utensils size={14} />,
  custom:              <Bot size={14} />,
  transport:           <Car size={14} />,
  health:              <HeartPulse size={14} />,
  education:           <GraduationCap size={14} />,
  real_estate:         <Building size={14} />,
  events:              <PartyPopper size={14} />,
  travel_packages:     <MoonStar size={14} />,
};

const TYPE_LABELS: Record<BusinessType, string> = {
  products_seller:     "Penjualan",
  service_information: "Layanan",
  fnb:                 "Resto / Kafe",
  custom:              "Bot Info",
  transport:           "Transportasi",
  health:              "Kesehatan",
  education:           "Pendidikan",
  real_estate:         "Properti",
  events:              "Event",
  travel_packages:     "Travel Haji & Umrah",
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
      .catch(() => { Cookies.remove("access_token"); router.push("/login"); })
      .finally(() => setLoading(false));
  }, [router]);

  const logout = () => { Cookies.remove("access_token"); router.push("/login"); };

  if (loading || !business) return null;

  const isConnected = business.whatsapp_connected === true;
  const navItems    = getNavItems(business.business_type);
  const pageLabel   = navItems.find((n) => n.href === pathname)?.label || "Dasbor";

  return (
    <div className="dash-container">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap');
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        body { font-family: 'Outfit', sans-serif; background: #FAFAFA; color: #111827; }

        .dash-container {
          display: flex;
          min-height: 100vh;
          background-color: #FAFAFA;
        }

        .dash-sidebar {
          width: 280px;
          height: 100vh;
          background: #FFFFFF;
          color: #111827;
          border-right: 1px solid #F3F4F6;
          position: fixed;
          top: 0; left: 0;
          display: flex;
          flex-direction: column;
          z-index: 100;
        }

        .sidebar-header { padding: 32px 24px 24px; }

        .sidebar-logo {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-bottom: 32px;
        }
        .sidebar-logo h2 {
          font-family: 'Plus Jakarta Sans', sans-serif;
          font-size: 22px;
          font-weight: 800;
          margin: 0;
          color: #0F172A;
          letter-spacing: -0.03em;
        }
        .sidebar-logo span { color: #0D9488; }

        .biz-badge {
          background: #F8FAFC;
          border: 1px solid #E2E8F0;
          padding: 16px;
          border-radius: 16px;
        }
        .biz-badge-name {
          font-family: 'Plus Jakarta Sans', sans-serif;
          font-size: 15px;
          font-weight: 700;
          margin: 0 0 8px;
          color: #0F172A;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .biz-type-pill {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          background: #CCFBF1;
          color: #0F766E;
          font-size: 11px;
          font-weight: 700;
          padding: 4px 10px;
          border-radius: 100px;
          margin-bottom: 12px;
          text-transform: uppercase;
          letter-spacing: 0.05em;
        }
        .status-indicator {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 12px;
          font-weight: 600;
        }
        .dot { width: 8px; height: 8px; border-radius: 50%; }

        .sidebar-nav {
          flex: 1;
          padding: 8px 16px;
          overflow-y: auto;
        }

        .nav-btn {
          display: flex;
          align-items: center;
          gap: 14px;
          padding: 12px 16px;
          border-radius: 12px;
          color: #64748B;
          text-decoration: none;
          font-weight: 500;
          font-size: 15px;
          margin-bottom: 4px;
          transition: all 0.2s ease;
        }
        .nav-btn:hover { background: #F1F5F9; color: #0F172A; }
        .nav-btn.active { background: #F0FDFA; color: #0D9488; font-weight: 600; }
        
        .sidebar-footer {
          padding: 24px;
          border-top: 1px solid #F1F5F9;
        }
        .btn-logout {
          width: 100%;
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 12px 16px;
          background: none;
          border: none;
          color: #EF4444;
          font-weight: 600;
          font-size: 15px;
          cursor: pointer;
          border-radius: 12px;
          transition: background 0.2s;
        }
        .btn-logout:hover { background: #FEF2F2; }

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
          background: rgba(255, 255, 255, 0.8);
          backdrop-filter: blur(12px);
          border-bottom: 1px solid #F1F5F9;
        }

        .dash-header {
          height: 80px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0 40px;
        }
        .header-title {
          font-family: 'Plus Jakarta Sans', sans-serif;
          font-size: 22px;
          font-weight: 800;
          color: #0F172A;
          letter-spacing: -0.02em;
        }
        .avatar {
          width: 44px; height: 44px;
          background: #F0FDFA;
          color: #0D9488;
          border: 1px solid #CCFBF1;
          border-radius: 14px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: 700;
          font-size: 18px;
          font-family: 'Plus Jakarta Sans', sans-serif;
        }

        .dash-content { padding: 40px; flex: 1; }

        @media (max-width: 1024px) {
          .dash-sidebar { width: 80px; }
          .dash-main { margin-left: 80px; width: calc(100% - 80px); }
          .sidebar-logo h2,
          .biz-badge,
          .nav-btn span:not(:first-child),
          .btn-logout span:not(:first-child) { display: none; }
          .nav-btn { justify-content: center; padding: 14px; }
          .btn-logout { justify-content: center; }
          .sidebar-header { padding: 24px 10px; }
        }

        @media (max-width: 768px) {
          .dash-sidebar { display: none; }
          .dash-main { margin-left: 0; width: 100%; }
          .dash-content { padding: 20px; }
          .dash-header { padding: 0 20px; }
        }
      `}</style>

      <aside className="dash-sidebar">
        <div className="sidebar-header">
          <div className="sidebar-logo">
            <h2>Intara Sales<span> AI</span></h2>
          </div>
          <div className="biz-badge">
            <p className="biz-badge-name">{business.name}</p>
            <div className="biz-type-pill">
              {TYPE_ICONS[business.business_type]}
              <span>{TYPE_LABELS[business.business_type] ?? business.business_type}</span>
            </div>
            <div className="status-indicator">
              <div className="dot" style={{ background: isConnected ? "#10B981" : "#F59E0B" }} />
              <span style={{ color: isConnected ? "#10B981" : "#F59E0B" }}>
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
              {item.icon}
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>

        <div className="sidebar-footer">
          <button onClick={logout} className="btn-logout">
            <LogOut size={20} />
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