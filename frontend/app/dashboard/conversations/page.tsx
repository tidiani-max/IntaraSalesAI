"use client";
import { useEffect, useState, useRef, ReactNode } from "react";
import { conversationsApi } from "@/lib/api";
import { Conversation, Message } from "@/types";
import toast from "react-hot-toast";
import { usePolling } from "@/hooks/usePolling";
import {
  Eye, Clock, Search, CheckCircle, User, MessageCircle, Package,
  FileText, Paperclip, CreditCard, ScanFace, FileDigit, UserSquare,
  Users, Receipt, CheckSquare, Syringe, File, Plane, XCircle, X,
  Hand, Bot, ChevronRight, Check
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

// ── All states including travel funnel ────────────────────────────────────────
const STATE_LABEL: Record<string, { label: string; icon: ReactNode }> = {
  // Universal
  browsing:              { label: "Melihat katalog",           icon: <Eye size={12} /> },
  awaiting_payment:      { label: "Menunggu pembayaran",       icon: <Clock size={12} /> },
  payment_verification:  { label: "Verifikasi bukti transfer", icon: <Search size={12} /> },
  completed:             { label: "Selesai",                   icon: <CheckCircle size={12} /> },
  human_takeover:        { label: "Bantuan admin",             icon: <Hand size={12} /> },
  // Travel / Hajj & Umrah funnel
  consultation:           { label: "Konsultasi paket",         icon: <MessageCircle size={12} /> },
  package_selected:       { label: "Paket dipilih",            icon: <Package size={12} /> },
  registrant_info:        { label: "Data pendaftar",           icon: <User size={12} /> },
  document_collection:    { label: "Pengumpulan dokumen",      icon: <Paperclip size={12} /> },
  dp_pending:             { label: "Menunggu DP",              icon: <Clock size={12} /> },
  dp_screenshot_received: { label: "Bukti DP diterima",        icon: <Receipt size={12} /> },
  human_verification:     { label: "Verifikasi agen",          icon: <ScanFace size={12} /> },
};

const STATE_COLOR: Record<string, string> = {
  browsing:              C.blue,
  awaiting_payment:      C.orange,
  payment_verification:  C.orange,
  completed:             C.emerald,
  human_takeover:        C.red,
  consultation:          C.purple,
  package_selected:      C.purple,
  registrant_info:       C.blue,
  document_collection:   C.blue,
  dp_pending:            C.orange,
  dp_screenshot_received:C.orange,
  human_verification:    C.red,
};

const DOC_TYPE_LABEL: Record<string, { label: string; icon: ReactNode }> = {
  passport:        { label: "Paspor",            icon: <FileDigit size={14} /> },
  ktp:             { label: "KTP",               icon: <UserSquare size={14} /> },
  bpjs:            { label: "BPJS",              icon: <CreditCard size={14} /> },
  kartu_keluarga:  { label: "Kartu Keluarga",    icon: <Users size={14} /> },
  dp_receipt:      { label: "Bukti DP",          icon: <Receipt size={14} /> },
  full_receipt:    { label: "Bukti Pelunasan",   icon: <CheckSquare size={14} /> },
  vaccination:     { label: "Sertifikat Vaksin", icon: <Syringe size={14} /> },
  other:           { label: "Dokumen Lain",      icon: <File size={14} /> },
};

// ── Collected data panel (travel funnel) ──────────────────────────────────────
function CollectedDataPanel({ raw }: { raw: string | null | undefined }) {
  if (!raw) return null;

  let data: Record<string, any>;
  try {
    const parsed = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
      return null;
    }
    data = parsed;
  } catch {
    return null;
  }

  const FIELD_LABELS: Record<string, { label: string; icon: ReactNode }> = {
    package_name:       { label: "Paket",               icon: <Package size={14} /> },
    registrant_name:    { label: "Nama pendaftar",      icon: <User size={14} /> },
    registrant_phone:   { label: "No. HP",              icon: <MessageCircle size={14} /> },
    registrant_dob:     { label: "Tgl lahir",           icon: <Clock size={14} /> },
    registrant_address: { label: "Alamat",              icon: <FileText size={14} /> },
    num_passengers:     { label: "Jumlah jamaah",       icon: <Users size={14} /> },
    docs_received:      { label: "Dokumen diterima",    icon: <Paperclip size={14} /> },
    docs_required:      { label: "Dokumen dibutuhkan",  icon: <FileText size={14} /> },
    dp_amount:          { label: "Jumlah DP",           icon: <CreditCard size={14} /> },
    dp_confirmed:       { label: "DP dikonfirmasi",     icon: <CheckCircle size={14} /> },
  };

  const HIDDEN_KEYS = ["package_id"];
  const entries = Object.entries(data).filter(
    ([k, v]) => !HIDDEN_KEYS.includes(k) && v !== null && v !== undefined && v !== ""
  );

  if (entries.length === 0) return null;

  const formatValue = (key: string, val: any): string => {
    try {
      if (Array.isArray(val)) {
        if (val.length === 0) return "—";
        return val
          .map((v) => {
            if (typeof v === "string") return DOC_TYPE_LABEL[v]?.label || v;
            return JSON.stringify(v);
          })
          .join(", ");
      }
      if (typeof val === "boolean") return val ? "Ya" : "Tidak";
      if (key === "dp_amount") {
        const num = Number(val);
        return Number.isFinite(num) ? `Rp ${num.toLocaleString("id-ID")}` : String(val);
      }
      if (typeof val === "object" && val !== null) {
        return JSON.stringify(val);
      }
      return String(val);
    } catch {
      return "—";
    }
  };

  return (
    <div style={{
      background: C.purpleLight, border: `1px solid ${C.purpleBorder}`,
      borderRadius: 20, padding: "20px", marginBottom: 16,
    }}>
      <p style={{ fontSize: 12, fontWeight: 800, color: C.purple, textTransform: "uppercase", letterSpacing: "0.05em", margin: "0 0 16px", display: "flex", alignItems: "center", gap: 8 }}>
        <FileText size={16} /> Data Pendaftaran
      </p>
      <div style={{ display: "grid", gap: 12 }}>
        {entries.map(([key, val]) => {
          const config = FIELD_LABELS[key];
          const label = config ? config.label : key;
          const icon = config ? config.icon : <ChevronRight size={14} />;
          return (
            <div key={key} style={{ display: "flex", gap: 12, fontSize: 13, alignItems: "flex-start" }}>
              <span style={{ color: C.purple, fontWeight: 800, minWidth: 160, flexShrink: 0, display: "flex", alignItems: "center", gap: 8 }}>
                {icon} {label}
              </span>
              <span style={{ color: C.text, fontWeight: 600, wordBreak: "break-word", lineHeight: 1.5, marginTop: 1 }}>{formatValue(key, val)}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Documents panel ───────────────────────────────────────────────────────────
function DocumentsPanel({
  documents,
  onVerify,
  onReject,
}: {
  documents: any[];
  onVerify: (docId: string) => void;
  onReject: (docId: string) => void;
}) {
  const [enlarged, setEnlarged] = useState<string | null>(null);

  if (!documents || documents.length === 0) return (
    <div style={{ padding: "40px 20px", background: C.white, borderRadius: 20, textAlign: "center", border: `1px solid ${C.border}` }}>
      <FileText size={32} color={C.muted} style={{ marginBottom: 12, opacity: 0.5 }} />
      <p style={{ fontSize: 14, color: C.muted, margin: 0, fontWeight: 600 }}>Belum ada dokumen yang dikirim.</p>
    </div>
  );

  return (
    <>
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        {documents.map((doc) => {
          const typeConf = DOC_TYPE_LABEL[doc.document_type];
          return (
            <div key={doc.id} style={{
              background: doc.is_verified ? C.emeraldLight : doc.reject_reason ? C.redLight : C.white,
              border: `1px solid ${doc.is_verified ? C.emeraldBorder : doc.reject_reason ? C.redBorder : C.border}`,
              borderRadius: 20, padding: "20px",
              boxShadow: "0 4px 12px rgba(15,23,42,0.03)"
            }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
                <span style={{ fontSize: 14, fontWeight: 800, color: C.text, display: "flex", alignItems: "center", gap: 8 }}>
                  {typeConf ? typeConf.icon : <File size={14} />} {typeConf ? typeConf.label : doc.document_type}
                </span>
                <span style={{
                  fontSize: 11, fontWeight: 800, padding: "4px 12px", borderRadius: 100, display: "inline-flex", alignItems: "center", gap: 6,
                  background: doc.is_verified ? C.emeraldBorder : doc.reject_reason ? C.redBorder : C.orangeLight,
                  color: doc.is_verified ? C.emerald : doc.reject_reason ? C.red : C.orange,
                  border: `1px solid ${doc.is_verified ? "transparent" : doc.reject_reason ? "transparent" : C.orangeBorder}`
                }}>
                  {doc.is_verified ? <><Check size={12} /> Terverifikasi</> : doc.reject_reason ? <><X size={12} /> Ditolak</> : <><Clock size={12} /> Menunggu</>}
                </span>
              </div>

              {/* Thumbnail */}
              {doc.file_url && (
                doc.file_url.startsWith("data:") ? (
                  <div style={{ position: "relative", marginBottom: 16, borderRadius: 12, overflow: "hidden", border: `1px solid ${C.border}`, cursor: "zoom-in", background: C.bg }} onClick={() => setEnlarged(doc.file_url)}>
                    <img
                      src={doc.file_url}
                      alt={doc.document_type}
                      style={{ width: "100%", maxHeight: 160, objectFit: "cover", display: "block" }}
                      onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
                    />
                    <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.02)", transition: "background 0.2s" }} onMouseEnter={e => e.currentTarget.style.background = "rgba(0,0,0,0.1)"} onMouseLeave={e => e.currentTarget.style.background = "rgba(0,0,0,0.02)"} />
                  </div>
                ) : (
                   <a href={doc.file_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      display: "flex", alignItems: "center", gap: 10,
                      padding: "12px 16px", background: C.blueLight, borderRadius: 12,
                      marginBottom: 16, textDecoration: "none",
                      border: `1px solid ${C.blueBorder}`,
                      fontSize: 13, color: C.blue, fontWeight: 800,
                    }}
                  >
                    <Search size={16} /> Buka File Asli
                  </a>
                )
              )}

              {doc.reject_reason && (
                <div style={{ background: C.white, border: `1px solid ${C.redBorder}`, borderRadius: 12, padding: "12px", marginBottom: 16 }}>
                  <p style={{ fontSize: 12, fontWeight: 800, color: C.red, margin: "0 0 4px", display: "flex", alignItems: "center", gap: 6 }}><XCircle size={14} /> Alasan Penolakan</p>
                  <p style={{ fontSize: 13, color: C.text, margin: 0 }}>{doc.reject_reason}</p>
                </div>
              )}
              {doc.notes && (
                <div style={{ background: C.bg, border: `1px solid ${C.border}`, borderRadius: 12, padding: "12px", marginBottom: 16 }}>
                  <p style={{ fontSize: 12, fontWeight: 800, color: C.muted, margin: "0 0 4px", display: "flex", alignItems: "center", gap: 6 }}><FileText size={14} /> Catatan Pelanggan</p>
                  <p style={{ fontSize: 13, color: C.text, margin: 0 }}>{doc.notes}</p>
                </div>
              )}

              <p style={{ fontSize: 11, color: C.muted, marginBottom: 16, fontWeight: 600 }}>
                Diunggah {new Date(doc.created_at).toLocaleString("id-ID")}
                {doc.verified_by && ` · Diverifikasi oleh ${doc.verified_by}`}
              </p>

              {!doc.is_verified && (
                <div style={{ display: "flex", gap: 12 }}>
                  <button
                    onClick={() => onVerify(doc.id)}
                    style={{
                      flex: 1, padding: "12px", borderRadius: 100, border: "none",
                      background: C.emerald, color: C.white, fontWeight: 800,
                      cursor: "pointer", fontSize: 13, fontFamily: "inherit",
                      display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
                      boxShadow: "0 4px 12px rgba(16,185,129,0.2)"
                    }}
                  ><Check size={16} /> Verifikasi</button>
                  <button
                    onClick={() => onReject(doc.id)}
                    style={{
                      flex: 1, padding: "12px", borderRadius: 100, border: `1px solid ${C.redBorder}`,
                      background: C.white, color: C.red, fontWeight: 800,
                      cursor: "pointer", fontSize: 13, fontFamily: "inherit",
                      display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
                    }}
                  ><X size={16} /> Tolak</button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Lightbox */}
      {enlarged && (
        <div
          onClick={() => setEnlarged(null)}
          style={{
            position: "fixed", inset: 0, background: "rgba(15,23,42,0.85)", backdropFilter: "blur(4px)",
            zIndex: 2000, display: "flex", alignItems: "center", justifyContent: "center", padding: 20, animation: "fadeIn 0.2s ease"
          }}
        >
          <img src={enlarged} alt="Dokumen" style={{ maxWidth: "100%", maxHeight: "100%", borderRadius: 16, boxShadow: "0 24px 64px rgba(0,0,0,0.5)", animation: "fadeIn 0.3s ease" }} />
          <button onClick={() => setEnlarged(null)} style={{ position: "absolute", top: 24, right: 24, background: "rgba(255,255,255,0.1)", border: "1px solid rgba(255,255,255,0.2)", borderRadius: "50%", width: 48, height: 48, display: "flex", alignItems: "center", justifyContent: "center", color: C.white, cursor: "pointer", backdropFilter: "blur(4px)" }}><X size={24} /></button>
        </div>
      )}
    </>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────
export default function ConversationsPage() {
  const [conversations, setConversations] = useState<any[]>([]);
  const [selected, setSelected]           = useState<any | null>(null);
  const [loading, setLoading]             = useState(true);
  const [activeTab, setActiveTab]         = useState<"messages" | "documents" | "data">("messages");
  const [rejectDocId, setRejectDocId]     = useState<string | null>(null);
  const [rejectReason, setRejectReason]   = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  const isTravelFunnel = (state: string) =>
    ["consultation","package_selected","registrant_info","document_collection",
     "dp_pending","dp_screenshot_received","human_verification"].includes(state);

  const load = () =>
    conversationsApi.list()
      .then((r) => setConversations(r.data))
      .catch(() => toast.error("Gagal memuat data percakapan"))
      .finally(() => setLoading(false));

  usePolling(load, 8000); // refresh every 8 seconds

  useEffect(() => {
    if (scrollRef.current && activeTab === "messages") {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [selected?.messages, activeTab]);

  const openConv = async (c: any) => {
    try {
      const r = await conversationsApi.get(c.id);
      setSelected(r.data);
      // Auto-switch to data tab for travel funnel conversations
      if (isTravelFunnel(r.data.state)) {
        setActiveTab("data");
      } else {
        setActiveTab("messages");
      }
    } catch {
      toast.error("Tidak dapat membuka percakapan");
    }
  };

  const toggleAI = async () => {
    if (!selected) return;
    try {
      const r = await conversationsApi.toggleTakeover(selected.id);
      setSelected({ ...selected, ai_enabled: r.data.ai_enabled });
      toast.success(r.data.ai_enabled ? "Bot diaktifkan kembali" : "Kendali admin aktif");
    } catch {
      toast.error("Tindakan gagal dilakukan");
    }
  };

  const handleVerify = async (docId: string) => {
    try {
      await (conversationsApi as any).verifyDocument?.(docId, { is_verified: true });
      const r = await conversationsApi.get(selected.id);
      setSelected(r.data);
      toast.success("Dokumen terverifikasi");
    } catch {
      toast.error("Gagal memverifikasi dokumen");
    }
  };

  const handleRejectSubmit = async () => {
    if (!rejectDocId) return;
    try {
      await (conversationsApi as any).verifyDocument?.(rejectDocId, { reject_reason: rejectReason });
      const r = await conversationsApi.get(selected.id);
      setSelected(r.data);
      setRejectDocId(null); setRejectReason("");
      toast.success("Dokumen ditolak");
    } catch {
      toast.error("Gagal menolak dokumen");
    }
  };

  // Tab counts
  const docCount  = selected?.documents?.length ?? 0;
  const unverified = selected?.documents?.filter((d: any) => !d.is_verified && !d.reject_reason).length ?? 0;
  const hasData   = !!selected?.collected_data;

  return (
    <div style={{ height: "calc(100vh - 120px)", display: "flex", flexDirection: "column", maxWidth: 1400, margin: "0 auto", width: "100%", padding: "0 20px" }}>
      <style>{`
        .conv-row:hover { background: ${C.bg} !important; }
        .tab-btn { transition: all 0.2s; }
        .tab-btn:hover { background: ${C.bg} !important; }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
      `}</style>

      <header style={{ marginBottom: 24, marginTop: 24 }}>
        <h1 style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 28, fontWeight: 800, color: C.text, margin: "0 0 6px", display: "flex", alignItems: "center", gap: 12, letterSpacing: "-0.02em" }}>
          <MessageCircle size={32} color={C.teal} /> Percakapan
        </h1>
        <p style={{ color: C.muted, fontSize: 15, margin: 0, fontWeight: 500 }}>Pantau dan ambil alih interaksi otomatis dari bot WhatsApp Anda.</p>
      </header>

      <div style={{ flex: 1, display: "flex", gap: 24, minHeight: 0, paddingBottom: 24 }}>

        {/* ── Sidebar ── */}
        <div style={{
          width: 340, background: C.white, border: `1px solid ${C.border}`,
          borderRadius: 24, display: "flex", flexDirection: "column", overflow: "hidden", flexShrink: 0,
          boxShadow: "0 4px 24px rgba(0,0,0,0.03)"
        }}>
          <div style={{ padding: "20px 24px", borderBottom: `1px solid ${C.border}`, fontWeight: 800, fontSize: 14, color: C.muted, textTransform: "uppercase", letterSpacing: "0.05em", background: C.bg }}>
            {loading ? "Memuat…" : `${conversations.length} Chat Aktif`}
          </div>
          <div style={{ flex: 1, overflowY: "auto" }}>
            {loading ? (
              <div style={{ padding: 40, color: C.muted, textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
                <Clock size={24} className="animate-spin" /> Memuat...
              </div>
            ) : conversations.length === 0 ? (
              <div style={{ padding: 40, textAlign: "center", color: C.muted }}>
                <MessageCircle size={32} style={{ marginBottom: 12, opacity: 0.5 }} />
                <p style={{ fontSize: 14, fontWeight: 600 }}>Belum ada percakapan</p>
              </div>
            ) : conversations.map((c) => {
              const isSel = selected?.id === c.id;
              const sColor = STATE_COLOR[c.state] || C.muted;
              const sConf = STATE_LABEL[c.state];
              return (
                <div
                  key={c.id}
                  className="conv-row"
                  onClick={() => openConv(c)}
                  style={{
                    padding: "20px 24px", borderBottom: `1px solid ${C.border}`, cursor: "pointer",
                    background: isSel ? C.tealLight : C.white,
                    transition: "all 0.2s",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                    <span style={{ fontWeight: 800, fontSize: 15, color: C.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: 180 }}>
                      {c.customer_name || c.customer_phone?.replace("@s.whatsapp.net","") || "Pelanggan"}
                    </span>
                    <span style={{ fontSize: 12, color: C.muted, flexShrink: 0, fontWeight: 600 }}>
                      {new Date(c.last_message_at).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}
                    </span>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <div style={{ width: 8, height: 8, borderRadius: "50%", background: sColor, flexShrink: 0 }} />
                    <span style={{ fontSize: 13, color: C.muted, fontWeight: 500, display: "flex", alignItems: "center", gap: 4 }}>
                      {sConf?.label || c.state}
                    </span>
                  </div>
                  {isTravelFunnel(c.state) && (
                    <div style={{ marginTop: 10 }}>
                      <span style={{ fontSize: 11, background: C.purpleLight, color: C.purple, padding: "4px 10px", borderRadius: 100, fontWeight: 800, display: "inline-flex", alignItems: "center", gap: 4 }}>
                        <Plane size={12} /> Haji/Umrah
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* ── Main area ── */}
        <div style={{
          flex: 1, background: C.white, border: `1px solid ${C.border}`,
          borderRadius: 24, display: "flex", flexDirection: "column", overflow: "hidden",
          boxShadow: "0 4px 24px rgba(0,0,0,0.03)"
        }}>
          {!selected ? (
            <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", color: C.muted, background: C.bg }}>
              <MessageCircle size={64} style={{ margin: "0 auto 20px", display: "block", opacity: 0.2 }} strokeWidth={1} />
              <p style={{ fontWeight: 700, fontSize: 16 }}>Pilih percakapan untuk melihat detail</p>
            </div>
          ) : (
            <>
              {/* Header */}
              <div style={{ padding: "20px 24px", borderBottom: `1px solid ${C.border}`, display: "flex", justifyContent: "space-between", alignItems: "center", flexShrink: 0, background: C.white }}>
                <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                  <div style={{ width: 48, height: 48, borderRadius: "50%", background: C.bg, border: `1px solid ${C.border}`, display: "flex", alignItems: "center", justifyContent: "center", color: C.muted }}>
                    <User size={24} />
                  </div>
                  <div>
                    <h3 style={{ margin: "0 0 4px", fontSize: 18, fontWeight: 800, color: C.text }}>
                      {selected.customer_name || "Pelanggan WhatsApp"}
                    </h3>
                    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                      <span style={{ fontSize: 13, color: C.muted, fontWeight: 600 }}>
                        {selected.customer_phone?.replace("@s.whatsapp.net","") || "—"}
                      </span>
                      <div style={{ width: 4, height: 4, borderRadius: "50%", background: C.border }} />
                      <div style={{
                        display: "flex", alignItems: "center", gap: 6, padding: "2px 10px",
                        borderRadius: 100, fontSize: 11, fontWeight: 800,
                        background: (STATE_COLOR[selected.state] || C.muted) + "15",
                        color: STATE_COLOR[selected.state] || C.muted,
                      }}>
                        <div style={{ width: 6, height: 6, borderRadius: "50%", background: STATE_COLOR[selected.state] || C.muted }} />
                        {STATE_LABEL[selected.state]?.label || selected.state}
                      </div>
                    </div>
                  </div>
                </div>
                <button
                  onClick={toggleAI}
                  style={{
                    padding: "10px 20px", borderRadius: 100, fontSize: 13, fontWeight: 800,
                    border: "none", cursor: "pointer", transition: "all 0.2s",
                    background: selected.ai_enabled ? C.redLight : C.emeraldLight,
                    color:      selected.ai_enabled ? C.red : C.emerald,
                    display: "flex", alignItems: "center", gap: 8,
                    boxShadow: selected.ai_enabled ? "none" : "0 4px 12px rgba(16,185,129,0.15)"
                  }}
                >
                  {selected.ai_enabled ? <><Hand size={16} /> Ambil Alih Bot</> : <><Bot size={16} /> Aktifkan AI</>}
                </button>
              </div>

              {/* Tabs */}
              <div style={{ display: "flex", borderBottom: `1px solid ${C.border}`, padding: "0 24px", flexShrink: 0, background: C.white }}>
                {[
                  { key: "messages",  label: "Pesan", icon: <MessageCircle size={16} /> },
                  { key: "documents", label: `Dokumen${docCount > 0 ? ` (${docCount})` : ""}`, icon: <Paperclip size={16} />, badge: unverified > 0 ? unverified : null },
                  { key: "data",      label: "Data Formulir", icon: <FileText size={16} />, show: hasData || isTravelFunnel(selected.state) },
                ].filter(t => t.show !== false).map((tab) => (
                  <button
                    key={tab.key}
                    className="tab-btn"
                    onClick={() => setActiveTab(tab.key as any)}
                    style={{
                      padding: "16px 20px", border: "none", cursor: "pointer", fontFamily: "inherit",
                      fontSize: 14, fontWeight: activeTab === tab.key ? 800 : 600,
                      color: activeTab === tab.key ? C.teal : C.muted,
                      background: "transparent",
                      borderBottom: `3px solid ${activeTab === tab.key ? C.teal : "transparent"}`,
                      display: "flex", alignItems: "center", gap: 8,
                    }}
                  >
                    {tab.icon} {tab.label}
                    {tab.badge && (
                      <span style={{
                        background: C.red, color: C.white, fontSize: 11, fontWeight: 900,
                        padding: "2px 8px", borderRadius: 100, marginLeft: 4
                      }}>{tab.badge}</span>
                    )}
                  </button>
                ))}
              </div>

              {/* Tab content */}
              {activeTab === "messages" && (
                <div
                  ref={scrollRef}
                  style={{ flex: 1, overflowY: "auto", padding: 24, display: "flex", flexDirection: "column", gap: 12, background: C.bg }}
                >
                  {(!selected.messages || selected.messages.length === 0) ? (
                    <div style={{ textAlign: "center", color: C.muted, marginTop: 40, fontWeight: 600 }}>Belum ada pesan.</div>
                  ) : selected.messages.map((msg: any) => {
                    const isOut = msg.direction === "outbound";
                    return (
                      <div key={msg.id} style={{ alignSelf: isOut ? "flex-end" : "flex-start", maxWidth: "75%" }}>
                        {msg.is_payment_screenshot && (
                          <div style={{ fontSize: 11, color: C.orange, marginBottom: 4, textAlign: isOut ? "right" : "left", fontWeight: 800, display: "flex", alignItems: "center", gap: 4, justifyContent: isOut ? "flex-end" : "flex-start" }}>
                            <Receipt size={12} /> Bukti Pembayaran
                          </div>
                        )}
                        {msg.media_url && (
                          <img
                            src={msg.media_url}
                            alt="media"
                            style={{ maxWidth: 240, borderRadius: 16, display: "block", marginBottom: 6, border: `1px solid ${C.border}` }}
                            onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
                          />
                        )}
                        {msg.content && (
                          <div style={{
                            padding: "12px 16px", borderRadius: 20, fontSize: 14, lineHeight: 1.5,
                            background: isOut ? C.navy : C.white,
                            color: isOut ? C.white : C.text,
                            boxShadow: isOut ? "0 4px 12px rgba(30,41,59,0.15)" : "0 2px 8px rgba(0,0,0,0.04)",
                            border: isOut ? "none" : `1px solid ${C.border}`,
                            borderBottomRightRadius: isOut ? 4 : 20,
                            borderBottomLeftRadius: !isOut ? 4 : 20,
                          }}>
                            {msg.content}
                            <div style={{ fontSize: 11, marginTop: 6, opacity: isOut ? 0.6 : 0.4, textAlign: "right", fontWeight: 600, display: "flex", alignItems: "center", gap: 4, justifyContent: "flex-end" }}>
                              {new Date(msg.created_at).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}
                              {isOut && <><Bot size={10} /> AI</>}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {activeTab === "documents" && (
                <div style={{ flex: 1, overflowY: "auto", padding: 24, background: C.bg }}>
                  <DocumentsPanel
                    documents={selected.documents || []}
                    onVerify={handleVerify}
                    onReject={(id) => { setRejectDocId(id); setRejectReason(""); }}
                  />
                </div>
              )}

              {activeTab === "data" && (
                <div style={{ flex: 1, overflowY: "auto", padding: 24, background: C.bg }}>
                  <CollectedDataPanel raw={selected.collected_data} />
                  {!selected.collected_data && (
                    <div style={{ textAlign: "center", color: C.muted, marginTop: 60 }}>
                      <FileText size={48} style={{ margin: "0 auto 16px", display: "block", opacity: 0.3 }} strokeWidth={1} />
                      <p style={{ fontSize: 15, fontWeight: 600 }}>Belum ada data formulir yang dikumpulkan.</p>
                    </div>
                  )}
                </div>
              )}

              {/* Footer */}
              <div style={{ padding: "16px", background: C.white, borderTop: `1px solid ${C.border}`, fontSize: 13, color: C.muted, textAlign: "center", flexShrink: 0, fontWeight: 600 }}>
                Balas langsung melalui aplikasi WhatsApp untuk mengambil alih komunikasi.
              </div>
            </>
          )}
        </div>
      </div>

      {/* Reject modal */}
      {rejectDocId && (
        <>
          <div onClick={() => setRejectDocId(null)} style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,0.6)", backdropFilter: "blur(4px)", zIndex: 1000, animation: "fadeIn 0.2s ease" }} />
          <div style={{
            position: "fixed", top: "50%", left: "50%", transform: "translate(-50%,-50%)",
            zIndex: 1001, background: C.white, borderRadius: 24, padding: 32, width: "100%", maxWidth: 460,
            boxShadow: "0 24px 64px rgba(0,0,0,0.2)", animation: "fadeIn 0.3s ease"
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
              <div style={{ width: 48, height: 48, borderRadius: "50%", background: C.redLight, color: C.red, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <XCircle size={24} />
              </div>
              <h3 style={{ margin: 0, fontSize: 20, fontWeight: 800, color: C.text }}>Tolak Dokumen</h3>
            </div>
            <p style={{ fontSize: 14, color: C.muted, marginBottom: 20, lineHeight: 1.5 }}>Berikan alasan penolakan agar pelanggan tahu apa yang perlu diperbaiki via WhatsApp.</p>
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Contoh: Foto terlalu buram, tulisan di KTP tidak terbaca dengan jelas..."
              rows={4}
              style={{
                width: "100%", padding: "16px", borderRadius: 16, border: `1px solid ${C.border}`,
                fontSize: 14, fontFamily: "inherit", resize: "none", boxSizing: "border-box", outline: "none",
                transition: "border-color 0.2s", color: C.text,
              }}
              onFocus={e => e.currentTarget.style.borderColor = C.redBorder}
              onBlur={e => e.currentTarget.style.borderColor = C.border}
            />
            <div style={{ display: "flex", gap: 12, marginTop: 24 }}>
              <button
                onClick={() => setRejectDocId(null)}
                style={{ flex: 1, padding: "14px", borderRadius: 100, border: `1px solid ${C.border}`, background: C.white, fontFamily: "inherit", fontWeight: 700, cursor: "pointer", color: C.text }}
              >Batal</button>
              <button
                onClick={handleRejectSubmit}
                disabled={!rejectReason.trim()}
                style={{
                  flex: 2, padding: "14px", borderRadius: 100, border: "none", fontFamily: "inherit", fontWeight: 800, cursor: rejectReason.trim() ? "pointer" : "not-allowed",
                  background: rejectReason.trim() ? C.red : C.muted, color: C.white,
                  display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
                  boxShadow: rejectReason.trim() ? "0 4px 12px rgba(220,38,38,0.2)" : "none"
                }}
              ><X size={16} /> Tolak Dokumen</button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}