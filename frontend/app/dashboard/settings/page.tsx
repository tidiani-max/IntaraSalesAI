"use client";
import { useEffect, useState, useRef, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import { authApi, subscriptionApi } from "@/lib/api";
import { Business, BusinessType, SubscriptionInfo } from "@/types";
import toast from "react-hot-toast";


// ── Shared UI helpers ─────────────────────────────────────────────────────────
const TONE_OPTIONS = [
  { id: "professional",  emoji: "👔", title: "Formal",       desc: "Sopan dan profesional" },
  { id: "friendly",      emoji: "😊", title: "Ramah",        desc: "Seperti teman" },
  { id: "persuasive",    emoji: "💰", title: "Penjual",      desc: "Mendorong pembelian" },
  { id: "bambara_mixed", emoji: "🇮🇩", title: "Gaya Indo",   desc: "Bahasa santai campur" },
];

const appendText = (current: string, addition: string) => {
  if (!current) return addition;
  if (current.includes(addition)) return current;
  return `${current}\n${addition}`;
};

function Card({ children }: { children: React.ReactNode }) {
  return (
    <div style={{
      background: "white", borderRadius: 24, border: "1px solid #E5E7EB",
      padding: 32, marginBottom: 24, boxShadow: "0 4px 10px rgba(0,0,0,0.03)",
    }}>
      {children}
    </div>
  );
}

function SectionTitle({ icon, title }: { icon: string; title: string }) {
  return (
    <h2 style={{
      fontFamily: "var(--font-head)", fontSize: 20, color: "#1B4332",
      marginBottom: 24, display: "flex", alignItems: "center", gap: 10,
    }}>
      <span>{icon}</span> {title}
    </h2>
  );
}

function Pill({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <div
      onClick={onClick}
      style={{
        background: "#F3F4F6", border: "1px solid #E5E7EB", padding: "10px 16px",
        borderRadius: 100, fontSize: 13, fontWeight: 600, color: "#4B5563",
        cursor: "pointer", transition: "all 0.2s", display: "inline-block",
      }}
      onMouseEnter={e => { const el = e.currentTarget as HTMLDivElement; el.style.background = "#D4AF37"; el.style.color = "white"; }}
      onMouseLeave={e => { const el = e.currentTarget as HTMLDivElement; el.style.background = "#F3F4F6"; el.style.color = "#4B5563"; }}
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
        background: checked ? "#F0FDF4" : "#F9FAFB",
        border: `2px solid ${checked ? "#BBF7D0" : "#E5E7EB"}`,
        cursor: "pointer", transition: "all 0.2s",
      }}
    >
      <div>
        <p style={{ fontWeight: 700, color: "#111827", fontSize: 14, margin: 0 }}>{label}</p>
        {desc && <p style={{ fontSize: 12, color: "#6B7280", margin: "3px 0 0" }}>{desc}</p>}
      </div>
      <div style={{
        width: 44, height: 24, borderRadius: 100,
        background: checked ? "#1B4332" : "#D1D5DB",
        position: "relative", transition: "background 0.2s", flexShrink: 0,
      }}>
        <div style={{
          position: "absolute", top: 3,
          left: checked ? 23 : 3,
          width: 18, height: 18, borderRadius: "50%",
          background: "white", transition: "left 0.2s",
          boxShadow: "0 1px 3px rgba(0,0,0,0.2)",
        }} />
      </div>
    </div>
  );
}


// ── Payment Waiting Modal ──────────────────────────────────────────────────────
function PaymentWaitingModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  if (!open) return null;
  return (
    <div style={{
      position: "fixed", top: 0, left: 0, right: 0, bottom: 0,
      background: "rgba(0,0,0,0.65)", zIndex: 99999,
      display: "flex", alignItems: "center", justifyContent: "center",
    }}>
      <div style={{
        background: "white", padding: "40px 36px", borderRadius: "20px",
        textAlign: "center", maxWidth: "420px", width: "90%",
        color: "#1F2937", boxShadow: "0 25px 50px -12px rgba(0,0,0,0.35)",
        animation: "fadeInUp 0.3s ease-out",
      }}>
        <div style={{
          width: "64px", height: "64px", margin: "0 auto 20px",
          border: "5px solid #E5E7EB", borderTopColor: "#1B2A6B",
          borderRadius: "50%", animation: "spin 0.8s linear infinite",
        }} />
        <h3 style={{ fontSize: "22px", fontWeight: 800, marginBottom: "10px", color: "#111827" }}>
          Menunggu Pembayaran...
        </h3>
        <p style={{ fontSize: "14px", color: "#6B7280", marginBottom: "28px", lineHeight: 1.7 }}>
          Selesaikan pembayaran di tab yang baru saja terbuka.<br />
          Halaman ini akan otomatis diperbarui setelah pembayaran dikonfirmasi.
        </p>
        <div style={{
          background: "#F9FAFB", border: "1px solid #E5E7EB", borderRadius: "10px",
          padding: "12px 16px", marginBottom: "24px", fontSize: "13px", color: "#4B5563",
        }}>
          🔄 Mengecek status pembayaran secara otomatis...
        </div>
        <button onClick={onClose} style={{
          background: "#F3F4F6", color: "#6B7280", border: "none", borderRadius: "10px",
          padding: "12px 28px", fontWeight: 700, cursor: "pointer", width: "100%",
          fontSize: "14px",
        }}>
          Tutup
        </button>
        <style>{`
          @keyframes spin { 100% { transform: rotate(360deg); } }
          @keyframes fadeInUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
        `}</style>
      </div>
    </div>
  );
}

// ── Subscription Card ─────────────────────────────────────────────────────────
function SubscriptionCard() {
  const searchParams          = useSearchParams();
  const [info, setInfo]       = useState<SubscriptionInfo | null>(null);
  const [paying, setPaying]   = useState(false);
  const [waitingPayment, setWaitingPayment] = useState(false);

  const load = useCallback(async () => {
    try {
      const r = await subscriptionApi.status();
      setInfo(r.data);
    } catch { /* silent */ }
  }, []);

  useEffect(() => {
    load();
    if (searchParams.get("payment") === "done") {
      toast.success("✅ Pembayaran berhasil! Langganan Anda aktif.");
      load();
    }
  }, [load, searchParams]);

  useEffect(() => {
    let t: any;
    if (waitingPayment) {
      t = setInterval(async () => {
        try {
          const r = await subscriptionApi.status();
          if (r.data.subscription_status === "active") {
            setWaitingPayment(false);
            toast.success("Pembayaran berhasil! Langganan Anda aktif.");
            load();
          }
        } catch {}
      }, 30000);
    }
    return () => clearInterval(t);
  }, [waitingPayment, load]);

  const handlePay = async () => {
    setPaying(true);
    try {
      const r = await subscriptionApi.createTransaction();
      const { payment_url } = r.data;
      if (!payment_url) {
        toast.error("Tidak mendapat URL pembayaran. Coba lagi.");
        return;
      }
      window.open(payment_url, "_blank");
      setWaitingPayment(true);
    } catch (e: any) {
      toast.error(e?.response?.data?.detail || "Gagal membuat transaksi.");
    } finally {
      setPaying(false);
    }
  };

  if (!info) return null;

  const statusColor: Record<string, { bg: string; text: string; label: string }> = {
    trial:    { bg: "#EEF2FF", text: "#1B2A6B", label: "🎁 TRIAL GRATIS" },
    active:   { bg: "#DCFCE7", text: "#166534", label: "✅ AKTIF"         },
    expired:  { bg: "#FEE2E2", text: "#991B1B", label: "❌ BERAKHIR"      },
    suspended:{ bg: "#FEF3C7", text: "#92400E", label: "⚠️ DITANGGUHKAN"  },
  };
  const badge = statusColor[info.subscription_status] || statusColor.expired;

  const expiryDate = info.subscription_status === "trial"
    ? info.trial_ends_at
    : info.subscription_expires_at;

  const formattedDate = expiryDate
    ? new Date(expiryDate).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })
    : null;

  return (
    <>
      <PaymentWaitingModal open={waitingPayment} onClose={() => setWaitingPayment(false)} />
      <Card>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
          <SectionTitle icon="💳" title="Langganan" />
          <div style={{
            background: badge.bg, color: badge.text,
            padding: "6px 16px", borderRadius: 100, fontWeight: 800, fontSize: 12,
          }}>
            {badge.label}
          </div>
        </div>

        <div style={{
          display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
          gap: 16, marginBottom: 24,
        }}>
          <div style={{ background: "#F9FAFB", borderRadius: 16, padding: "18px 20px", border: "1px solid #E5E7EB" }}>
            <p style={{ fontSize: 12, color: "#6B7280", fontWeight: 600, marginBottom: 4 }}>PAKET</p>
            <p style={{ fontSize: 18, fontWeight: 800, color: "#1B2A6B" }}>Bulanan</p>
            <p style={{ fontSize: 13, color: "#6B7280", marginTop: 4 }}>Rp 350.000 / bulan</p>
          </div>
          <div style={{ background: "#F9FAFB", borderRadius: 16, padding: "18px 20px", border: "1px solid #E5E7EB" }}>
            <p style={{ fontSize: 12, color: "#6B7280", fontWeight: 600, marginBottom: 4 }}>STATUS</p>
            <p style={{ fontSize: 18, fontWeight: 800, color: badge.text }}>
              {info.subscription_status === "trial"    ? "Trial Gratis" :
               info.subscription_status === "active"   ? "Aktif"        :
               info.subscription_status === "expired"  ? "Berakhir"     : "Ditangguhkan"}
            </p>
            {info.days_remaining !== null && !info.is_expired && (
              <p style={{ fontSize: 13, color: "#6B7280", marginTop: 4 }}>{info.days_remaining} hari tersisa</p>
            )}
          </div>
          <div style={{ background: "#F9FAFB", borderRadius: 16, padding: "18px 20px", border: "1px solid #E5E7EB" }}>
            <p style={{ fontSize: 12, color: "#6B7280", fontWeight: 600, marginBottom: 4 }}>
              {info.subscription_status === "trial" ? "TRIAL BERAKHIR" : "LANGGANAN BERAKHIR"}
            </p>
            <p style={{ fontSize: 16, fontWeight: 800, color: "#1B2A6B" }}>{formattedDate || "—"}</p>
          </div>
          <div style={{ background: "#F9FAFB", borderRadius: 16, padding: "18px 20px", border: "1px solid #E5E7EB" }}>
            <p style={{ fontSize: 12, color: "#6B7280", fontWeight: 600, marginBottom: 4 }}>WHATSAPP AI</p>
            <p style={{ fontSize: 16, fontWeight: 800, color: info.whatsapp_connected ? "#166534" : "#991B1B" }}>
              {info.whatsapp_connected ? "✅ Aktif" : "❌ Tidak Aktif"}
            </p>
            {info.is_expired && (
              <p style={{ fontSize: 11, color: "#991B1B", marginTop: 4 }}>Diputus karena berakhir</p>
            )}
          </div>
        </div>

        <div style={{
          background: "#F0FDF4", borderRadius: 16, padding: "16px 20px",
          marginBottom: 24, border: "1px solid #BBF7D0",
        }}>
          <p style={{ fontWeight: 800, color: "#1B4332", marginBottom: 12, fontSize: 14 }}>✨ Yang Anda dapatkan:</p>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px 16px" }}>
            {[
              "🤖 AI membalas WhatsApp 24/7",
              "📦 Manajemen pesanan otomatis",
              "💬 Percakapan tak terbatas",
              "📊 Laporan & analitik",
              "🛍️ Katalog produk tak terbatas",
              "📢 Kirim promosi massal",
            ].map((f, i) => (
              <p key={i} style={{ fontSize: 13, color: "#1B4332", fontWeight: 600, margin: 0 }}>{f}</p>
            ))}
          </div>
        </div>

        {info.is_expired ? (
          <button onClick={handlePay} disabled={paying} style={{
            width: "100%", background: "linear-gradient(135deg, #991B1B, #B91C1C)",
            color: "white", border: "none", borderRadius: 100,
            padding: "18px 0", fontWeight: 900, fontSize: 17,
            cursor: paying ? "not-allowed" : "pointer",
            boxShadow: "0 8px 20px rgba(153,27,27,0.3)", opacity: paying ? 0.7 : 1,
          }}>
            {paying ? "⏳ Memuat Pembayaran…" : "💳 Aktifkan Kembali — Rp 350.000"}
          </button>
        ) : (
          <button onClick={handlePay} disabled={paying} style={{
            width: "100%", background: "linear-gradient(135deg, #1B2A6B, #2A9D8F)",
            color: "white", border: "none", borderRadius: 100,
            padding: "18px 0", fontWeight: 900, fontSize: 17,
            cursor: paying ? "not-allowed" : "pointer",
            boxShadow: "0 8px 20px rgba(27,42,107,0.3)", opacity: paying ? 0.7 : 1,
          }}>
            {paying
              ? "⏳ Memuat Pembayaran…"
              : info.subscription_status === "active"
                ? "🔄 Perpanjang Sekarang — Rp 350.000"
                : "💳 Berlangganan Sekarang — Rp 350.000"}
          </button>
        )}

        <p style={{ fontSize: 12, color: "#6B7280", textAlign: "center", marginTop: 12 }}>
          Pembayaran aman via Payment Bridge • Transfer Bank, GoPay, OVO, Kartu Kredit, dll.
        </p>
      </Card>
    </>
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

  // Prevents the business prop effect from overwriting "connected" while
  // onReload() is still in-flight after a successful QR scan.
  const justConnectedRef = useRef(false);

  useEffect(() => {
    if (justConnectedRef.current) return;
    if (business.whatsapp_connected) {
      setPhase("connected");
    } else if (phase === "connected") {
      setPhase("idle");
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [business.whatsapp_connected]);

  const closeWs = () => {
    if (wsRef.current) { wsRef.current.close(); wsRef.current = null; }
  };

  const handleConnect = async () => {
    justConnectedRef.current = false;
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
          if (data.state === "open") {
            // Set connected immediately — don't wait for onReload() to finish.
            justConnectedRef.current = true;
            setPhase("connected");
            setQrCode(null);
            closeWs();
            toast.success("✅ WhatsApp berhasil terhubung!");
            // Reload in the background, then clear the guard flag.
            onReload().finally(() => { justConnectedRef.current = false; });
            return;
          }
          if (data.error) { closeWs(); setPhase("error"); setErrorMsg(data.error); }
        } catch {}
      };
      ws.onerror = () => { closeWs(); setPhase("error"); setErrorMsg("Koneksi WebSocket terputus — coba lagi."); };
      ws.onclose = (e) => { if (e.code !== 1000 && e.code !== 1001) { setPhase(p => (p === "connected" || p === "error") ? p : "error"); } };
    } catch (err: any) {
      setPhase("error"); setErrorMsg(err?.response?.data?.detail || "Kesalahan jaringan — coba lagi.");
      toast.error("Tidak dapat memulai koneksi WhatsApp");
    }
  };

  const handleDisconnect = async () => {
    if (!confirm("Putuskan WhatsApp Anda? Asisten tidak akan lagi membalas pelanggan Anda.")) return;
    setDisconnecting(true);
    try {
      await authApi.disconnectWhatsApp();
      justConnectedRef.current = false;
      setPhase("idle"); setQrCode(null);
      toast.success("WhatsApp terputus.");
      onReload();
    } catch { toast.error("Gagal memutuskan koneksi."); }
    finally { setDisconnecting(false); }
  };

  const handleCancel = () => { closeWs(); setPhase("idle"); setQrCode(null); };

  const statusBadge = phase === "connected"
    ? { bg: "#DCFCE7", color: "#166534", label: "✅ AKTIF" }
    : { bg: "#FEE2E2", color: "#991B1B", label: "○ BERHENTI" };

  return (
    <Card>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
        <SectionTitle icon="📱" title="Koneksi WhatsApp" />
        <div style={{ background: statusBadge.bg, color: statusBadge.color, padding: "6px 16px", borderRadius: 100, fontWeight: 800, fontSize: 12 }}>
          {statusBadge.label}
        </div>
      </div>

      {phase === "idle" && (
        <div style={{ background: "#F9FAFB", padding: 28, borderRadius: 18, textAlign: "center" }}>
          <div style={{ fontSize: 48, marginBottom: 14 }}>📱</div>
          <p style={{ fontWeight: 700, color: "#1B4332", marginBottom: 6 }}>Hubungkan WhatsApp Anda untuk menerima pesan</p>
          <p style={{ fontSize: 13, color: "#6B7280", marginBottom: 20 }}>Setelah terhubung, asisten akan otomatis membalas pelanggan Anda.</p>
          <button onClick={handleConnect} style={{ background: "#25D366", color: "white", padding: "16px 32px", borderRadius: 100, border: "none", fontWeight: 900, cursor: "pointer", fontSize: 16 }}>
            📲 Hubungkan WhatsApp Saya
          </button>
        </div>
      )}
      {phase === "loading" && (
        <div style={{ background: "#F9FAFB", padding: 28, borderRadius: 18, textAlign: "center" }}>
          <div style={{ fontSize: 40, marginBottom: 14 }}>⚙️</div>
          <p style={{ fontWeight: 700, color: "#1B4332" }}>Menyiapkan instansi Anda…</p>
        </div>
      )}
      {phase === "qr" && (
        <div style={{ background: "#F9FAFB", padding: 28, borderRadius: 18, textAlign: "center" }}>
          {qrCode ? (
            <>
              <img src={qrCode} alt="QR WhatsApp" style={{ width: 210, border: "8px solid white", borderRadius: 14, boxShadow: "0 4px 20px rgba(0,0,0,0.1)" }} />
              <p style={{ marginTop: 14, fontWeight: 800, color: "#1B4332" }}>Scan dengan WhatsApp Anda</p>
              <p style={{ fontSize: 13, color: "#6B7280", marginTop: 6, maxWidth: 320, margin: "8px auto 0" }}>
                Buka WhatsApp → 3 titik → "Perangkat Tertaut" → "Tautkan Perangkat"
              </p>
              <button onClick={handleCancel} style={{ color: "#6B7280", background: "none", border: "none", marginTop: 14, cursor: "pointer", fontSize: 13 }}>Batal</button>
            </>
          ) : (
            <>
              <div style={{ fontSize: 40, marginBottom: 14 }}>⏳</div>
              <p style={{ fontWeight: 700, color: "#1B4332" }}>Menunggu kode QR…</p>
              <button onClick={handleCancel} style={{ color: "#6B7280", background: "none", border: "none", marginTop: 14, cursor: "pointer", fontSize: 13 }}>Batal</button>
            </>
          )}
        </div>
      )}
      {phase === "connecting" && (
        <div style={{ background: "#FFFBEB", padding: 28, borderRadius: 18, textAlign: "center", border: "1px solid #FCD34D" }}>
          <div style={{ fontSize: 40, marginBottom: 14 }}>🔄</div>
          <p style={{ fontWeight: 700, color: "#92400E" }}>Sedang menghubungkan…</p>
          <p style={{ fontSize: 13, color: "#78350F", marginTop: 6 }}>Jangan tutup halaman ini.</p>
        </div>
      )}
      {phase === "connected" && (
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: 20, background: "#F0FDF4", borderRadius: 14, border: "1px solid #BBF7D0", flexWrap: "wrap", gap: 12 }}>
          <div>
            <p style={{ fontWeight: 800, color: "#065F46", marginBottom: 4 }}>✅ Asisten membalas di WhatsApp Anda</p>
            {business.whatsapp_business_phone && <p style={{ fontSize: 13, color: "#059669" }}>📞 {business.whatsapp_business_phone}</p>}
          </div>
          <button onClick={handleDisconnect} disabled={disconnecting}
            style={{ background: "#FEE2E2", color: "#991B1B", border: "1px solid #FCA5A5", padding: "10px 20px", borderRadius: 100, fontWeight: 700, cursor: disconnecting ? "not-allowed" : "pointer", fontSize: 13, opacity: disconnecting ? 0.6 : 1 }}>
            {disconnecting ? "Memutuskan…" : "🔌 Putuskan"}
          </button>
        </div>
      )}
      {phase === "error" && (
        <div style={{ background: "#FEF2F2", padding: 24, borderRadius: 18, textAlign: "center", border: "1px solid #FCA5A5" }}>
          <div style={{ fontSize: 36, marginBottom: 10 }}>❌</div>
          <p style={{ fontWeight: 700, color: "#991B1B", marginBottom: 6 }}>Koneksi gagal</p>
          <p style={{ fontSize: 13, color: "#7F1D1D", marginBottom: 16 }}>{errorMsg}</p>
          <button onClick={handleConnect} style={{ background: "#25D366", color: "white", padding: "12px 28px", borderRadius: 100, border: "none", fontWeight: 800, cursor: "pointer" }}>
            🔄 Coba Lagi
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
      toast.success("✅ Pengaturan pengingat disimpan");
      onSaved();
    } catch {
      toast.error("Gagal menyimpan pengaturan pengingat");
    }
  };

  return (
    <Card>
      <SectionTitle icon="⏰" title="Pengingat Janji Temu" />
      <p style={{ fontSize: 13, color: "#6B7280", marginBottom: 16 }}>
        Kirim pengingat WhatsApp otomatis ke pelanggan sebelum janji temu mereka.
      </p>
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <Toggle
          checked={enabled}
          onChange={(v) => { setEnabled(v); save({ reminders_enabled: v }); }}
          label="Aktifkan Pengingat Otomatis"
          desc={enabled ? "✅ Sistem akan mengirim pengingat." : "Pengingat dimatikan."}
        />
        {enabled && (
          <>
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
          </>
        )}
      </div>
    </Card>
  );
}

const PAYMENT_CHOICE_BUSINESS_TYPES = new Set([
  "service_information", "transport", "health", "education", "travel_packages",
]);

function PaymentInChatCard({ business, onSaved }: { business: Business; onSaved: () => void }) {
  const [enabled, setEnabled] = useState(business.booking_payment_in_chat ?? false);
  const [saving, setSaving]   = useState(false);

  const save = async (v: boolean) => {
    setEnabled(v);
    setSaving(true);
    try {
      await authApi.updateSettings({ payment_in_chat_override: v });
      toast.success(v ? "✅ Pembayaran via chat diaktifkan" : "Pembayaran via chat dimatikan");
      onSaved();
    } catch {
      setEnabled(!v);
      toast.error("Gagal menyimpan pengaturan pembayaran");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card>
      <SectionTitle icon="💳" title="Pembayaran via Chat" />
      <p style={{ fontSize: 13, color: "#6B7280", marginBottom: 16 }}>
        Saat aktif, AI akan meminta dan menerima bukti pembayaran langsung di WhatsApp.
        Saat nonaktif, pembayaran diselesaikan di luar chat (mis. saat bertemu langsung).
      </p>
      <Toggle
        checked={enabled}
        onChange={save}
        label="Terima Pembayaran via WhatsApp"
        desc={
          saving
            ? "Menyimpan…"
            : enabled
              ? "✅ AI akan meminta bukti transfer di chat."
              : "Pembayaran tidak diminta di chat."
        }
      />
    </Card>
  );
}

// ── Type config ───────────────────────────────────────────────────────────────
interface TypeConfig {
  descLabel:    string;
  descPills:    { l: string; v: string }[];
  faqPills:     { l: string; v: string }[];
  paymentPills: { l: string; v: string }[];
  showPayment:  boolean;
  catalogLabel: string;
  showCod:      boolean;
  extraSections?: {
    label: string;
    key: keyof typeof TRAVEL_FORM_DEFAULTS;
    pills: { l: string; v: string }[];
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
    { l: "⏰ Jam Operasional", v: "Kami buka pukul 09.00 hingga 20.00." },
    { l: "📍 Lokasi",          v: "Kami berlokasi di kantor kami." },
    { l: "📞 Panggilan Balik", v: "Anda bisa menghubungi kami untuk info lebih lanjut." },
  ];
  const commonPayment = [
    { l: "🟠 OVO",           v: "OVO: (Nomor Anda di sini)" },
    { l: "🟢 GoPay",         v: "GOPAY: (Nomor Anda di sini)" },
    { l: "🏦 Transfer Bank", v: "TRANSFER BANK: (Nomor rekening Anda di sini)" },
  ];

  switch (type) {
    case "travel_packages":
      return {
        descLabel: "2. Ceritakan tentang biro perjalanan Anda ✈️",
        descPills: [
          { l: "✈️ Biro Umrah",          v: "Kami adalah biro perjalanan umrah resmi terdaftar Kemenag." },
          { l: "🕌 Biro Haji Plus",       v: "Kami menyelenggarakan perjalanan haji plus dan haji khusus." },
          { l: "🌍 Paket Wisata Religi",  v: "Kami menawarkan wisata religi ke Tanah Suci dan destinasi lainnya." },
          { l: "🏆 Pengalaman 10+ Tahun", v: "Berpengalaman lebih dari 10 tahun melayani jamaah ke Tanah Suci." },
        ],
        faqPills: [
          { l: "🪪 Izin Kemenag",     v: "Kami terdaftar resmi di Kementerian Agama RI." },
          { l: "✈️ Maskapai",         v: "Kami menggunakan Garuda Indonesia / Saudi Airlines." },
          { l: "🏨 Hotel Bintang 5",  v: "Menginap di hotel bintang 5 dekat Masjidil Haram dan Nabawi." },
          { l: "👨‍👩‍👧 Kuota Terbatas",  v: "Pendaftaran terbatas, segera konfirmasi tempat Anda." },
          { l: "🩺 Meningitis",       v: "Vaksin meningitis wajib sebelum keberangkatan." },
          { l: "📅 Keberangkatan",    v: "Keberangkatan tersedia setiap bulan. Hubungi kami untuk jadwal terkini." },
          ...commonFaq,
        ],
        paymentPills: [
          { l: "🏦 Transfer BCA",       v: "TRANSFER: BCA No. (rekening Anda) a.n. (nama perusahaan)" },
          { l: "🏦 Transfer Mandiri",   v: "TRANSFER: Mandiri No. (rekening Anda) a.n. (nama perusahaan)" },
          { l: "🏦 Transfer BRI",       v: "TRANSFER: BRI No. (rekening Anda) a.n. (nama perusahaan)" },
          { l: "💰 DP 25%",             v: "DP awal: 25% dari harga paket untuk konfirmasi tempat." },
          { l: "📅 Cicilan 3x",         v: "Pembayaran bisa dicicil 3x hingga sebelum keberangkatan." },
        ],
        showPayment: false,
        catalogLabel: "paket perjalanan",
        showCod: false,
        extraSections: [
          {
            label: "5. Dokumen apa saja yang dibutuhkan calon jamaah? 📎",
            key: "document_checklist",
            pills: [
              { l: "🛂 Paspor",           v: "• Paspor (berlaku min. 6 bulan dari keberangkatan, min. 3 halaman kosong)" },
              { l: "🪪 KTP",              v: "• KTP asli (fotokopi juga diperlukan)" },
              { l: "🏥 BPJS",             v: "• Kartu BPJS Kesehatan aktif" },
              { l: "👨‍👩‍👧 Kartu Keluarga",   v: "• Kartu Keluarga (fotokopi)" },
              { l: "💉 Vaksin Meningitis", v: "• Sertifikat vaksin meningitis dari klinik resmi" },
              { l: "📸 Foto",             v: "• Foto 3x4 latar putih (6 lembar), 4x6 latar merah (6 lembar)" },
              { l: "📋 Buku Nikah",       v: "• Buku nikah / akta lahir untuk jamaah non-mahram wanita" },
            ],
            placeholder: "Daftarkan semua dokumen yang wajib disiapkan calon jamaah…",
          },
          {
            label: "6. Panduan DP dan pembayaran untuk jamaah 💰",
            key: "dp_instructions",
            pills: [
              { l: "💰 DP Konfirmasi Tempat",  v: "DP Rp5.000.000 untuk konfirmasi tempat. Kirim bukti transfer ke WhatsApp ini." },
              { l: "📅 Pelunasan 1 Bulan",     v: "Pelunasan paling lambat 1 bulan sebelum keberangkatan." },
              { l: "❌ DP Tidak Dikembalikan", v: "Uang muka tidak dapat dikembalikan jika pembatalan dari jamaah." },
              { l: "🔄 Pindah Jadwal",         v: "Pindah jadwal diperbolehkan maksimal 1 kali tanpa biaya tambahan." },
            ],
            placeholder: "Jelaskan ketentuan DP, cicilan, dan pelunasan…",
          },
        ],
      };

    case "products_seller":
      return {
        descLabel: "2. Apa yang Anda jual? 🛍️",
        descPills: [
          { l: "👗 Pakaian/Sepatu",   v: "Saya menjual pakaian dan sepatu trendi." },
          { l: "📱 Ponsel",           v: "Saya menjual ponsel dan aksesori." },
          { l: "🍱 Makanan",          v: "Saya menjual makanan siap saji." },
          { l: "💄 Kecantikan",       v: "Saya menjual produk kosmetik dan parfum." },
          { l: "🪑 Furnitur/Rumah",   v: "Saya menjual perlengkapan dan dekorasi rumah." },
          { l: "🚗 Suku Cadang",      v: "Saya menjual suku cadang dan aksesori kendaraan." },
        ],
        faqPills: [...commonFaq,
          { l: "🚚 Ongkir Rp10.000", v: "Ongkos kirim Rp10.000 di dalam kota." },
          { l: "❌ Tidak Berhutang",  v: "Maaf, kami tidak melayani pembelian secara kredit." },
        ],
        paymentPills: [...commonPayment, { l: "🤝 Bayar di Tempat", v: "BAYAR DI TEMPAT: Diterima." }, { l: "💵 Tunai", v: "TUNAI: Diterima." }],
        showPayment: true, catalogLabel: "produk", showCod: true,
      };

    case "fnb":
      return {
        descLabel: "2. Apa yang Anda tawarkan? 🍽️",
        descPills: [
          { l: "🍛 Restoran",    v: "Saya adalah restoran yang menyajikan makanan panas." },
          { l: "☕ Kafe/Pastri", v: "Saya adalah kafe dengan minuman dan kue." },
          { l: "🥡 Bawa Pulang", v: "Saya menyiapkan makanan untuk dibawa pulang dan dikirim." },
          { l: "🎂 Katering",   v: "Saya adalah katering untuk acara dan upacara." },
        ],
        faqPills: [...commonFaq, { l: "🚚 Pesan Antar", v: "Pesan antar tersedia. Minimum Rp20.000." }],
        paymentPills: [...commonPayment, { l: "🤝 Bayar di Tempat", v: "BAYAR DI TEMPAT: Diterima." }, { l: "💵 Tunai", v: "TUNAI: Diterima." }],
        showPayment: true, catalogLabel: "menu makanan", showCod: true,
      };

    case "transport":
      return {
        descLabel: "2. Rute apa yang Anda tawarkan? 🚌",
        descPills: [
          { l: "🚌 Bus Antar Kota",  v: "Perusahaan transportasi bus antar kota." },
          { l: "🚐 Minibus",         v: "Layanan minibus untuk perjalanan dan transfer." },
          { l: "✈️ Agen Perjalanan", v: "Agen perjalanan, tiket, dan transfer bandara." },
        ],
        faqPills: [
          { l: "📍 Terminal", v: "Keberangkatan dari Terminal Bus Pusat." },
          { l: "🧳 Bagasi",   v: "Bagasi kabin termasuk. Kargo: Rp5.000/kg." },
          { l: "⏰ Jadwal",   v: "Keberangkatan harian pukul 07.00, 10.00, 14.00, 18.00." },
        ],
        paymentPills: [...commonPayment, { l: "💳 Bayar di Loket", v: "BAYAR DI LOKET: Diterima pada hari keberangkatan." }],
        showPayment: true, catalogLabel: "rute", showCod: true,
      };

    case "health":
      return {
        descLabel: "2. Layanan kesehatan apa yang Anda tawarkan? 🏥",
        descPills: [
          { l: "🩺 Klinik Umum", v: "Klinik umum, konsultasi medis." },
          { l: "💊 Apotek",      v: "Apotek, obat-obatan dan produk kesehatan." },
          { l: "🦷 Dokter Gigi", v: "Klinik gigi, perawatan dan bedah gigi." },
        ],
        faqPills: [...commonFaq,
          { l: "🚨 UGD",      v: "UGD tersedia 24 jam sehari, 7 hari seminggu." },
          { l: "💳 Asuransi", v: "Kami menerima BPJS dan asuransi swasta utama." },
        ],
        paymentPills: [...commonPayment, { l: "🏥 BPJS", v: "ASURANSI: BPJS Kesehatan diterima." }],
        showPayment: false, catalogLabel: "layanan medis", showCod: false,
      };

    case "education":
      return {
        descLabel: "2. Kursus atau pelatihan apa yang Anda tawarkan? 📚",
        descPills: [
          { l: "💻 Pelatihan Kerja", v: "Pelatihan profesional: IT, akuntansi, bahasa." },
          { l: "📖 Les Privat",      v: "Les privat di rumah, semua mata pelajaran." },
          { l: "🌍 Bahasa",          v: "Kursus bahasa: Inggris, Mandarin, Arab, Jepang." },
        ],
        faqPills: [...commonFaq,
          { l: "📅 Tahun Ajaran", v: "Tahun ajaran baru dimulai bulan Juli." },
          { l: "📝 Pendaftaran",  v: "Pendaftaran dibuka. Bawa akta lahir dan foto." },
        ],
        paymentPills: [...commonPayment, { l: "📅 Bayar Bulanan", v: "PEMBAYARAN BULANAN: SPP dibayar setiap bulan." }],
        showPayment: true, catalogLabel: "kursus dan pelatihan", showCod: true,
      };

    case "real_estate":
      return {
        descLabel: "2. Properti apa yang Anda tawarkan? 🏠",
        descPills: [
          { l: "🏠 Sewa Rumah",  v: "Sewa rumah dan apartemen." },
          { l: "🌳 Jual Tanah",  v: "Jual tanah siap bangun dan non-kavling." },
          { l: "🏗️ Jual Gedung", v: "Jual gedung, rumah, dan apartemen." },
        ],
        faqPills: [...commonFaq, { l: "🔍 Survei Gratis", v: "Survei gratis tanpa kewajiban." }],
        paymentPills: [...commonPayment, { l: "📅 Sewa Bulanan", v: "SEWA: Pembayaran bulanan di muka." }],
        showPayment: false, catalogLabel: "properti", showCod: false,
      };

    case "events":
      return {
        descLabel: "2. Layanan acara apa yang Anda tawarkan? 🎉",
        descPills: [
          { l: "🎵 DJ / Sound System", v: "DJ profesional, sound system dan pencahayaan acara." },
          { l: "📸 Foto / Video",      v: "Fotografi dan videografi untuk pernikahan dan acara." },
          { l: "🎪 Organizer Lengkap", v: "Penyelenggaraan acara lengkap siap pakai." },
        ],
        faqPills: [...commonFaq, { l: "💰 DP", v: "DP 50% diperlukan untuk mengkonfirmasi reservasi." }],
        paymentPills: [...commonPayment, { l: "💰 DP 50%", v: "DP: 50% saat reservasi, pelunasan pada hari H." }],
        showPayment: true, catalogLabel: "layanan", showCod: false,
      };

    case "service_information":
      return {
        descLabel: "2. Layanan apa yang Anda tawarkan? 🛠️",
        descPills: [
          { l: "✂️ Salon/Kecantikan", v: "Saya adalah penata rambut dan menawarkan layanan kecantikan." },
          { l: "🔧 Servis",           v: "Saya memperbaiki ponsel, elektronik, dan perangkat." },
          { l: "📚 Les Privat",       v: "Saya memberikan les privat di rumah." },
        ],
        faqPills: [...commonFaq, { l: "📅 Janji Temu", v: "Hanya dengan janji. Hubungi kami untuk reservasi." }],
        paymentPills: [...commonPayment, { l: "🤝 Bayar di Tempat", v: "BAYAR DI TEMPAT: Diterima." }],
        showPayment: true, catalogLabel: "layanan", showCod: true,
      };

    default:
      return {
        descLabel: "2. Apa yang dilakukan organisasi Anda?",
        descPills: [{ l: "ℹ️ Informasi", v: "Saya memberikan informasi tentang layanan saya." }],
        faqPills: commonFaq, paymentPills: commonPayment,
        showPayment: false, catalogLabel: "layanan", showCod: false,
      };
  }
}

// ── AI Settings Form ──────────────────────────────────────────────────────────
function AiSettingsForm({
  business, aiForm, setAiForm, onSave, saving,
}: {
  business: Business;
  aiForm: any;
  setAiForm: (f: any) => void;
  onSave: (e: React.FormEvent) => void;
  saving: boolean;
}) {
  const type     = business.business_type;
  const config   = getTypeConfig(type);
  const isTravel = type === "travel_packages";

  const inputStyle: React.CSSProperties = {
    width: "100%", padding: 16, borderRadius: 16,
    border: "2px solid #F3F4F6", fontFamily: "inherit",
    fontSize: 15, minHeight: 100, outline: "none",
    resize: "vertical" as const, boxSizing: "border-box",
  };

  const TYPE_LABELS: Record<string, string> = {
    products_seller:     "🛒 Toko",
    fnb:                 "🍽️ Restoran",
    transport:           "🚌 Transportasi",
    health:              "🏥 Kesehatan",
    education:           "📚 Pendidikan",
    real_estate:         "🏠 Properti",
    events:              "🎉 Acara",
    service_information: "✂️ Layanan",
    travel_packages:     "✈️ Haji & Umrah",
    custom:              "🤖 Bot Info",
  };

  return (
    <form onSubmit={onSave}>
      <Card>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 }}>
          <SectionTitle icon="🤖" title="Pengaturan Asisten" />
          <span style={{
            background: isTravel ? "#EDE9FE" : "#F0FDF4",
            color: isTravel ? "#6D28D9" : "#1B4332",
            border: `1px solid ${isTravel ? "#DDD6FE" : "#BBF7D0"}`,
            borderRadius: 100, padding: "4px 12px", fontSize: 12, fontWeight: 700,
          }}>
            {TYPE_LABELS[type] || type}
          </span>
        </div>

        {isTravel && (
          <div style={{ background: "#EDE9FE", border: "1px solid #DDD6FE", borderRadius: 14, padding: "14px 18px", marginBottom: 28 }}>
            <p style={{ fontSize: 13, color: "#6D28D9", fontWeight: 700, margin: "0 0 4px" }}>🕌 Mode Haji & Umrah Aktif</p>
            <p style={{ fontSize: 12, color: "#7C3AED", margin: 0, lineHeight: 1.6 }}>
              Bot akan menjalankan alur pendaftaran lengkap: konsultasi paket → pengumpulan data jamaah →
              pengumpulan dokumen (paspor, KTP, BPJS) → konfirmasi DP → verifikasi agen.
              COD tidak tersedia — semua pembayaran via transfer bank.
            </p>
          </div>
        )}

        <div style={{ marginBottom: 32 }}>
          <label style={{ display: "block", fontWeight: 800, color: "#1B4332", marginBottom: 8, fontSize: 16 }}>
            1. Bagaimana AI harus berbicara kepada {isTravel ? "jamaah" : "pelanggan"} Anda?
          </label>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(130px,1fr))", gap: 10 }}>
            {TONE_OPTIONS.map(tone => (
              <div key={tone.id} onClick={() => setAiForm({ ...aiForm, ai_tone: tone.id })} style={{
                padding: "14px 12px", borderRadius: 18, border: "2px solid",
                borderColor: aiForm.ai_tone === tone.id ? "#D4AF37" : "#F3F4F6",
                background: aiForm.ai_tone === tone.id ? "#FFFCF5" : "white",
                cursor: "pointer", textAlign: "center",
                transform: aiForm.ai_tone === tone.id ? "translateY(-2px)" : "none", transition: "all 0.2s",
              }}>
                <span style={{ fontSize: 28, display: "block" }}>{tone.emoji}</span>
                <span style={{ fontWeight: 800, display: "block", fontSize: 13, marginTop: 4 }}>{tone.title}</span>
                <span style={{ fontSize: 11, color: "#6B7280" }}>{tone.desc}</span>
              </div>
            ))}
          </div>
        </div>

        <div style={{ marginBottom: 32 }}>
          <label style={{ display: "block", fontWeight: 800, color: "#1B4332", marginBottom: 6, fontSize: 16 }}>{config.descLabel}</label>
          <p style={{ fontSize: 13, color: "#6B7280", marginBottom: 12 }}>Klik untuk menambahkan dengan cepat:</p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
            {config.descPills.map(ex => <Pill key={ex.l} label={ex.l} onClick={() => setAiForm({ ...aiForm, description: appendText(aiForm.description, ex.v) })} />)}
          </div>
          <textarea style={inputStyle} value={aiForm.description} onChange={e => setAiForm({ ...aiForm, description: e.target.value })} placeholder={`Deskripsikan ${config.catalogLabel} Anda di sini…`} />
        </div>

        <div style={{ marginBottom: 32 }}>
          <label style={{ display: "block", fontWeight: 800, color: "#1B4332", marginBottom: 6, fontSize: 16 }}>
            3. Pertanyaan umum dari {isTravel ? "calon jamaah" : "pelanggan"} Anda ❓
          </label>
          <p style={{ fontSize: 13, color: "#6B7280", marginBottom: 12 }}>Klik untuk menambahkan jawaban tipikal:</p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
            {config.faqPills.map(ex => <Pill key={ex.l} label={`+ ${ex.l}`} onClick={() => setAiForm({ ...aiForm, faq: appendText(aiForm.faq, ex.v) })} />)}
          </div>
          <textarea style={inputStyle} value={aiForm.faq} onChange={e => setAiForm({ ...aiForm, faq: e.target.value })} placeholder="Contoh: Jam buka, alamat, syarat, estimasi waktu…" />
        </div>

        {config.showPayment && business.business_type !== 'health' && business.business_type !== 'travel_packages' && (
          <div style={{ marginBottom: 32 }}>
            <label style={{ display: "block", fontWeight: 800, color: "#1B4332", marginBottom: 6, fontSize: 16 }}>
              4. Bagaimana {isTravel ? "jamaah" : "pelanggan"} bisa membayar? 💰
            </label>
            <p style={{ fontSize: 13, color: "#6B7280", marginBottom: 12 }}>Klik metode pembayaran Anda:</p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
              {config.paymentPills.map(ex => <Pill key={ex.l} label={ex.l} onClick={() => setAiForm({ ...aiForm, payment_instructions: appendText(aiForm.payment_instructions, ex.v) })} />)}
            </div>
            <textarea
              style={{ ...inputStyle, minHeight: 130, border: "3px solid #D4AF37", background: "#FFFCF5", fontWeight: 700, fontSize: 15 }}
              value={aiForm.payment_instructions}
              onChange={e => setAiForm({ ...aiForm, payment_instructions: e.target.value })}
              placeholder={isTravel ? "Rekening tujuan transfer, ketentuan DP…" : "Contoh: OVO di 0812-3456-7890"}
            />
            {config.showCod && (
              <div style={{ marginTop: 20 }}>
                <p style={{ fontSize: 13, fontWeight: 800, color: "#1B4332", marginBottom: 10 }}>Opsi Pembayaran Saat Bertemu (COD)</p>
                <Toggle
                  checked={aiForm.accept_cod}
                  onChange={(v) => setAiForm({ ...aiForm, accept_cod: v })}
                  label="Terima COD (Bayar di Tempat)"
                  desc={aiForm.accept_cod ? "✅ AI akan menawarkan COD sebagai opsi." : "AI hanya menerima transfer. Pelanggan wajib kirim bukti bayar."}
                />
                {aiForm.accept_cod && (
                  <div style={{ marginTop: 12, padding: "12px 16px", background: "#FFFBEB", border: "1px solid #FDE68A", borderRadius: 12 }}>
                    <p style={{ fontSize: 12, color: "#92400E", margin: 0, lineHeight: 1.6 }}>
                      ⚠️ Dengan COD aktif, AI akan mengkonfirmasi booking tanpa meminta bukti pembayaran.
                    </p>
                  </div>
                )}
              </div>
            )}
            {isTravel && (
              <div style={{ marginTop: 16, padding: "12px 16px", background: "#EDE9FE", border: "1px solid #DDD6FE", borderRadius: 12 }}>
                <p style={{ fontSize: 12, color: "#6D28D9", margin: 0, lineHeight: 1.6, fontWeight: 600 }}>
                  🔒 Untuk paket haji/umrah, COD tidak tersedia. Semua pembayaran harus via transfer bank
                  dan jamaah wajib mengirim bukti transfer sebelum tempat dikonfirmasi.
                </p>
              </div>
            )}
          </div>
        )}

        {isTravel && config.extraSections?.map((section) => (
          <div key={section.key} style={{ marginBottom: 32 }}>
            <label style={{ display: "block", fontWeight: 800, color: "#1B4332", marginBottom: 6, fontSize: 16 }}>{section.label}</label>
            <p style={{ fontSize: 13, color: "#6B7280", marginBottom: 12 }}>Klik untuk menambahkan:</p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
              {section.pills.map(ex => <Pill key={ex.l} label={`+ ${ex.l}`} onClick={() => setAiForm({ ...aiForm, [section.key]: appendText(aiForm[section.key] || "", ex.v) })} />)}
            </div>
            <textarea
              style={{
                ...inputStyle,
                minHeight: section.key === "document_checklist" ? 160 : 120,
                border: section.key === "dp_instructions" ? "3px solid #D4AF37" : "2px solid #DDD6FE",
                background: section.key === "dp_instructions" ? "#FFFCF5" : "#F5F3FF",
              }}
              value={aiForm[section.key] || ""}
              onChange={e => setAiForm({ ...aiForm, [section.key]: e.target.value })}
              placeholder={section.placeholder}
            />
          </div>
        ))}

        <button type="submit" disabled={saving} style={{
          width: "100%", background: "#1B4332", color: "white",
          padding: 20, borderRadius: 100, border: "none",
          fontWeight: 900, cursor: saving ? "not-allowed" : "pointer",
          fontSize: 17, boxShadow: "0 8px 20px rgba(27,67,50,0.2)", opacity: saving ? 0.7 : 1,
        }}>
          {saving ? "Menyimpan…" : "💾 Simpan Semua"}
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
      toast.success("✅ Pengaturan berhasil disimpan!");
    } catch { toast.error("Gagal menyimpan"); }
    finally { setSaving(false); }
  };

  if (!business) return null;

  return (
    <div style={{ maxWidth: 860, margin: "0 auto" }}>
      <SubscriptionCard />
      <WhatsAppSection business={business} onReload={loadBusiness} />
      {APPOINTMENT_BUSINESS_TYPES.has(business.business_type) && (
        <RemindersCard business={business} onSaved={loadBusiness} />
      )}
      {PAYMENT_CHOICE_BUSINESS_TYPES.has(business.business_type) &&
        business.payment_in_chat_overridable && (
        <PaymentInChatCard business={business} onSaved={loadBusiness} />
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