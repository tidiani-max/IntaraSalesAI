"use client";
import { useEffect, useState, useRef } from "react";
import { authApi } from "@/lib/api";
import { Business, BusinessType } from "@/types";
import toast from "react-hot-toast";

const TONE_OPTIONS = [
  { id: "professional", emoji: "👔", title: "Formal",    desc: "Sopan dan profesional" },
  { id: "friendly",     emoji: "😊", title: "Ramah",     desc: "Seperti teman" },
  { id: "persuasive",   emoji: "💰", title: "Penjual",    desc: "Mendorong pembelian" },
  { id: "bambara_mixed",emoji: "🇮🇩", title: "Gaya Indo", desc: "Bahasa santai campur" },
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

// ── Bagian koneksi WhatsApp ───────────────────────────────────────────────────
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

  const closeWs = () => {
    if (wsRef.current) { wsRef.current.close(); wsRef.current = null; }
  };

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
          if (data.state === "open") { setPhase("connected"); setQrCode(null); toast.success("✅ WhatsApp berhasil terhubung!"); onReload(); closeWs(); return; }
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
          <p style={{ fontSize: 13, color: "#6B7280", marginTop: 6 }}>Ini membutuhkan beberapa detik.</p>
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

// ── Konfigurasi per tipe ──────────────────────────────────────────────────────

interface TypeConfig {
  descLabel: string;
  descPills: { l: string; v: string }[];
  faqPills:  { l: string; v: string }[];
  paymentPills: { l: string; v: string }[];
  showPayment: boolean;
  catalogLabel: string;
}

function getTypeConfig(type: BusinessType): TypeConfig {
  const commonFaq = [
    { l: "⏰ Jam Operasional", v: "Kami buka pukul 09.00 hingga 20.00." },
    { l: "📍 Lokasi",          v: "Kami berlokasi di Pasar Besar." },
    { l: "📞 Panggilan Balik", v: "Anda bisa menghubungi kami untuk info lebih lanjut." },
  ];
  const commonPayment = [
    { l: "🟠 OVO",           v: "OVO: (Nomor Anda di sini)" },
    { l: "🟢 GoPay",         v: "GOPAY: (Nomor Anda di sini)" },
    { l: "💵 Tunai",         v: "TUNAI: Diterima." },
    { l: "🏦 Transfer Bank", v: "TRANSFER BANK: (Nomor rekening Anda di sini)" },
  ];

  switch (type) {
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
        faqPills: [
          ...commonFaq,
          { l: "🚚 Ongkir Rp10.000",  v: "Ongkos kirim Rp10.000 di dalam kota." },
          { l: "❌ Tidak Berhutang",  v: "Maaf, kami tidak melayani pembelian secara kredit." },
        ],
        paymentPills: [
          ...commonPayment,
          { l: "🤝 Bayar di Tempat", v: "BAYAR DI TEMPAT: Diterima." },
        ],
        showPayment: true,
        catalogLabel: "produk",
      };

    case "fnb":
      return {
        descLabel: "2. Apa yang Anda tawarkan? 🍽️",
        descPills: [
          { l: "🍛 Restoran",        v: "Saya adalah restoran yang menyajikan makanan panas." },
          { l: "☕ Kafe/Pastri",     v: "Saya adalah kafe dengan minuman dan kue." },
          { l: "🥡 Bawa Pulang",     v: "Saya menyiapkan makanan untuk dibawa pulang dan dikirim." },
          { l: "🎂 Katering",        v: "Saya adalah katering untuk acara dan upacara." },
          { l: "🍕 Makanan Cepat",   v: "Saya menjual sandwich, pizza, dan makanan cepat saji." },
        ],
        faqPills: [
          ...commonFaq,
          { l: "🚚 Pesan Antar",     v: "Pesan antar tersedia. Minimum Rp20.000." },
          { l: "⏰ Jam Dapur",       v: "Dapur buka pukul 11.00 hingga 22.00." },
        ],
        paymentPills: [
          ...commonPayment,
          { l: "🤝 Bayar di Tempat", v: "BAYAR DI TEMPAT: Diterima." },
        ],
        showPayment: true,
        catalogLabel: "menu makanan",
      };

    case "transport":
      return {
        descLabel: "2. Rute apa yang Anda tawarkan? 🚌",
        descPills: [
          { l: "🚌 Bus Antar Kota",   v: "Perusahaan transportasi bus antar kota." },
          { l: "🚐 Minibus",          v: "Layanan minibus untuk perjalanan dan transfer." },
          { l: "🛺 Ojek",             v: "Layanan ojek cepat dalam kota." },
          { l: "✈️ Agen Perjalanan",  v: "Agen perjalanan, tiket, dan transfer bandara." },
          { l: "🚗 Sewa Mobil",       v: "Sewa kendaraan dengan atau tanpa sopir." },
        ],
        faqPills: [
          { l: "📍 Terminal",         v: "Keberangkatan dari Terminal Bus Pusat." },
          { l: "🧳 Bagasi",           v: "Bagasi kabin termasuk. Kargo: Rp5.000/kg." },
          { l: "⏰ Jadwal",           v: "Keberangkatan harian pukul 07.00, 10.00, 14.00, 18.00." },
          { l: "📞 Reservasi",        v: "Pesan via WhatsApp atau langsung di loket." },
          { l: "🔄 Pengembalian",     v: "Pembatalan bisa dilakukan 24 jam sebelum berangkat." },
        ],
        paymentPills: [
          ...commonPayment,
          { l: "💳 Bayar di Loket",  v: "BAYAR DI LOKET: Diterima pada hari keberangkatan." },
        ],
        showPayment: true,
        catalogLabel: "rute",
      };

    case "health":
      return {
        descLabel: "2. Layanan kesehatan apa yang Anda tawarkan? 🏥",
        descPills: [
          { l: "🩺 Klinik Umum",      v: "Klinik umum, konsultasi medis." },
          { l: "💊 Apotek",           v: "Apotek, obat-obatan dan produk kesehatan." },
          { l: "🔬 Laboratorium",     v: "Laboratorium analisis medis dan pemeriksaan." },
          { l: "👁️ Oftalmologi",      v: "Klinik mata, kacamata dan pemeriksaan." },
          { l: "🦷 Dokter Gigi",      v: "Klinik gigi, perawatan dan bedah gigi." },
          { l: "🤱 Kebidanan",        v: "Kebidanan, pemantauan kehamilan dan persalinan." },
        ],
        faqPills: [
          ...commonFaq,
          { l: "🚨 UGD",              v: "UGD tersedia 24 jam sehari, 7 hari seminggu." },
          { l: "📋 Dokumen",          v: "Bawa kartu kesehatan dan KTP Anda." },
          { l: "💳 Asuransi",         v: "Kami menerima BPJS dan asuransi swasta utama." },
        ],
        paymentPills: [
          ...commonPayment,
          { l: "🏥 BPJS",            v: "ASURANSI: BPJS Kesehatan diterima." },
        ],
        showPayment: true,
        catalogLabel: "layanan medis",
      };

    case "education":
      return {
        descLabel: "2. Kursus atau pelatihan apa yang Anda tawarkan? 📚",
        descPills: [
          { l: "🏫 Sekolah Dasar",    v: "Sekolah dasar, kelas 1 hingga 6." },
          { l: "🏛️ SMA",             v: "SMA pendidikan umum dan kejuruan." },
          { l: "🎓 Universitas",      v: "Universitas, program sarjana dan diploma." },
          { l: "💻 Pelatihan Kerja",  v: "Pelatihan profesional: IT, akuntansi, bahasa." },
          { l: "📖 Les Privat",       v: "Les privat di rumah, semua mata pelajaran." },
          { l: "🌍 Bahasa",           v: "Kursus bahasa: Inggris, Mandarin, Arab, Jepang." },
        ],
        faqPills: [
          ...commonFaq,
          { l: "📅 Tahun Ajaran",     v: "Tahun ajaran baru dimulai bulan Juli." },
          { l: "📝 Pendaftaran",      v: "Pendaftaran dibuka. Bawa akta lahir dan foto." },
          { l: "🏆 Hasil Ujian",      v: "Hasil ujian diumumkan di papan pengumuman dan WhatsApp." },
        ],
        paymentPills: [
          ...commonPayment,
          { l: "📅 Bayar Bulanan",    v: "PEMBAYARAN BULANAN: SPP dibayar setiap bulan." },
          { l: "🎓 Beasiswa",         v: "Beasiswa parsial tersedia atas permintaan." },
        ],
        showPayment: true,
        catalogLabel: "kursus dan pelatihan",
      };

    case "real_estate":
      return {
        descLabel: "2. Properti apa yang Anda tawarkan? 🏠",
        descPills: [
          { l: "🏠 Sewa Rumah",       v: "Sewa rumah dan apartemen." },
          { l: "🏢 Sewa Kantor",      v: "Sewa kantor dan ruang komersial." },
          { l: "🌳 Jual Tanah",       v: "Jual tanah siap bangun dan non-kavling." },
          { l: "🏗️ Jual Gedung",     v: "Jual gedung, rumah, dan apartemen." },
          { l: "🔑 Manajemen Sewa",   v: "Manajemen sewa dan layanan properti." },
        ],
        faqPills: [
          ...commonFaq,
          { l: "📄 Dokumen",          v: "KTP dan slip gaji diperlukan." },
          { l: "🤝 Komisi Agen",      v: "Komisi agen: 1 bulan sewa untuk kontrak sewa." },
          { l: "🔍 Survei Gratis",    v: "Survei gratis tanpa kewajiban." },
        ],
        paymentPills: [
          ...commonPayment,
          { l: "📅 Sewa Bulanan",     v: "SEWA: Pembayaran bulanan di muka." },
          { l: "🔐 Deposit",          v: "DEPOSIT: 2 bulan sewa, dikembalikan saat keluar." },
        ],
        showPayment: false,
        catalogLabel: "properti",
      };

    case "events":
      return {
        descLabel: "2. Layanan acara apa yang Anda tawarkan? 🎉",
        descPills: [
          { l: "🎵 DJ / Sound System", v: "DJ profesional, sound system dan pencahayaan acara." },
          { l: "📸 Foto / Video",      v: "Fotografi dan videografi untuk pernikahan dan acara." },
          { l: "💐 Dekorasi",          v: "Dekorasi bunga dan tematik untuk semua acara." },
          { l: "🍽️ Katering Acara",   v: "Katering untuk pernikahan, akikah, dan upacara." },
          { l: "🎪 Organizer Lengkap", v: "Penyelenggaraan acara lengkap siap pakai." },
          { l: "🎤 MC / Hiburan",     v: "Hiburan, MC, dan pembawa acara." },
        ],
        faqPills: [
          ...commonFaq,
          { l: "📅 Reservasi",        v: "Reservasi minimal 2 minggu sebelumnya." },
          { l: "💰 DP",               v: "DP 50% diperlukan untuk mengkonfirmasi reservasi." },
          { l: "🔄 Pembatalan",       v: "Pembatalan: DP tidak dikembalikan dalam 7 hari." },
        ],
        paymentPills: [
          ...commonPayment,
          { l: "💰 DP 50%",           v: "DP: 50% saat reservasi, pelunasan pada hari H." },
        ],
        showPayment: true,
        catalogLabel: "layanan",
      };

    case "service_information":
      return {
        descLabel: "2. Layanan apa yang Anda tawarkan? 🛠️",
        descPills: [
          { l: "✂️ Salon/Kecantikan", v: "Saya adalah penata rambut dan menawarkan layanan kecantikan." },
          { l: "👗 Jahit/Permak",     v: "Saya melayani jahit dan permak pakaian." },
          { l: "🔧 Servis",           v: "Saya memperbaiki ponsel, elektronik, dan perangkat." },
          { l: "🩺 Konsultasi",       v: "Saya menawarkan konsultasi medis atau kesehatan." },
          { l: "🏋️ Olahraga/Coaching",v: "Saya menawarkan sesi olahraga dan pelatihan." },
          { l: "📚 Les Privat",       v: "Saya memberikan les privat di rumah." },
        ],
        faqPills: [
          ...commonFaq,
          { l: "📅 Janji Temu",       v: "Hanya dengan janji. Hubungi kami untuk reservasi." },
          { l: "⏱️ Durasi Sesi",      v: "Durasi sesi sekitar 1 jam." },
        ],
        paymentPills: commonPayment,
        showPayment: false,
        catalogLabel: "layanan",
      };

    default:
      return {
        descLabel: "2. Apa yang dilakukan organisasi Anda?",
        descPills: [
          { l: "ℹ️ Informasi",   v: "Saya memberikan informasi tentang layanan saya." },
          { l: "🏢 Perusahaan",  v: "Saya adalah perusahaan yang menjawab pertanyaan pelanggan." },
          { l: "📋 Organisasi",  v: "Saya adalah organisasi yang menginformasikan publik." },
          { l: "🏛️ Institusi",  v: "Saya adalah institusi publik atau swasta." },
        ],
        faqPills: commonFaq,
        paymentPills: commonPayment,
        showPayment: false,
        catalogLabel: "layanan",
      };
  }
}

// ── Form pengaturan AI ────────────────────────────────────────────────────────
function AiSettingsForm({
  business, aiForm, setAiForm, onSave, saving,
}: {
  business: Business;
  aiForm: { description: string; faq: string; payment_instructions: string; ai_tone: string };
  setAiForm: (f: any) => void;
  onSave: (e: React.FormEvent) => void;
  saving: boolean;
}) {
  const type   = business.business_type;
  const config = getTypeConfig(type);

  const inputStyle: React.CSSProperties = {
    width: "100%", padding: 16, borderRadius: 16,
    border: "2px solid #F3F4F6", fontFamily: "inherit",
    fontSize: 15, minHeight: 100, outline: "none",
    resize: "vertical" as const, boxSizing: "border-box",
  };

  const TYPE_LABELS: Record<BusinessType, string> = {
    products_seller:     "🛒 Toko",
    fnb:                 "🍽️ Restoran",
    transport:           "🚌 Transportasi",
    health:              "🏥 Kesehatan",
    education:           "📚 Pendidikan",
    real_estate:         "🏠 Properti",
    events:              "🎉 Acara",
    service_information: "✂️ Layanan",
    custom:              "🤖 Bot Info",
  };

  return (
    <form onSubmit={onSave}>
      <Card>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 }}>
          <SectionTitle icon="🤖" title="Pengaturan Asisten" />
          <span style={{
            background: "#F0FDF4", color: "#1B4332", border: "1px solid #BBF7D0",
            borderRadius: 100, padding: "4px 12px", fontSize: 12, fontWeight: 700,
          }}>
            {TYPE_LABELS[type] || type}
          </span>
        </div>

        {/* Nada bicara */}
        <div style={{ marginBottom: 32 }}>
          <label style={{ display: "block", fontWeight: 800, color: "#1B4332", marginBottom: 8, fontSize: 16 }}>
            1. Bagaimana AI harus berbicara kepada pelanggan Anda?
          </label>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(130px,1fr))", gap: 10 }}>
            {TONE_OPTIONS.map(tone => (
              <div
                key={tone.id}
                onClick={() => setAiForm({ ...aiForm, ai_tone: tone.id })}
                style={{
                  padding: "14px 12px", borderRadius: 18, border: "2px solid",
                  borderColor: aiForm.ai_tone === tone.id ? "#D4AF37" : "#F3F4F6",
                  background: aiForm.ai_tone === tone.id ? "#FFFCF5" : "white",
                  cursor: "pointer", textAlign: "center",
                  transform: aiForm.ai_tone === tone.id ? "translateY(-2px)" : "none",
                  transition: "all 0.2s",
                }}
              >
                <span style={{ fontSize: 28, display: "block" }}>{tone.emoji}</span>
                <span style={{ fontWeight: 800, display: "block", fontSize: 13, marginTop: 4 }}>{tone.title}</span>
                <span style={{ fontSize: 11, color: "#6B7280" }}>{tone.desc}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Deskripsi */}
        <div style={{ marginBottom: 32 }}>
          <label style={{ display: "block", fontWeight: 800, color: "#1B4332", marginBottom: 6, fontSize: 16 }}>
            {config.descLabel}
          </label>
          <p style={{ fontSize: 13, color: "#6B7280", marginBottom: 12 }}>Klik untuk menambahkan dengan cepat:</p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
            {config.descPills.map(ex => (
              <Pill key={ex.l} label={ex.l} onClick={() => setAiForm({ ...aiForm, description: appendText(aiForm.description, ex.v) })} />
            ))}
          </div>
          <textarea
            style={inputStyle}
            value={aiForm.description}
            onChange={e => setAiForm({ ...aiForm, description: e.target.value })}
            placeholder={`Deskripsikan ${config.catalogLabel} Anda di sini…`}
          />
        </div>

        {/* FAQ */}
        <div style={{ marginBottom: 32 }}>
          <label style={{ display: "block", fontWeight: 800, color: "#1B4332", marginBottom: 6, fontSize: 16 }}>
            3. Pertanyaan umum dari pelanggan Anda ❓
          </label>
          <p style={{ fontSize: 13, color: "#6B7280", marginBottom: 12 }}>Klik untuk menambahkan jawaban tipikal:</p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
            {config.faqPills.map(ex => (
              <Pill key={ex.l} label={`+ ${ex.l}`} onClick={() => setAiForm({ ...aiForm, faq: appendText(aiForm.faq, ex.v) })} />
            ))}
          </div>
          <textarea
            style={inputStyle}
            value={aiForm.faq}
            onChange={e => setAiForm({ ...aiForm, faq: e.target.value })}
            placeholder="Contoh: Jam buka, alamat, syarat, estimasi waktu…"
          />
        </div>

        {/* Pembayaran */}
        {config.showPayment && (
          <div style={{ marginBottom: 32 }}>
            <label style={{ display: "block", fontWeight: 800, color: "#1B4332", marginBottom: 6, fontSize: 16 }}>
              4. Bagaimana pelanggan bisa membayar? 💰
            </label>
            <p style={{ fontSize: 13, color: "#6B7280", marginBottom: 12 }}>Klik metode pembayaran Anda:</p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
              {config.paymentPills.map(ex => (
                <Pill key={ex.l} label={ex.l} onClick={() => setAiForm({ ...aiForm, payment_instructions: appendText(aiForm.payment_instructions, ex.v) })} />
              ))}
            </div>
            <textarea
              style={{ ...inputStyle, minHeight: 130, border: "3px solid #D4AF37", background: "#FFFCF5", fontWeight: 700, fontSize: 15 }}
              value={aiForm.payment_instructions}
              onChange={e => setAiForm({ ...aiForm, payment_instructions: e.target.value })}
              placeholder="Contoh: OVO di 0812-3456-7890"
            />
          </div>
        )}

        <button
          type="submit"
          disabled={saving}
          style={{
            width: "100%", background: "#1B4332", color: "white",
            padding: 20, borderRadius: 100, border: "none",
            fontWeight: 900, cursor: saving ? "not-allowed" : "pointer",
            fontSize: 17, boxShadow: "0 8px 20px rgba(27,67,50,0.2)",
            opacity: saving ? 0.7 : 1,
          }}
        >
          {saving ? "Menyimpan…" : "💾 Simpan Semua"}
        </button>
      </Card>
    </form>
  );
}

// ── Halaman utama ─────────────────────────────────────────────────────────────
export default function SettingsPage() {
  const [business, setBusiness] = useState<Business | null>(null);
  const [aiForm, setAiForm] = useState({
    description: "", faq: "", payment_instructions: "", ai_tone: "professional",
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
      });
    });

  useEffect(() => { loadBusiness(); }, []);

  const handleSaveAI = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await authApi.updateSettings(aiForm);
      toast.success("✅ Pengaturan berhasil disimpan!");
    } catch {
      toast.error("Gagal menyimpan");
    } finally {
      setSaving(false);
    }
  };

  if (!business) return null;

  return (
    <div style={{ maxWidth: 860, margin: "0 auto" }}>
      <WhatsAppSection business={business} onReload={loadBusiness} />
      <AiSettingsForm
        business={business}
        aiForm={aiForm}
        setAiForm={setAiForm}
        onSave={handleSaveAI}
        saving={saving}
      />
    </div>
  );
}