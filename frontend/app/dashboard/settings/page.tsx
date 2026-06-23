"use client";
import { useEffect, useState, useRef, useCallback, ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { authApi, subscriptionApi } from "@/lib/api";
import { Business, BusinessType, SubscriptionInfo } from "@/types";
import toast from "react-hot-toast";
import {
  Briefcase, Smile, TrendingUp, MessageCircle, CreditCard, Smartphone, Clock, Bot,
  Gift, CheckCircle, XCircle, AlertTriangle, Loader2, RefreshCw, MapPin, Phone,
  ShoppingBag, Shirt, Monitor, Utensils, Sofa, Car, Wrench, Banknote, Truck,
  Handshake, Coffee, Package, Bus, Plane, Building2, Pill as PillIcon,
  Stethoscope, GraduationCap, BookOpen, Globe, Calendar, FileText, Home, Trees,
  Music, Camera, PartyPopper, Ticket, Scissors, Info, Megaphone, Shield,
  QrCode, Unplug, Check, X, Save,
  Search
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

// ── Shared UI helpers ─────────────────────────────────────────────────────────
const TONE_OPTIONS = [
  { id: "professional",  icon: <Briefcase size={28} color={C.navy} />, title: "Formal",       desc: "Sopan dan profesional" },
  { id: "friendly",      icon: <Smile size={28} color={C.teal} />,     title: "Ramah",        desc: "Seperti teman" },
  { id: "persuasive",    icon: <TrendingUp size={28} color={C.orange} />, title: "Penjual",   desc: "Mendorong pembelian" },
  { id: "bambara_mixed", icon: <MessageCircle size={28} color={C.blue} />,title: "Gaya Indo", desc: "Bahasa santai campur" },
];

const appendText = (current: string, addition: string) => {
  if (!current) return addition;
  if (current.includes(addition)) return current;
  return `${current}\n${addition}`;
};

function Card({ children }: { children: React.ReactNode }) {
  return (
    <div style={{
      background: C.white, borderRadius: 24, border: `1px solid ${C.border}`,
      padding: 32, marginBottom: 24, boxShadow: "0 4px 24px rgba(0,0,0,0.02)",
    }}>
      {children}
    </div>
  );
}

function SectionTitle({ icon, title }: { icon: ReactNode; title: string }) {
  return (
    <h2 style={{
      fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 22, color: C.text,
      marginBottom: 24, display: "flex", alignItems: "center", gap: 12, fontWeight: 800
    }}>
      {icon} {title}
    </h2>
  );
}

function Pill({ label, onClick }: { label: ReactNode; onClick: () => void }) {
  return (
    <div
      onClick={onClick}
      style={{
        background: C.bg, border: `1px solid ${C.border}`, padding: "10px 16px",
        borderRadius: 100, fontSize: 13, fontWeight: 700, color: C.text,
        cursor: "pointer", transition: "all 0.2s", display: "inline-flex", alignItems: "center", gap: 6
      }}
      onMouseEnter={e => { const el = e.currentTarget as HTMLDivElement; el.style.background = C.tealLight; el.style.borderColor = C.tealBorder; el.style.color = C.teal; }}
      onMouseLeave={e => { const el = e.currentTarget as HTMLDivElement; el.style.background = C.bg; el.style.borderColor = C.border; el.style.color = C.text; }}
    >
      {label}
    </div>
  );
}

function Toggle({ checked, onChange, label, desc }: {
  checked: boolean; onChange: (v: boolean) => void; label: string; desc?: string;
}) {
  return (
    <div
      onClick={() => onChange(!checked)}
      style={{
        display: "flex", alignItems: "center", justifyContent: "space-between",
        padding: "16px 20px", borderRadius: 16,
        background: checked ? C.tealLight : C.white,
        border: `1px solid ${checked ? C.tealBorder : C.border}`,
        cursor: "pointer", transition: "all 0.2s",
      }}
    >
      <div>
        <p style={{ fontWeight: 800, color: C.text, fontSize: 14, margin: 0 }}>{label}</p>
        {desc && <p style={{ fontSize: 13, color: checked ? C.teal : C.muted, margin: "4px 0 0", fontWeight: 500 }}>{desc}</p>}
      </div>
      <div style={{
        width: 48, height: 26, borderRadius: 100,
        background: checked ? C.teal : C.border,
        position: "relative", transition: "background 0.3s ease", flexShrink: 0,
      }}>
        <div style={{
          position: "absolute", top: 3,
          left: checked ? 25 : 3,
          width: 20, height: 20, borderRadius: "50%",
          background: C.white, transition: "left 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
          boxShadow: "0 2px 4px rgba(0,0,0,0.1)",
        }} />
      </div>
    </div>
  );
}

// ── Subscription Card ─────────────────────────────────────────────────────────
function SubscriptionCard() {
  const searchParams          = useSearchParams();
  const [info, setInfo]       = useState<SubscriptionInfo | null>(null);
  const [paying, setPaying]   = useState(false);

  const load = useCallback(async () => {
    try {
      const r = await subscriptionApi.status();
      setInfo(r.data);
    } catch { /* silent */ }
  }, []);

  useEffect(() => {
    load();
    if (searchParams.get("payment") === "done") {
      toast.success("Pembayaran berhasil! Langganan Anda aktif.");
      load();
    }
  }, [load, searchParams]);

  const handlePay = async () => {
    setPaying(true);
    try {
      const r = await subscriptionApi.createTransaction();
      const { payment_url } = r.data;
      if (!payment_url) {
        toast.error("Tidak mendapat URL pembayaran. Coba lagi.");
        return;
      }
      window.location.href = payment_url;
    } catch (e: any) {
      toast.error(e?.response?.data?.detail || "Gagal membuat transaksi.");
    } finally {
      setPaying(false);
    }
  };

  if (!info) return null;

  const statusColor: Record<string, { bg: string; border: string; text: string; icon: ReactNode; label: string }> = {
    trial:    { bg: C.blueLight, border: C.blueBorder, text: C.blue, icon: <Gift size={14} />, label: "TRIAL GRATIS" },
    active:   { bg: C.emeraldLight, border: C.emeraldBorder, text: C.emerald, icon: <CheckCircle size={14} />, label: "AKTIF" },
    expired:  { bg: C.redLight, border: C.redBorder, text: C.red, icon: <XCircle size={14} />, label: "BERAKHIR" },
    suspended:{ bg: C.orangeLight, border: C.orangeBorder, text: C.orange, icon: <AlertTriangle size={14} />, label: "DITANGGUHKAN" },
  };
  const badge = statusColor[info.subscription_status] || statusColor.expired;

  const expiryDate = info.subscription_status === "trial" ? info.trial_ends_at : info.subscription_expires_at;
  const formattedDate = expiryDate ? new Date(expiryDate).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" }) : null;

  return (
    <Card>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
        <SectionTitle icon={<CreditCard size={24} color={C.teal} />} title="Langganan" />
        <div style={{
          background: badge.bg, border: `1px solid ${badge.border}`, color: badge.text,
          padding: "6px 14px", borderRadius: 100, fontWeight: 800, fontSize: 12,
          display: "flex", alignItems: "center", gap: 6
        }}>
          {badge.icon} {badge.label}
        </div>
      </div>

      <div style={{
        display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
        gap: 16, marginBottom: 24,
      }}>
        {/* Plan */}
        <div style={{ background: C.bg, borderRadius: 16, padding: "20px", border: `1px solid ${C.border}` }}>
          <p style={{ fontSize: 12, color: C.muted, fontWeight: 800, marginBottom: 4, letterSpacing: 0.5 }}>PAKET</p>
          <p style={{ fontSize: 18, fontWeight: 800, color: C.text }}>Bulanan</p>
          <p style={{ fontSize: 13, color: C.muted, marginTop: 4, fontWeight: 500 }}>Rp 350.000 / bulan</p>
        </div>

        {/* Status */}
        <div style={{ background: C.bg, borderRadius: 16, padding: "20px", border: `1px solid ${C.border}` }}>
          <p style={{ fontSize: 12, color: C.muted, fontWeight: 800, marginBottom: 4, letterSpacing: 0.5 }}>STATUS</p>
          <p style={{ fontSize: 18, fontWeight: 800, color: badge.text }}>
            {info.subscription_status === "trial" ? "Trial Gratis" : info.subscription_status === "active" ? "Aktif" : info.subscription_status === "expired" ? "Berakhir" : "Ditangguhkan"}
          </p>
          {info.days_remaining !== null && !info.is_expired && (
            <p style={{ fontSize: 13, color: C.muted, marginTop: 4, fontWeight: 500 }}>{info.days_remaining} hari tersisa</p>
          )}
        </div>

        {/* Expiry */}
        <div style={{ background: C.bg, borderRadius: 16, padding: "20px", border: `1px solid ${C.border}` }}>
          <p style={{ fontSize: 12, color: C.muted, fontWeight: 800, marginBottom: 4, letterSpacing: 0.5 }}>
            {info.subscription_status === "trial" ? "TRIAL BERAKHIR" : "LANGGANAN BERAKHIR"}
          </p>
          <p style={{ fontSize: 16, fontWeight: 800, color: C.text }}>{formattedDate || "—"}</p>
        </div>

        {/* WhatsApp status */}
        <div style={{ background: C.bg, borderRadius: 16, padding: "20px", border: `1px solid ${C.border}` }}>
          <p style={{ fontSize: 12, color: C.muted, fontWeight: 800, marginBottom: 4, letterSpacing: 0.5 }}>WHATSAPP AI</p>
          <div style={{ display: "flex", alignItems: "center", gap: 6, color: info.whatsapp_connected ? C.emerald : C.red }}>
            {info.whatsapp_connected ? <CheckCircle size={18} /> : <XCircle size={18} />}
            <p style={{ fontSize: 16, fontWeight: 800, margin: 0 }}>{info.whatsapp_connected ? "Aktif" : "Tidak Aktif"}</p>
          </div>
          {info.is_expired && <p style={{ fontSize: 12, color: C.red, marginTop: 4, fontWeight: 500 }}>Diputus karena berakhir</p>}
        </div>
      </div>

      {/* What's included */}
      <div style={{
        background: C.tealLight, borderRadius: 16, padding: "20px",
        marginBottom: 24, border: `1px solid ${C.tealBorder}`,
      }}>
        <p style={{ fontWeight: 800, color: C.teal, marginBottom: 16, fontSize: 14, display: "flex", alignItems: "center", gap: 8 }}><Info size={16} /> Yang Anda dapatkan:</p>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px 16px" }}>
          {[
            { icon: <Bot size={16} />, text: "AI membalas WhatsApp 24/7" },
            { icon: <ShoppingBag size={16} />, text: "Manajemen pesanan otomatis" },
            { icon: <MessageCircle size={16} />, text: "Percakapan tak terbatas" },
            { icon: <TrendingUp size={16} />, text: "Laporan & analitik" },
            { icon: <Package size={16} />, text: "Katalog produk tak terbatas" },
            { icon: <Megaphone size={16} />, text: "Kirim promosi massal" },
          ].map((f, i) => (
            <p key={i} style={{ fontSize: 13, color: C.teal, fontWeight: 700, margin: 0, display: "flex", alignItems: "center", gap: 8 }}>{f.icon} {f.text}</p>
          ))}
        </div>
      </div>

      {/* CTA */}
      {info.is_expired ? (
        <button onClick={handlePay} disabled={paying} style={{
          width: "100%", background: C.red, color: C.white, border: "none", borderRadius: 100,
          padding: "16px 0", fontWeight: 800, fontSize: 16, cursor: paying ? "not-allowed" : "pointer",
          boxShadow: "0 4px 14px rgba(220,38,38,0.3)", opacity: paying ? 0.7 : 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 8
        }}>
          {paying ? <><Loader2 size={18} className="animate-spin" /> Memuat Pembayaran…</> : <><CreditCard size={18} /> Aktifkan Kembali — Rp 350.000</>}
        </button>
      ) : (
        <button onClick={handlePay} disabled={paying} style={{
          width: "100%", background: C.navy, color: C.white, border: "none", borderRadius: 100,
          padding: "16px 0", fontWeight: 800, fontSize: 16, cursor: paying ? "not-allowed" : "pointer",
          boxShadow: "0 4px 14px rgba(30,41,59,0.3)", opacity: paying ? 0.7 : 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 8
        }}>
          {paying ? <><Loader2 size={18} className="animate-spin" /> Memuat Pembayaran…</> : info.subscription_status === "active" ? <><RefreshCw size={18} /> Perpanjang Sekarang — Rp 350.000</> : <><CreditCard size={18} /> Berlangganan Sekarang — Rp 350.000</>}
        </button>
      )}

      <p style={{ fontSize: 12, color: C.muted, textAlign: "center", marginTop: 16, display: "flex", alignItems: "center", justifyContent: "center", gap: 6, fontWeight: 500 }}>
        <Shield size={14} /> Pembayaran aman via Payment Bridge • Transfer Bank, e-Wallet, Kartu Kredit
      </p>
    </Card>
  );
}

// ── WhatsApp section ──────────────────────────────────────────────────────────
type QrPhase = "idle" | "loading" | "qr" | "connecting" | "connected" | "error";

function WhatsAppSection({ business, onReload }: { business: Business; onReload: () => void }) {
  const [phase, setPhase]       = useState<QrPhase>(business.whatsapp_connected ? "connected" : "idle");
  const [qrCode, setQrCode]     = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string>("");
  const [disconnecting, setDisconnecting] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    if (business.whatsapp_connected) setPhase("connected");
    else if (phase === "connected") setPhase("idle");
  }, [business.whatsapp_connected]);

  const closeWs = () => { if (wsRef.current) { wsRef.current.close(); wsRef.current = null; } };

  const handleConnect = async () => {
    setPhase("loading"); setQrCode(null); setErrorMsg(""); closeWs();
    try {
      const res = await authApi.connectWhatsAppQr();
      if (!res.data.ready) { setPhase("error"); setErrorMsg("Tidak dapat menyiapkan instansi WhatsApp."); return; }
      await new Promise(r => setTimeout(r, 1200));
      const token = document.cookie.split("; ").find(r => r.startsWith("access_token="))?.split("=")[1];
      if (!token) { setPhase("error"); setErrorMsg("Sesi habis — silakan masuk kembali."); return; }
      const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8000";
      const wsUrl = backendUrl.replace("https://", "wss://").replace("http://", "ws://");
      const ws = new WebSocket(`${wsUrl}/auth/whatsapp/qr-stream?token=${token}`);
      wsRef.current = ws;
      ws.onopen = () => setPhase("qr");
      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data.qrcode?.base64 || data.base64) { setQrCode(data.qrcode?.base64 || data.base64); setPhase("qr"); return; }
          if (data.state === "connecting") { setPhase("connecting"); return; }
          if (data.state === "open") { setPhase("connected"); setQrCode(null); toast.success("WhatsApp berhasil terhubung!"); onReload(); closeWs(); return; }
          if (data.error) { closeWs(); setPhase("error"); setErrorMsg(data.error); }
        } catch {}
      };
      ws.onerror = () => { closeWs(); setPhase("error"); setErrorMsg("Koneksi WebSocket terputus — coba lagi."); };
      ws.onclose = (e) => { if (e.code !== 1000 && e.code !== 1001) { setPhase(p => p === "connected" ? p : "error"); } };
    } catch (err: any) {
      setPhase("error"); setErrorMsg(err?.response?.data?.detail || "Kesalahan jaringan — coba lagi.");
      toast.error("Tidak dapat memulai koneksi WhatsApp");
    }
  };

  const handleDisconnect = async () => {
    if (!confirm("Putuskan WhatsApp Anda? Asisten tidak akan lagi membalas pelanggan Anda.")) return;
    setDisconnecting(true);
    try { await authApi.disconnectWhatsApp(); setPhase("idle"); setQrCode(null); toast.success("WhatsApp terputus."); onReload(); }
    catch { toast.error("Gagal memutuskan koneksi."); }
    finally { setDisconnecting(false); }
  };

  const handleCancel = () => { closeWs(); setPhase("idle"); setQrCode(null); };

  const statusBadge = phase === "connected"
    ? { bg: C.emeraldLight, color: C.emerald, border: C.emeraldBorder, icon: <CheckCircle size={14} />, label: "AKTIF" }
    : { bg: C.redLight, color: C.red, border: C.redBorder, icon: <Unplug size={14} />, label: "BERHENTI" };

  return (
    <Card>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
        <SectionTitle icon={<Smartphone size={24} color={C.teal} />} title="Koneksi WhatsApp" />
        <div style={{ background: statusBadge.bg, color: statusBadge.color, border: `1px solid ${statusBadge.border}`, padding: "6px 14px", borderRadius: 100, fontWeight: 800, fontSize: 12, display: "flex", alignItems: "center", gap: 6 }}>
          {statusBadge.icon} {statusBadge.label}
        </div>
      </div>

      {phase === "idle" && (
        <div style={{ background: C.bg, padding: 32, borderRadius: 20, textAlign: "center", border: `1px solid ${C.border}` }}>
          <Smartphone size={48} color={C.muted} style={{ margin: "0 auto 16px", display: "block" }} />
          <p style={{ fontWeight: 800, color: C.text, marginBottom: 8, fontSize: 16 }}>Hubungkan WhatsApp Anda untuk menerima pesan</p>
          <p style={{ fontSize: 14, color: C.muted, marginBottom: 24, fontWeight: 500 }}>Setelah terhubung, asisten akan otomatis membalas pelanggan Anda.</p>
          <button onClick={handleConnect} style={{ background: C.teal, color: C.white, padding: "14px 32px", borderRadius: 100, border: "none", fontWeight: 800, cursor: "pointer", fontSize: 15, display: "inline-flex", alignItems: "center", gap: 8, boxShadow: "0 4px 14px rgba(13,148,136,0.3)" }}>
            <QrCode size={18} /> Hubungkan WhatsApp Saya
          </button>
        </div>
      )}
      {phase === "loading" && (
        <div style={{ background: C.bg, padding: 32, borderRadius: 20, textAlign: "center", border: `1px solid ${C.border}` }}>
          <Loader2 size={40} className="animate-spin" color={C.teal} style={{ marginBottom: 16 }} />
          <p style={{ fontWeight: 800, color: C.text }}>Menyiapkan instansi Anda…</p>
        </div>
      )}
      {phase === "qr" && (
        <div style={{ background: C.bg, padding: 32, borderRadius: 20, textAlign: "center", border: `1px solid ${C.border}` }}>
          {qrCode ? (
            <>
              <div style={{ display: "inline-block", background: C.white, padding: 12, borderRadius: 16, boxShadow: "0 4px 24px rgba(0,0,0,0.06)", border: `1px solid ${C.border}` }}>
                <img src={qrCode} alt="QR WhatsApp" style={{ width: 220, borderRadius: 8, display: "block" }} />
              </div>
              <p style={{ marginTop: 20, fontWeight: 800, color: C.text, fontSize: 16 }}>Scan dengan WhatsApp Anda</p>
              <p style={{ fontSize: 14, color: C.muted, marginTop: 8, maxWidth: 360, margin: "8px auto 0", fontWeight: 500 }}>
                Buka WhatsApp → 3 titik → "Perangkat Tertaut" → "Tautkan Perangkat"
              </p>
              <button onClick={handleCancel} style={{ color: C.muted, background: C.white, border: `1px solid ${C.border}`, borderRadius: 100, padding: "8px 24px", marginTop: 20, cursor: "pointer", fontSize: 13, fontWeight: 700 }}>Batal</button>
            </>
          ) : (
            <>
              <Loader2 size={40} className="animate-spin" color={C.teal} style={{ marginBottom: 16 }} />
              <p style={{ fontWeight: 800, color: C.text }}>Menunggu kode QR…</p>
              <button onClick={handleCancel} style={{ color: C.muted, background: C.white, border: `1px solid ${C.border}`, borderRadius: 100, padding: "8px 24px", marginTop: 20, cursor: "pointer", fontSize: 13, fontWeight: 700 }}>Batal</button>
            </>
          )}
        </div>
      )}
      {phase === "connecting" && (
        <div style={{ background: C.orangeLight, padding: 32, borderRadius: 20, textAlign: "center", border: `1px solid ${C.orangeBorder}` }}>
          <RefreshCw size={40} className="animate-spin" color={C.orange} style={{ marginBottom: 16 }} />
          <p style={{ fontWeight: 800, color: C.orange }}>Sedang menghubungkan…</p>
          <p style={{ fontSize: 14, color: C.orange, marginTop: 8, opacity: 0.8, fontWeight: 500 }}>Jangan tutup halaman ini.</p>
        </div>
      )}
      {phase === "connected" && (
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: 24, background: C.emeraldLight, borderRadius: 20, border: `1px solid ${C.emeraldBorder}`, flexWrap: "wrap", gap: 16 }}>
          <div>
            <p style={{ fontWeight: 800, color: C.emerald, marginBottom: 8, fontSize: 15, display: "flex", alignItems: "center", gap: 8 }}><CheckCircle size={18} /> Asisten membalas di WhatsApp Anda</p>
            {business.whatsapp_business_phone && <p style={{ fontSize: 14, color: C.emerald, fontWeight: 600, display: "flex", alignItems: "center", gap: 8 }}><Phone size={14} /> {business.whatsapp_business_phone}</p>}
          </div>
          <button onClick={handleDisconnect} disabled={disconnecting}
            style={{ background: C.white, color: C.red, border: `1px solid ${C.redBorder}`, padding: "12px 24px", borderRadius: 100, fontWeight: 800, cursor: disconnecting ? "not-allowed" : "pointer", fontSize: 14, opacity: disconnecting ? 0.6 : 1, display: "flex", alignItems: "center", gap: 8 }}>
            {disconnecting ? <><Loader2 size={16} className="animate-spin" /> Memutuskan…</> : <><Unplug size={16} /> Putuskan Koneksi</>}
          </button>
        </div>
      )}
      {phase === "error" && (
        <div style={{ background: C.redLight, padding: 32, borderRadius: 20, textAlign: "center", border: `1px solid ${C.redBorder}` }}>
          <AlertTriangle size={40} color={C.red} style={{ marginBottom: 16 }} />
          <p style={{ fontWeight: 800, color: C.red, marginBottom: 8, fontSize: 16 }}>Koneksi gagal</p>
          <p style={{ fontSize: 14, color: C.red, marginBottom: 24, fontWeight: 500 }}>{errorMsg}</p>
          <button onClick={handleConnect} style={{ background: C.white, color: C.red, border: `1px solid ${C.redBorder}`, padding: "12px 32px", borderRadius: 100, fontWeight: 800, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 8 }}>
            <RefreshCw size={16} /> Coba Lagi
          </button>
        </div>
      )}
    </Card>
  );
}

const APPOINTMENT_BUSINESS_TYPES = new Set([
  "service_information", "education", "health", "transport",
  "real_estate", "events", "travel_packages",
]);

function RemindersCard({ business, onSaved }: { business: Business; onSaved: () => void }) {
  const [enabled, setEnabled] = useState(business.reminders_enabled ?? true);
  const [r24, setR24] = useState(business.reminder_24h_enabled ?? true);
  const [r1, setR1]   = useState(business.reminder_1h_enabled ?? true);

  const save = async (updates: Record<string, boolean>) => {
    try {
      await authApi.updateSettings(updates);
      toast.success("Pengaturan pengingat disimpan");
      onSaved();
    } catch {
      toast.error("Gagal menyimpan pengaturan pengingat");
    }
  };

  return (
    <Card>
      <SectionTitle icon={<Clock size={24} color={C.teal} />} title="Pengingat Janji Temu" />
      <p style={{ fontSize: 14, color: C.muted, marginBottom: 20, fontWeight: 500 }}>
        Kirim pengingat WhatsApp otomatis ke pelanggan sebelum janji temu mereka.
      </p>
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <Toggle
          checked={enabled}
          onChange={(v) => { setEnabled(v); save({ reminders_enabled: v }); }}
          label="Aktifkan Pengingat Otomatis"
          desc={enabled ? "Sistem akan mengirim pengingat." : "Pengingat dimatikan."}
        />
        {enabled && (
          <div style={{ paddingLeft: 20, borderLeft: `2px solid ${C.border}`, marginLeft: 20, display: "flex", flexDirection: "column", gap: 12, marginTop: 8 }}>
            <Toggle
              checked={r24}
              onChange={(v) => { setR24(v); save({ reminder_24h_enabled: v }); }}
              label="1 Hari Sebelum (H-1)"
              desc="Kirim pengingat ±24 jam sebelum janji temu."
            />
            <Toggle
              checked={r1}
              onChange={(v) => { setR1(v); save({ reminder_1h_enabled: v }); }}
              label="1 Jam Sebelum"
              desc="Kirim pengingat ±1 jam sebelum janji temu."
            />
          </div>
        )}
      </div>
    </Card>
  );
}

// ── Type config ───────────────────────────────────────────────────────────────
interface TypeConfig {
  descLabel:    string;
  descPills:    { l: ReactNode; v: string }[];
  faqPills:     { l: ReactNode; v: string }[];
  paymentPills: { l: ReactNode; v: string }[];
  showPayment:  boolean;
  catalogLabel: string;
  showCod:      boolean;
  extraSections?: {
    label: string;
    key: keyof typeof TRAVEL_FORM_DEFAULTS;
    pills: { l: ReactNode; v: string }[];
    placeholder: string;
  }[];
}

const TRAVEL_FORM_DEFAULTS = {
  document_checklist:  "",
  dp_instructions:     "",
  packages_overview:   "",
};

function getTypeConfig(type: BusinessType): TypeConfig {
  const commonFaq = [
    { l: <><Clock size={14}/> Jam Operasional</>, v: "Kami buka pukul 09.00 hingga 20.00." },
    { l: <><MapPin size={14}/> Lokasi</>,          v: "Kami berlokasi di kantor kami." },
    { l: <><Phone size={14}/> Panggilan Balik</>,  v: "Anda bisa menghubungi kami untuk info lebih lanjut." },
  ];
  const commonPayment = [
    { l: <><Smartphone size={14}/> OVO</>,           v: "OVO: (Nomor Anda di sini)" },
    { l: <><Smartphone size={14}/> GoPay</>,         v: "GOPAY: (Nomor Anda di sini)" },
    { l: <><Building2 size={14}/> Transfer Bank</>,  v: "TRANSFER BANK: (Nomor rekening Anda di sini)" },
  ];

  switch (type) {
    case "travel_packages":
      return {
        descLabel: "2. Ceritakan tentang biro perjalanan Anda",
        descPills: [
          { l: <><Plane size={14}/> Biro Umrah</>,          v: "Kami adalah biro perjalanan umrah resmi terdaftar Kemenag." },
          { l: <><Globe size={14}/> Biro Haji Plus</>,      v: "Kami menyelenggarakan perjalanan haji plus dan haji khusus." },
          { l: <><MapPin size={14}/> Paket Wisata Religi</>,v: "Kami menawarkan wisata religi ke Tanah Suci dan destinasi lainnya." },
          { l: <><Check size={14}/> Pengalaman 10+ Tahun</>,v: "Berpengalaman lebih dari 10 tahun melayani jamaah ke Tanah Suci." },
        ],
        faqPills: [
          { l: <><Shield size={14}/> Izin Kemenag</>,       v: "Kami terdaftar resmi di Kementerian Agama RI." },
          { l: <><Plane size={14}/> Maskapai</>,            v: "Kami menggunakan Garuda Indonesia / Saudi Airlines." },
          { l: <><Home size={14}/> Hotel Bintang 5</>,      v: "Menginap di hotel bintang 5 dekat Masjidil Haram dan Nabawi." },
          { l: <><CheckCircle size={14}/> Kuota Terbatas</>,v: "Pendaftaran terbatas, segera konfirmasi tempat Anda." },
          { l: <><PillIcon size={14}/> Meningitis</>,       v: "Vaksin meningitis wajib sebelum keberangkatan." },
          { l: <><Calendar size={14}/> Keberangkatan</>,    v: "Keberangkatan tersedia setiap bulan. Hubungi kami untuk jadwal terkini." },
          ...commonFaq,
        ],
        paymentPills: [
          { l: <><Building2 size={14}/> Transfer BCA</>,     v: "TRANSFER: BCA No. (rekening Anda) a.n. (nama perusahaan)" },
          { l: <><Building2 size={14}/> Transfer Mandiri</>, v: "TRANSFER: Mandiri No. (rekening Anda) a.n. (nama perusahaan)" },
          { l: <><Building2 size={14}/> Transfer BRI</>,     v: "TRANSFER: BRI No. (rekening Anda) a.n. (nama perusahaan)" },
          { l: <><CreditCard size={14}/> DP 25%</>,          v: "DP awal: 25% dari harga paket untuk konfirmasi tempat." },
          { l: <><Calendar size={14}/> Cicilan 3x</>,        v: "Pembayaran bisa dicicil 3x hingga sebelum keberangkatan." },
        ],
        showPayment: false, catalogLabel: "paket perjalanan", showCod: false,
        extraSections: [
          {
            label: "5. Dokumen apa saja yang dibutuhkan calon jamaah?",
            key: "document_checklist",
            pills: [
              { l: <><FileText size={14}/> Paspor</>,           v: "• Paspor (berlaku min. 6 bulan dari keberangkatan, min. 3 halaman kosong)" },
              { l: <><CreditCard size={14}/> KTP</>,            v: "• KTP asli (fotokopi juga diperlukan)" },
              { l: <><Shield size={14}/> BPJS</>,               v: "• Kartu BPJS Kesehatan aktif" },
              { l: <><FileText size={14}/> Kartu Keluarga</>,   v: "• Kartu Keluarga (fotokopi)" },
              { l: <><PillIcon size={14}/> Vaksin Meningitis</>,v: "• Sertifikat vaksin meningitis dari klinik resmi" },
              { l: <><Camera size={14}/> Foto</>,               v: "• Foto 3x4 latar putih (6 lembar), 4x6 latar merah (6 lembar)" },
              { l: <><BookOpen size={14}/> Buku Nikah</>,       v: "• Buku nikah / akta lahir untuk jamaah non-mahram wanita" },
            ],
            placeholder: "Daftarkan semua dokumen yang wajib disiapkan calon jamaah…",
          },
          {
            label: "6. Panduan DP dan pembayaran untuk jamaah",
            key: "dp_instructions",
            pills: [
              { l: <><Banknote size={14}/> DP Konfirmasi Tempat</>,  v: "DP Rp5.000.000 untuk konfirmasi tempat. Kirim bukti transfer ke WhatsApp ini." },
              { l: <><Calendar size={14}/> Pelunasan 1 Bulan</>,     v: "Pelunasan paling lambat 1 bulan sebelum keberangkatan." },
              { l: <><XCircle size={14}/> DP Tidak Dikembalikan</>,  v: "Uang muka tidak dapat dikembalikan jika pembatalan dari jamaah." },
              { l: <><RefreshCw size={14}/> Pindah Jadwal</>,        v: "Pindah jadwal diperbolehkan maksimal 1 kali tanpa biaya tambahan." },
            ],
            placeholder: "Jelaskan ketentuan DP, cicilan, dan pelunasan…",
          },
        ],
      };

    case "products_seller":
      return {
        descLabel: "2. Apa yang Anda jual?",
        descPills: [
          { l: <><Shirt size={14}/> Pakaian/Sepatu</>,   v: "Saya menjual pakaian dan sepatu trendi." },
          { l: <><Smartphone size={14}/> Ponsel</>,      v: "Saya menjual ponsel dan aksesori." },
          { l: <><Package size={14}/> Makanan</>,        v: "Saya menjual makanan ringan." },
          { l: <><Scissors size={14}/> Kecantikan</>,    v: "Saya menjual produk kosmetik dan parfum." },
          { l: <><Sofa size={14}/> Furnitur/Rumah</>,    v: "Saya menjual perlengkapan dan dekorasi rumah." },
          { l: <><Car size={14}/> Suku Cadang</>,        v: "Saya menjual suku cadang dan aksesori kendaraan." },
        ],
        faqPills: [...commonFaq,
          { l: <><Truck size={14}/> Ongkir Rp10.000</>, v: "Ongkos kirim Rp10.000 di dalam kota." },
          { l: <><XCircle size={14}/> Tidak Berhutang</>,v: "Maaf, kami tidak melayani pembelian secara kredit." },
        ],
        paymentPills: [...commonPayment, { l: <><Handshake size={14}/> Bayar di Tempat</>, v: "BAYAR DI TEMPAT: Diterima." }, { l: <><Banknote size={14}/> Tunai</>, v: "TUNAI: Diterima." }],
        showPayment: true, catalogLabel: "produk", showCod: true,
      };

    case "fnb":
      return {
        descLabel: "2. Apa yang Anda tawarkan?",
        descPills: [
          { l: <><Utensils size={14}/> Restoran</>,    v: "Saya adalah restoran yang menyajikan makanan panas." },
          { l: <><Coffee size={14}/> Kafe/Pastri</>,   v: "Saya adalah kafe dengan minuman dan kue." },
          { l: <><Package size={14}/> Bawa Pulang</>,  v: "Saya menyiapkan makanan untuk dibawa pulang dan dikirim." },
          { l: <><Utensils size={14}/> Katering</>,    v: "Saya adalah katering untuk acara dan upacara." },
        ],
        faqPills: [...commonFaq, { l: <><Truck size={14}/> Pesan Antar</>, v: "Pesan antar tersedia. Minimum Rp20.000." }],
        paymentPills: [...commonPayment, { l: <><Handshake size={14}/> Bayar di Tempat</>, v: "BAYAR DI TEMPAT: Diterima." }, { l: <><Banknote size={14}/> Tunai</>, v: "TUNAI: Diterima." }],
        showPayment: true, catalogLabel: "menu makanan", showCod: true,
      };

    case "transport":
      return {
        descLabel: "2. Rute apa yang Anda tawarkan?",
        descPills: [
          { l: <><Bus size={14}/> Bus Antar Kota</>,  v: "Perusahaan transportasi bus antar kota." },
          { l: <><Car size={14}/> Minibus</>,         v: "Layanan minibus untuk perjalanan dan transfer." },
          { l: <><Plane size={14}/> Agen Perjalanan</>,v: "Agen perjalanan, tiket, dan transfer bandara." },
        ],
        faqPills: [
          { l: <><MapPin size={14}/> Terminal</>, v: "Keberangkatan dari Terminal Bus Pusat." },
          { l: <><Briefcase size={14}/> Bagasi</>,v: "Bagasi kabin termasuk. Kargo: Rp5.000/kg." },
          { l: <><Clock size={14}/> Jadwal</>,    v: "Keberangkatan harian pukul 07.00, 10.00, 14.00, 18.00." },
        ],
        paymentPills: [...commonPayment, { l: <><Ticket size={14}/> Bayar di Loket</>, v: "BAYAR DI LOKET: Diterima pada hari keberangkatan." }],
        showPayment: true, catalogLabel: "rute", showCod: true,
      };

    case "health":
      return {
        descLabel: "2. Layanan kesehatan apa yang Anda tawarkan?",
        descPills: [
          { l: <><Stethoscope size={14}/> Klinik Umum</>, v: "Klinik umum, konsultasi medis." },
          { l: <><PillIcon size={14}/> Apotek</>,         v: "Apotek, obat-obatan dan produk kesehatan." },
          { l: <><Stethoscope size={14}/> Dokter Gigi</>, v: "Klinik gigi, perawatan dan bedah gigi." },
        ],
        faqPills: [...commonFaq,
          { l: <><AlertTriangle size={14}/> UGD</>,      v: "UGD tersedia 24 jam sehari, 7 hari seminggu." },
          { l: <><Shield size={14}/> Asuransi</>,        v: "Kami menerima BPJS dan asuransi swasta utama." },
        ],
        paymentPills: [...commonPayment, { l: <><Shield size={14}/> BPJS</>, v: "ASURANSI: BPJS Kesehatan diterima." }],
        showPayment: false, catalogLabel: "layanan medis", showCod: false,
      };

    case "education":
      return {
        descLabel: "2. Kursus atau pelatihan apa yang Anda tawarkan?",
        descPills: [
          { l: <><Monitor size={14}/> Pelatihan Kerja</>, v: "Pelatihan profesional: IT, akuntansi, bahasa." },
          { l: <><BookOpen size={14}/> Les Privat</>,     v: "Les privat di rumah, semua mata pelajaran." },
          { l: <><Globe size={14}/> Bahasa</>,            v: "Kursus bahasa: Inggris, Mandarin, Arab, Jepang." },
        ],
        faqPills: [...commonFaq,
          { l: <><Calendar size={14}/> Tahun Ajaran</>, v: "Tahun ajaran baru dimulai bulan Juli." },
          { l: <><FileText size={14}/> Pendaftaran</>,  v: "Pendaftaran dibuka. Bawa akta lahir dan foto." },
        ],
        paymentPills: [...commonPayment, { l: <><Calendar size={14}/> Bayar Bulanan</>, v: "PEMBAYARAN BULANAN: SPP dibayar setiap bulan." }],
        showPayment: true, catalogLabel: "kursus dan pelatihan", showCod: true,
      };

    case "real_estate":
      return {
        descLabel: "2. Properti apa yang Anda tawarkan?",
        descPills: [
          { l: <><Home size={14}/> Sewa Rumah</>,  v: "Sewa rumah dan apartemen." },
          { l: <><Trees size={14}/> Jual Tanah</>, v: "Jual tanah siap bangun dan non-kavling." },
          { l: <><Building2 size={14}/> Jual Gedung</>,v: "Jual gedung, rumah, dan apartemen." },
        ],
        faqPills: [...commonFaq, { l: <><Search size={14}/> Survei Gratis</>, v: "Survei gratis tanpa kewajiban." }],
        paymentPills: [...commonPayment, { l: <><Calendar size={14}/> Sewa Bulanan</>, v: "SEWA: Pembayaran bulanan di muka." }],
        showPayment: false, catalogLabel: "properti", showCod: false,
      };

    case "events":
      return {
        descLabel: "2. Layanan acara apa yang Anda tawarkan?",
        descPills: [
          { l: <><Music size={14}/> DJ / Sound System</>, v: "DJ profesional, sound system dan pencahayaan acara." },
          { l: <><Camera size={14}/> Foto / Video</>,     v: "Fotografi dan videografi untuk pernikahan dan acara." },
          { l: <><PartyPopper size={14}/> Organizer Lengkap</>, v: "Penyelenggaraan acara lengkap siap pakai." },
        ],
        faqPills: [...commonFaq, { l: <><Banknote size={14}/> DP</>, v: "DP 50% diperlukan untuk mengkonfirmasi reservasi." }],
        paymentPills: [...commonPayment, { l: <><Banknote size={14}/> DP 50%</>, v: "DP: 50% saat reservasi, pelunasan pada hari H." }],
        showPayment: true, catalogLabel: "layanan", showCod: false,
      };

    case "service_information":
      return {
        descLabel: "2. Layanan apa yang Anda tawarkan?",
        descPills: [
          { l: <><Scissors size={14}/> Salon/Kecantikan</>, v: "Saya adalah penata rambut dan menawarkan layanan kecantikan." },
          { l: <><Wrench size={14}/> Servis</>,           v: "Saya memperbaiki ponsel, elektronik, dan perangkat." },
          { l: <><BookOpen size={14}/> Les Privat</>,     v: "Saya memberikan les privat di rumah." },
        ],
        faqPills: [...commonFaq, { l: <><Calendar size={14}/> Janji Temu</>, v: "Hanya dengan janji. Hubungi kami untuk reservasi." }],
        paymentPills: commonPayment, showPayment: false, catalogLabel: "layanan", showCod: false,
      };

    default:
      return {
        descLabel: "2. Apa yang dilakukan organisasi Anda?",
        descPills: [{ l: <><Info size={14}/> Informasi</>, v: "Saya memberikan informasi tentang layanan saya." }],
        faqPills: commonFaq, paymentPills: commonPayment, showPayment: false, catalogLabel: "layanan", showCod: false,
      };
  }
}

// ── AI Settings Form ──────────────────────────────────────────────────────────
function AiSettingsForm({
  business, aiForm, setAiForm, onSave, saving,
}: {
  business: Business; aiForm: any; setAiForm: (f: any) => void;
  onSave: (e: React.FormEvent) => void; saving: boolean;
}) {
  const type     = business.business_type;
  const config   = getTypeConfig(type);
  const isTravel = type === "travel_packages";

  const inputStyle: React.CSSProperties = {
    width: "100%", padding: "16px 20px", borderRadius: 16,
    border: `1px solid ${C.border}`, background: C.bg, fontFamily: "inherit",
    fontSize: 15, minHeight: 120, outline: "none", color: C.text,
    resize: "vertical" as const, boxSizing: "border-box", transition: "all 0.2s", fontWeight: 500
  };

  const TYPE_LABELS: Record<string, { icon: ReactNode; text: string }> = {
    products_seller:     { icon: <ShoppingBag size={14} />, text: "Toko" },
    fnb:                 { icon: <Utensils size={14} />, text: "Restoran" },
    transport:           { icon: <Bus size={14} />, text: "Transportasi" },
    health:              { icon: <Stethoscope size={14} />, text: "Kesehatan" },
    education:           { icon: <GraduationCap size={14} />, text: "Pendidikan" },
    real_estate:         { icon: <Home size={14} />, text: "Properti" },
    events:              { icon: <PartyPopper size={14} />, text: "Acara" },
    service_information: { icon: <Wrench size={14} />, text: "Layanan" },
    travel_packages:     { icon: <Globe size={14} />, text: "Haji & Umrah" },
    custom:              { icon: <Bot size={14} />, text: "Bot Info" },
  };
  const typeLabel = TYPE_LABELS[type] || { icon: <Bot size={14} />, text: type };

  return (
    <form onSubmit={onSave}>
      <Card>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 24 }}>
          <SectionTitle icon={<Bot size={24} color={C.teal} />} title="Pengaturan Asisten" />
          <span style={{
            background: isTravel ? C.purpleLight : C.tealLight,
            color: isTravel ? C.purple : C.teal,
            border: `1px solid ${isTravel ? C.purpleBorder : C.tealBorder}`,
            borderRadius: 100, padding: "6px 14px", fontSize: 13, fontWeight: 800,
            display: "flex", alignItems: "center", gap: 6
          }}>
            {typeLabel.icon} {typeLabel.text}
          </span>
        </div>

        {isTravel && (
          <div style={{ background: C.purpleLight, border: `1px solid ${C.purpleBorder}`, borderRadius: 16, padding: "20px", marginBottom: 32 }}>
            <p style={{ fontSize: 14, color: C.purple, fontWeight: 800, margin: "0 0 8px", display: "flex", alignItems: "center", gap: 8 }}><Globe size={16} /> Mode Haji & Umrah Aktif</p>
            <p style={{ fontSize: 13, color: C.purple, margin: 0, lineHeight: 1.6, fontWeight: 500, opacity: 0.9 }}>
              Bot akan menjalankan alur pendaftaran lengkap: konsultasi paket → pengumpulan data jamaah →
              pengumpulan dokumen (paspor, KTP, BPJS) → konfirmasi DP → verifikasi agen.
              COD tidak tersedia — semua pembayaran via transfer bank.
            </p>
          </div>
        )}

        {/* Tone */}
        <div style={{ marginBottom: 40 }}>
          <label style={{ display: "block", fontWeight: 800, color: C.text, marginBottom: 12, fontSize: 16 }}>
            1. Bagaimana AI harus berbicara kepada {isTravel ? "jamaah" : "pelanggan"} Anda?
          </label>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(140px,1fr))", gap: 12 }}>
            {TONE_OPTIONS.map(tone => (
              <div key={tone.id} onClick={() => setAiForm({ ...aiForm, ai_tone: tone.id })} style={{
                padding: "20px 16px", borderRadius: 20, border: "2px solid",
                borderColor: aiForm.ai_tone === tone.id ? C.teal : C.border,
                background: aiForm.ai_tone === tone.id ? C.tealLight : C.white,
                cursor: "pointer", textAlign: "center",
                transition: "all 0.2s",
              }}>
                <div style={{ display: "flex", justifyContent: "center", marginBottom: 12 }}>{tone.icon}</div>
                <span style={{ fontWeight: 800, display: "block", fontSize: 14, color: C.text }}>{tone.title}</span>
                <span style={{ fontSize: 12, color: C.muted, marginTop: 4, display: "block", fontWeight: 500 }}>{tone.desc}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Description */}
        <div style={{ marginBottom: 40 }}>
          <label style={{ display: "block", fontWeight: 800, color: C.text, marginBottom: 8, fontSize: 16 }}>{config.descLabel}</label>
          <p style={{ fontSize: 14, color: C.muted, marginBottom: 16, fontWeight: 500 }}>Klik untuk menambahkan dengan cepat:</p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginBottom: 16 }}>
            {config.descPills.map(ex => <Pill key={ex.v} label={ex.l} onClick={() => setAiForm({ ...aiForm, description: appendText(aiForm.description, ex.v) })} />)}
          </div>
          <textarea style={inputStyle} value={aiForm.description} onChange={e => setAiForm({ ...aiForm, description: e.target.value })} placeholder={`Deskripsikan ${config.catalogLabel} Anda di sini…`} onFocus={e => e.target.style.borderColor = C.teal} onBlur={e => e.target.style.borderColor = C.border} />
        </div>

        {/* FAQ */}
        <div style={{ marginBottom: 40 }}>
          <label style={{ display: "block", fontWeight: 800, color: C.text, marginBottom: 8, fontSize: 16 }}>
            3. Pertanyaan umum dari {isTravel ? "calon jamaah" : "pelanggan"} Anda
          </label>
          <p style={{ fontSize: 14, color: C.muted, marginBottom: 16, fontWeight: 500 }}>Klik untuk menambahkan jawaban tipikal:</p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginBottom: 16 }}>
            {config.faqPills.map(ex => <Pill key={ex.v} label={ex.l} onClick={() => setAiForm({ ...aiForm, faq: appendText(aiForm.faq, ex.v) })} />)}
          </div>
          <textarea style={inputStyle} value={aiForm.faq} onChange={e => setAiForm({ ...aiForm, faq: e.target.value })} placeholder="Contoh: Jam buka, alamat, syarat, estimasi waktu…" onFocus={e => e.target.style.borderColor = C.teal} onBlur={e => e.target.style.borderColor = C.border} />
        </div>

        {/* Payment */}
        {config.showPayment && business.business_type !== 'health' && business.business_type !== 'travel_packages' && (
          <div style={{ marginBottom: 40 }}>
            <label style={{ display: "block", fontWeight: 800, color: C.text, marginBottom: 8, fontSize: 16 }}>
              4. Bagaimana {isTravel ? "jamaah" : "pelanggan"} bisa membayar?
            </label>
            <p style={{ fontSize: 14, color: C.muted, marginBottom: 16, fontWeight: 500 }}>Klik metode pembayaran Anda:</p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginBottom: 16 }}>
              {config.paymentPills.map(ex => <Pill key={ex.v} label={ex.l} onClick={() => setAiForm({ ...aiForm, payment_instructions: appendText(aiForm.payment_instructions, ex.v) })} />)}
            </div>
            <textarea
              style={{ ...inputStyle, minHeight: 140, border: `2px solid ${C.teal}`, background: C.white, fontWeight: 600, fontSize: 15 }}
              value={aiForm.payment_instructions}
              onChange={e => setAiForm({ ...aiForm, payment_instructions: e.target.value })}
              placeholder={isTravel ? "Rekening tujuan transfer, ketentuan DP…" : "Contoh: OVO di 0812-3456-7890"}
            />

            {config.showCod && (
              <div style={{ marginTop: 24 }}>
                <p style={{ fontSize: 14, fontWeight: 800, color: C.text, marginBottom: 12 }}>Opsi Pembayaran Saat Bertemu (COD)</p>
                <Toggle
                  checked={aiForm.accept_cod}
                  onChange={(v) => setAiForm({ ...aiForm, accept_cod: v })}
                  label="Terima COD (Bayar di Tempat)"
                  desc={aiForm.accept_cod ? "AI akan menawarkan COD sebagai opsi." : "AI hanya menerima transfer. Pelanggan wajib kirim bukti bayar."}
                />
                {aiForm.accept_cod && (
                  <div style={{ marginTop: 12, padding: "16px", background: C.orangeLight, border: `1px solid ${C.orangeBorder}`, borderRadius: 16 }}>
                    <p style={{ fontSize: 13, color: C.orange, margin: 0, lineHeight: 1.6, fontWeight: 600, display: "flex", alignItems: "center", gap: 8 }}>
                      <AlertTriangle size={16} /> Dengan COD aktif, AI akan mengkonfirmasi booking tanpa meminta bukti pembayaran.
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {isTravel && (
          <div style={{ marginBottom: 40, padding: "16px", background: C.purpleLight, border: `1px solid ${C.purpleBorder}`, borderRadius: 16 }}>
            <p style={{ fontSize: 13, color: C.purple, margin: 0, lineHeight: 1.6, fontWeight: 600, display: "flex", alignItems: "flex-start", gap: 8 }}>
              <Shield size={16} style={{ flexShrink: 0, marginTop: 2 }} /> 
              <span>Untuk paket haji/umrah, COD tidak tersedia. Semua pembayaran harus via transfer bank dan jamaah wajib mengirim bukti transfer sebelum tempat dikonfirmasi.</span>
            </p>
          </div>
        )}

        {/* Travel extra sections */}
        {isTravel && config.extraSections?.map((section) => (
          <div key={section.key} style={{ marginBottom: 40 }}>
            <label style={{ display: "block", fontWeight: 800, color: C.text, marginBottom: 8, fontSize: 16 }}>{section.label}</label>
            <p style={{ fontSize: 14, color: C.muted, marginBottom: 16, fontWeight: 500 }}>Klik untuk menambahkan:</p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginBottom: 16 }}>
              {section.pills.map(ex => <Pill key={ex.v} label={ex.l} onClick={() => setAiForm({ ...aiForm, [section.key]: appendText(aiForm[section.key] || "", ex.v) })} />)}
            </div>
            <textarea
              style={{
                ...inputStyle,
                minHeight: section.key === "document_checklist" ? 180 : 140,
                border: `2px solid ${section.key === "dp_instructions" ? C.teal : C.purple}`,
                background: C.white,
                fontWeight: 600
              }}
              value={aiForm[section.key] || ""}
              onChange={e => setAiForm({ ...aiForm, [section.key]: e.target.value })}
              placeholder={section.placeholder}
            />
          </div>
        ))}

        <button type="submit" disabled={saving} style={{
          width: "100%", background: C.teal, color: C.white,
          padding: 20, borderRadius: 100, border: "none",
          fontWeight: 900, cursor: saving ? "not-allowed" : "pointer",
          fontSize: 16, boxShadow: "0 8px 24px rgba(13,148,136,0.25)", opacity: saving ? 0.7 : 1,
          display: "flex", alignItems: "center", justifyContent: "center", gap: 8, transition: "transform 0.2s"
        }} onMouseEnter={e=>e.currentTarget.style.transform="translateY(-2px)"} onMouseLeave={e=>e.currentTarget.style.transform="none"}>
          {saving ? <><Loader2 size={20} className="animate-spin" /> Menyimpan…</> : <><Save size={20} /> Simpan Semua Pengaturan</>}
        </button>
      </Card>
    </form>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────
export default function SettingsPage() {
  const [business, setBusiness] = useState<Business | null>(null);
  const [aiForm, setAiForm] = useState<any>({
    description: "", faq: "", payment_instructions: "", ai_tone: "professional", accept_cod: false,
    document_checklist: "", dp_instructions: "",
  });
  const [saving, setSaving] = useState(false);

  const loadBusiness = () =>
    authApi.me().then(r => {
      setBusiness(r.data);
      setAiForm({
        description:          r.data.description          || "",
        faq:                  r.data.faq                  || "",
        payment_instructions: r.data.payment_instructions || "",
        ai_tone:              r.data.ai_tone              || "professional",
        accept_cod:           r.data.accept_cod           ?? false,
        document_checklist:   parseSection(r.data.faq, "DOKUMEN_CHECKLIST") || "",
        dp_instructions:      parseSection(r.data.faq, "DP_INSTRUCTIONS")   || "",
      });
    });

  useEffect(() => { loadBusiness(); }, []);

  const handleSaveAI = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      let faqToSave = aiForm.faq;
      if (business?.business_type === "travel_packages") {
        faqToSave = packTravelFaq(aiForm.faq, aiForm.document_checklist, aiForm.dp_instructions);
      }
      await authApi.updateSettings({ ...aiForm, faq: faqToSave });
      toast.success("Pengaturan berhasil disimpan!");
    } catch { toast.error("Gagal menyimpan"); }
    finally { setSaving(false); }
  };

  if (!business) return null;

  return (
    <div style={{ maxWidth: 860, margin: "0 auto", paddingBottom: 40 }}>
      {/* ── Subscription Card — always first ── */}
      <SubscriptionCard />
      {/* ── WhatsApp ── */}
      <WhatsAppSection business={business} onReload={loadBusiness} />
      {APPOINTMENT_BUSINESS_TYPES.has(business.business_type) && (
        <RemindersCard business={business} onSaved={loadBusiness} />
      )}
      <AiSettingsForm business={business} aiForm={aiForm} setAiForm={setAiForm} onSave={handleSaveAI} saving={saving} />
    </div>
  );
}

// ── Helpers ───────────────────────────────────────────────────────────────────
function packTravelFaq(faq: string, docChecklist: string, dpInstructions: string): string {
  const parts: string[] = [];
  if (faq.trim())           parts.push(faq.trim());
  if (docChecklist.trim())  parts.push(`[DOKUMEN_CHECKLIST]\n${docChecklist.trim()}`);
  if (dpInstructions.trim())parts.push(`[DP_INSTRUCTIONS]\n${dpInstructions.trim()}`);
  return parts.join("\n\n");
}

function parseSection(raw: string | undefined | null, key: string): string {
  if (!raw) return "";
  const marker = `[${key}]`;
  const idx = raw.indexOf(marker);
  if (idx === -1) return "";
  const after = raw.slice(idx + marker.length);
  const nextMarker = after.search(/\[([A-Z_]+)\]/);
  return (nextMarker === -1 ? after : after.slice(0, nextMarker)).trim();
}