"use client";
import { useEffect, useState, useRef } from "react";
import { conversationsApi } from "@/lib/api";
import { Conversation, Message, Complaint } from "@/types";
import toast from "react-hot-toast";
import { usePolling } from "@/hooks/usePolling";

// ── All states including travel funnel ────────────────────────────────────────
const STATE_LABEL: Record<string, string> = {
  // Universal
  browsing:              "👀 Melihat katalog",
  awaiting_payment:      "⏳ Menunggu pembayaran",
  payment_verification:  "🔍 Verifikasi bukti transfer",
  completed:             "✅ Selesai",
  human_takeover:        "🙋 Bantuan admin",
  // Travel / Hajj & Umrah funnel
  consultation:           "💬 Konsultasi paket",
  package_selected:       "📦 Paket dipilih",
  registrant_info:        "📝 Data pendaftar",
  document_collection:    "📎 Pengumpulan dokumen",
  dp_pending:             "💰 Menunggu DP",
  dp_screenshot_received: "🧾 Bukti DP diterima",
  human_verification:     "🔎 Verifikasi agen",
};

const STATE_COLOR: Record<string, string> = {
  browsing:              "#3B82F6",
  awaiting_payment:      "#F59E0B",
  payment_verification:  "#D97706",
  completed:             "#10B981",
  human_takeover:        "#EF4444",
  consultation:          "#8B5CF6",
  package_selected:      "#6D28D9",
  registrant_info:       "#0EA5E9",
  document_collection:   "#0284C7",
  dp_pending:            "#F59E0B",
  dp_screenshot_received:"#D97706",
  human_verification:    "#DC2626",
};

const DOC_TYPE_LABEL: Record<string, string> = {
  passport:        "🛂 Paspor",
  ktp:             "🪪 KTP",
  bpjs:            "🏥 BPJS",
  kartu_keluarga:  "👨‍👩‍👧 Kartu Keluarga",
  dp_receipt:      "🧾 Bukti DP",
  full_receipt:    "💳 Bukti Pelunasan",
  vaccination:     "💉 Sertifikat Vaksin",
  other:           "📄 Dokumen Lain",
};

const COMPLAINT_LABEL: Record<string, string> = {
  produk:     "📦 Produk",
  pengiriman: "🚚 Pengiriman",
  pelayanan:  "🙋 Pelayanan",
  pembayaran: "💳 Pembayaran",
  lainnya:    "📌 Lainnya",
};

const COMPLAINT_STATUS_LABEL: Record<string, string> = {
  open:        "⏳ Baru",
  in_progress: "🔧 Diproses",
  resolved:    "✅ Selesai",
  dismissed:   "✗ Ditolak",
};

const C = {
  green:       "#1B4332",
  greenLight:  "#F0FDF4",
  greenBorder: "#BBF7D0",
  gold:        "#C5A034",
  goldLight:   "#FFFBEB",
  goldBorder:  "#FDE68A",
  text:        "#111827",
  muted:       "#6B7280",
  border:      "#E5E7EB",
  bg:          "#F9FAFB",
  white:       "#FFFFFF",
  red:         "#991B1B",
  redLight:    "#FEF2F2",
  redBorder:   "#FCA5A5",
  purple:      "#6D28D9",
  purpleLight: "#F5F3FF",
  blue:        "#0EA5E9",
  blueLight:   "#F0F9FF",
};

// ── Collected data panel (travel funnel) ──────────────────────────────────────
function CollectedDataPanel({ raw }: { raw: string | null | undefined }) {
  if (!raw) return null;

  let data: Record<string, any>;
  try {
    const parsed = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
      return null; // malformed shape — silently hide rather than crash/show garbage
    }
    data = parsed;
  } catch {
    return null;
  }

  const FIELD_LABELS: Record<string, string> = {
    package_name:       "📦 Paket",
    registrant_name:    "👤 Nama pendaftar",
    registrant_phone:   "📞 No. HP",
    registrant_dob:     "🎂 Tgl lahir",
    registrant_address: "📍 Alamat",
    num_passengers:     "👥 Jumlah jamaah",
    docs_received:      "📎 Dokumen diterima",
    docs_required:      "📋 Dokumen dibutuhkan",
    dp_amount:          "💰 Jumlah DP",
    dp_confirmed:       "✅ DP dikonfirmasi",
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
            if (typeof v === "string") return DOC_TYPE_LABEL[v] || v;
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
      background: C.purpleLight, border: `1px solid #DDD6FE`,
      borderRadius: 14, padding: "14px 16px", marginBottom: 12,
    }}>
      <p style={{ fontSize: 11, fontWeight: 800, color: C.purple, textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 10 }}>
        📋 Data Pendaftaran
      </p>
      <div style={{ display: "grid", gap: 6 }}>
        {entries.map(([key, val]) => {
          const label = FIELD_LABELS[key] || key;
          return (
            <div key={key} style={{ display: "flex", gap: 8, fontSize: 12 }}>
              <span style={{ color: C.purple, fontWeight: 700, minWidth: 140, flexShrink: 0 }}>{label}</span>
              <span style={{ color: C.text, wordBreak: "break-word" }}>{formatValue(key, val)}</span>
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
  const [imgFailed, setImgFailed] = useState<Record<string, boolean>>({});

  if (!documents || documents.length === 0) return (
    <div style={{ padding: "16px", background: C.bg, borderRadius: 12, textAlign: "center" }}>
      <p style={{ fontSize: 13, color: C.muted }}>Belum ada dokumen yang dikirim.</p>
    </div>
  );

  return (
    <>
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {documents.map((doc) => (
          <div key={doc.id} style={{
            background: doc.is_verified ? C.greenLight : doc.reject_reason ? C.redLight : C.white,
            border: `1px solid ${doc.is_verified ? C.greenBorder : doc.reject_reason ? C.redBorder : C.border}`,
            borderRadius: 12, padding: "12px 14px",
          }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
              <span style={{ fontSize: 13, fontWeight: 700, color: C.text }}>
                {DOC_TYPE_LABEL[doc.document_type] || doc.document_type}
              </span>
              <span style={{
                fontSize: 11, fontWeight: 700, padding: "2px 10px", borderRadius: 100,
                background: doc.is_verified ? C.greenBorder : doc.reject_reason ? C.redBorder : "#FEF9C3",
                color: doc.is_verified ? C.green : doc.reject_reason ? C.red : "#92400E",
              }}>
                {doc.is_verified ? "✓ Terverifikasi" : doc.reject_reason ? "✗ Ditolak" : "⏳ Menunggu"}
              </span>
            </div>

            {/* Thumbnail — always try image preview first, fall back to link on error */}
            {doc.file_url && (
              !imgFailed[doc.id] ? (
                <img
                  src={doc.file_url}
                  alt={doc.document_type}
                  onClick={() => setEnlarged(doc.file_url)}
                  style={{
                    width: "100%", maxHeight: 120, objectFit: "cover",
                    borderRadius: 8, cursor: "zoom-in", marginBottom: 8,
                    border: `1px solid ${C.border}`,
                  }}
                  onError={() => setImgFailed(prev => ({ ...prev, [doc.id]: true }))}
                />
              ) : (
                <a href={doc.file_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: "flex", alignItems: "center", gap: 8,
                    padding: "8px 12px", background: C.bg, borderRadius: 8,
                    marginBottom: 8, textDecoration: "none",
                    border: `1px solid ${C.border}`,
                    fontSize: 12, color: "#1E40AF", fontWeight: 700,
                  }}
                >
                  <span>🔗</span> Buka File
                </a>
              )
            )}

            {doc.reject_reason && (
              <p style={{ fontSize: 11, color: C.red, marginBottom: 8 }}>Alasan: {doc.reject_reason}</p>
            )}
            {doc.notes && (
              <p style={{ fontSize: 11, color: C.muted, marginBottom: 8 }}>Catatan: {doc.notes}</p>
            )}

            <p style={{ fontSize: 10, color: C.muted, marginBottom: 8 }}>
              {new Date(doc.created_at).toLocaleString("id-ID")}
              {doc.verified_by && ` · Diverifikasi oleh ${doc.verified_by}`}
            </p>

            {!doc.is_verified && (
              <div style={{ display: "flex", gap: 8 }}>
                <button
                  onClick={() => onVerify(doc.id)}
                  style={{
                    flex: 1, padding: "6px", borderRadius: 8, border: `1px solid ${C.greenBorder}`,
                    background: C.greenLight, color: C.green, fontWeight: 700,
                    cursor: "pointer", fontSize: 12, fontFamily: "inherit",
                  }}
                >✓ Verifikasi</button>
                <button
                  onClick={() => onReject(doc.id)}
                  style={{
                    flex: 1, padding: "6px", borderRadius: 8, border: `1px solid ${C.redBorder}`,
                    background: C.redLight, color: C.red, fontWeight: 700,
                    cursor: "pointer", fontSize: 12, fontFamily: "inherit",
                  }}
                >✗ Tolak</button>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Lightbox */}
      {enlarged && (
        <div
          onClick={() => setEnlarged(null)}
          style={{
            position: "fixed", inset: 0, background: "rgba(0,0,0,0.8)",
            zIndex: 2000, display: "flex", alignItems: "center", justifyContent: "center",
          }}
        >
          <img src={enlarged} alt="Dokumen" style={{ maxWidth: "90vw", maxHeight: "90vh", borderRadius: 12 }} />
        </div>
      )}
    </>
  );
}

// ── Complaints panel ───────────────────────────────────────────────────────────
function ComplaintsPanel({
  complaints,
  onUpdate,
}: {
  complaints: Complaint[];
  onUpdate: (id: string, status: string) => void;
}) {
  const [enlarged, setEnlarged] = useState<string | null>(null);

  if (!complaints || complaints.length === 0) return (
    <div style={{ padding: "16px", background: C.bg, borderRadius: 12, textAlign: "center" }}>
      <p style={{ fontSize: 13, color: C.muted }}>Belum ada komplain.</p>
    </div>
  );

  return (
    <>
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {complaints.map((c) => (
          <div key={c.id} style={{
            background: c.status === "resolved" ? C.greenLight : c.status === "dismissed" ? C.redLight : C.white,
            border: `1px solid ${c.status === "resolved" ? C.greenBorder : c.status === "dismissed" ? C.redBorder : C.border}`,
            borderRadius: 12, padding: "12px 14px",
          }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
              <span style={{ fontSize: 13, fontWeight: 700, color: C.text }}>
                {COMPLAINT_LABEL[c.category] || c.category}
              </span>
              <span style={{
                fontSize: 11, fontWeight: 700, padding: "2px 10px", borderRadius: 100,
                background: c.status === "resolved" ? C.greenBorder : c.status === "dismissed" ? C.redBorder : "#FEF9C3",
                color: c.status === "resolved" ? C.green : c.status === "dismissed" ? C.red : "#92400E",
              }}>
                {COMPLAINT_STATUS_LABEL[c.status] || c.status}
              </span>
            </div>

            <p style={{ fontSize: 13, color: C.text, marginBottom: 8, lineHeight: 1.5 }}>{c.description}</p>

            {c.image_url && (
              <img
                src={c.image_url}
                alt="bukti komplain"
                onClick={() => setEnlarged(c.image_url!)}
                style={{
                  width: "100%", maxHeight: 140, objectFit: "cover",
                  borderRadius: 8, cursor: "zoom-in", marginBottom: 8,
                  border: `1px solid ${C.border}`,
                }}
                onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
              />
            )}

            {c.resolution_notes && (
              <p style={{ fontSize: 11, color: C.muted, marginBottom: 8 }}>Catatan: {c.resolution_notes}</p>
            )}

            <p style={{ fontSize: 10, color: C.muted, marginBottom: 8 }}>
              {new Date(c.created_at).toLocaleString("id-ID")}
              {c.resolved_by && ` · Ditangani oleh ${c.resolved_by}`}
            </p>

            {(c.status === "open" || c.status === "in_progress") && (
              <div style={{ display: "flex", gap: 8 }}>
                {c.status === "open" && (
                  <button
                    onClick={() => onUpdate(c.id, "in_progress")}
                    style={{
                      flex: 1, padding: "6px", borderRadius: 8, border: `1px solid ${C.border}`,
                      background: C.white, color: C.text, fontWeight: 700,
                      cursor: "pointer", fontSize: 12, fontFamily: "inherit",
                    }}
                  >🔧 Proses</button>
                )}
                <button
                  onClick={() => onUpdate(c.id, "resolved")}
                  style={{
                    flex: 1, padding: "6px", borderRadius: 8, border: `1px solid ${C.greenBorder}`,
                    background: C.greenLight, color: C.green, fontWeight: 700,
                    cursor: "pointer", fontSize: 12, fontFamily: "inherit",
                  }}
                >✓ Selesai</button>
                <button
                  onClick={() => onUpdate(c.id, "dismissed")}
                  style={{
                    flex: 1, padding: "6px", borderRadius: 8, border: `1px solid ${C.redBorder}`,
                    background: C.redLight, color: C.red, fontWeight: 700,
                    cursor: "pointer", fontSize: 12, fontFamily: "inherit",
                  }}
                >✗ Tolak</button>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Lightbox */}
      {enlarged && (
        <div
          onClick={() => setEnlarged(null)}
          style={{
            position: "fixed", inset: 0, background: "rgba(0,0,0,0.8)",
            zIndex: 2000, display: "flex", alignItems: "center", justifyContent: "center",
          }}
        >
          <img src={enlarged} alt="Bukti komplain" style={{ maxWidth: "90vw", maxHeight: "90vh", borderRadius: 12 }} />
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
  const [activeTab, setActiveTab]         = useState<"messages" | "documents" | "complaints" | "data">("messages");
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
      toast.success("✅ Dokumen terverifikasi");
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

  // ── Complaint actions — must live inside the component: they close over
  // `selected`/`setSelected` state, which doesn't exist at module scope. ──
  const handleComplaintUpdate = async (id: string, status: string) => {
    if (!selected) return;
    try {
      await (conversationsApi as any).updateComplaint?.(id, { status });
      const r = await conversationsApi.get(selected.id);
      setSelected(r.data);
      toast.success("Status komplain diperbarui");
    } catch {
      toast.error("Gagal memperbarui komplain");
    }
  };

  // Tab counts
  const docCount  = selected?.documents?.length ?? 0;
  const unverified = selected?.documents?.filter((d: any) => !d.is_verified && !d.reject_reason).length ?? 0;
  const complaintCount = selected?.complaints?.length ?? 0;
  const openComplaints = selected?.complaints?.filter((c: any) => c.status === "open").length ?? 0;
  const hasData   = !!selected?.collected_data;

  return (
    <div style={{ height: "calc(100vh - 120px)", display: "flex", flexDirection: "column" }}>
      <style>{`
        .conv-row:hover { background: ${C.goldLight} !important; }
        .tab-btn { transition: all 0.15s; }
        .tab-btn:hover { background: ${C.bg} !important; }
      `}</style>

      <header style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 24, fontWeight: 800, color: C.green, fontFamily: "var(--font-head)" }}>Percakapan</h1>
        <p style={{ color: C.muted, fontSize: 14 }}>Pantau interaksi otomatis dari bot WhatsApp Anda.</p>
      </header>

      <div style={{ flex: 1, display: "flex", gap: 20, minHeight: 0 }}>

        {/* ── Sidebar ── */}
        <div style={{
          width: 300, background: C.white, border: `1px solid ${C.border}`,
          borderRadius: 20, display: "flex", flexDirection: "column", overflow: "hidden", flexShrink: 0,
        }}>
          <div style={{ padding: "14px 16px", borderBottom: `1px solid ${C.border}`, fontWeight: 700, fontSize: 14, color: C.green }}>
            {loading ? "Memuat…" : `${conversations.length} Percakapan`}
          </div>
          <div style={{ flex: 1, overflowY: "auto" }}>
            {loading ? (
              <div style={{ padding: 20, color: C.muted, textAlign: "center" }}>Memuat...</div>
            ) : conversations.length === 0 ? (
              <div style={{ padding: 32, textAlign: "center", color: C.muted }}>
                <div style={{ fontSize: 32, marginBottom: 8 }}>💬</div>
                <p style={{ fontSize: 13 }}>Belum ada percakapan</p>
              </div>
            ) : conversations.map((c) => (
              <div
                key={c.id}
                className="conv-row"
                onClick={() => openConv(c)}
                style={{
                  padding: "14px 16px", borderBottom: `1px solid #F9FAFB`, cursor: "pointer",
                  background: selected?.id === c.id ? C.greenLight : "transparent",
                  transition: "all 0.15s",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                  <span style={{ fontWeight: 700, fontSize: 13, color: C.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: 160 }}>
                    {c.customer_name || c.customer_phone?.replace("@s.whatsapp.net","") || "Pelanggan"}
                  </span>
                  <span style={{ fontSize: 10, color: C.muted, flexShrink: 0 }}>
                    {new Date(c.last_message_at).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}
                  </span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <div style={{ width: 7, height: 7, borderRadius: "50%", background: STATE_COLOR[c.state] || "#CCC", flexShrink: 0 }} />
                  <span style={{ fontSize: 11, color: C.muted }}>{STATE_LABEL[c.state] || c.state}</span>
                </div>
                {isTravelFunnel(c.state) && (
                  <div style={{ marginTop: 4 }}>
                    <span style={{ fontSize: 10, background: C.purpleLight, color: C.purple, padding: "2px 8px", borderRadius: 100, fontWeight: 700 }}>
                      ✈️ Haji/Umrah
                    </span>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* ── Main area ── */}
        <div style={{
          flex: 1, background: C.white, border: `1px solid ${C.border}`,
          borderRadius: 20, display: "flex", flexDirection: "column", overflow: "hidden",
        }}>
          {!selected ? (
            <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", color: C.muted }}>
              <div style={{ fontSize: 48, marginBottom: 12 }}>💬</div>
              <p style={{ fontWeight: 600 }}>Pilih percakapan untuk melihat detail</p>
            </div>
          ) : (
            <>
              {/* Header */}
              <div style={{ padding: "14px 20px", borderBottom: `1px solid ${C.border}`, display: "flex", justifyContent: "space-between", alignItems: "center", flexShrink: 0 }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: 15, fontWeight: 800, color: C.text }}>
                    {selected.customer_name || "Pelanggan WhatsApp"}
                  </h3>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 3 }}>
                    <span style={{ fontSize: 12, color: C.muted }}>
                      {selected.customer_phone?.replace("@s.whatsapp.net","") || "—"}
                    </span>
                    <div style={{
                      display: "flex", alignItems: "center", gap: 4, padding: "2px 10px",
                      borderRadius: 100, fontSize: 11, fontWeight: 700,
                      background: (STATE_COLOR[selected.state] || "#CCC") + "20",
                      color: STATE_COLOR[selected.state] || C.muted,
                    }}>
                      <div style={{ width: 6, height: 6, borderRadius: "50%", background: STATE_COLOR[selected.state] || "#CCC" }} />
                      {STATE_LABEL[selected.state] || selected.state}
                    </div>
                  </div>
                </div>
                <button
                  onClick={toggleAI}
                  style={{
                    padding: "8px 16px", borderRadius: 10, fontSize: 12, fontWeight: 700,
                    border: "1px solid", cursor: "pointer", transition: "all 0.2s",
                    background: selected.ai_enabled ? C.redLight : C.greenLight,
                    color:      selected.ai_enabled ? C.red : C.green,
                    borderColor:selected.ai_enabled ? C.redBorder : C.greenBorder,
                  }}
                >
                  {selected.ai_enabled ? "🙋 Ambil Alih Bot" : "🤖 Aktifkan AI"}
                </button>
              </div>

              {/* Tabs */}
              <div style={{ display: "flex", borderBottom: `1px solid ${C.border}`, padding: "0 16px", flexShrink: 0 }}>
                {[
                  { key: "messages",   label: "💬 Pesan" },
                  { key: "documents",  label: `📎 Dokumen${docCount > 0 ? ` (${docCount})` : ""}`, badge: unverified > 0 ? unverified : null },
                  { key: "complaints", label: `🚨 Komplain${complaintCount > 0 ? ` (${complaintCount})` : ""}`, badge: openComplaints > 0 ? openComplaints : null },
                 { key: "data",       label: "📋 Data" },
                  ].map((tab) => (
                  <button
                    key={tab.key}
                    className="tab-btn"
                    onClick={() => setActiveTab(tab.key as any)}
                    style={{
                      padding: "12px 14px", border: "none", cursor: "pointer", fontFamily: "inherit",
                      fontSize: 13, fontWeight: activeTab === tab.key ? 800 : 500,
                      color: activeTab === tab.key ? C.green : C.muted,
                      background: "transparent",
                      borderBottom: `2px solid ${activeTab === tab.key ? C.green : "transparent"}`,
                      display: "flex", alignItems: "center", gap: 6,
                    }}
                  >
                    {tab.label}
                    {tab.badge && (
                      <span style={{
                        background: "#EF4444", color: "#FFF", fontSize: 10, fontWeight: 800,
                        padding: "1px 6px", borderRadius: 100,
                      }}>{tab.badge}</span>
                    )}
                  </button>
                ))}
              </div>

              {/* Tab content */}
              {activeTab === "messages" && (
                <div
                  ref={scrollRef}
                  style={{ flex: 1, overflowY: "auto", padding: 20, display: "flex", flexDirection: "column", gap: 10, background: "#FAFAFA" }}
                >
                  {(!selected.messages || selected.messages.length === 0) ? (
                    <div style={{ textAlign: "center", color: C.muted, marginTop: 40 }}>Belum ada pesan.</div>
                  ) : selected.messages.map((msg: any) => {
                    const isOut = msg.direction === "outbound";
                    return (
                      <div key={msg.id} style={{ alignSelf: isOut ? "flex-end" : "flex-start", maxWidth: "80%" }}>
                        {msg.is_payment_screenshot && (
                          <div style={{ fontSize: 10, color: C.gold, marginBottom: 3, textAlign: isOut ? "right" : "left", fontWeight: 700 }}>
                            🧾 Bukti Pembayaran
                          </div>
                        )}
                        {msg.media_url && (
                          <img
                            src={msg.media_url}
                            alt="media"
                            style={{ maxWidth: 200, borderRadius: 10, display: "block", marginBottom: 4, border: `1px solid ${C.border}` }}
                            onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
                          />
                        )}
                        {msg.content && (
                          <div style={{
                            padding: "10px 14px", borderRadius: 16, fontSize: 13, lineHeight: 1.5,
                            background: isOut ? C.green : C.white,
                            color: isOut ? C.white : "#1F2937",
                            boxShadow: isOut ? "0 2px 8px rgba(27,67,50,0.2)" : "0 1px 3px rgba(0,0,0,0.07)",
                            border: isOut ? "none" : `1px solid ${C.border}`,
                            borderBottomRightRadius: isOut ? 4 : 16,
                            borderBottomLeftRadius: !isOut ? 4 : 16,
                          }}>
                            {msg.content}
                            <div style={{ fontSize: 10, marginTop: 4, opacity: 0.6, textAlign: "right" }}>
                              {new Date(msg.created_at).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}
                              {isOut && " · AI"}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {activeTab === "documents" && (
                <div style={{ flex: 1, overflowY: "auto", padding: 16 }}>
                  <DocumentsPanel
                    documents={selected.documents || []}
                    onVerify={handleVerify}
                    onReject={(id) => { setRejectDocId(id); setRejectReason(""); }}
                  />
                </div>
              )}

              {activeTab === "complaints" && (
                <div style={{ flex: 1, overflowY: "auto", padding: 16 }}>
                  <ComplaintsPanel
                    complaints={selected.complaints || []}
                    onUpdate={handleComplaintUpdate}
                  />
                </div>
              )}

            {activeTab === "data" && (
                <div style={{ flex: 1, overflowY: "auto", padding: 16 }}>
                  {/* Customer summary card */}
                  <div style={{
                    background: C.goldLight, border: `1px solid ${C.goldBorder}`,
                    borderRadius: 14, padding: "14px 16px", marginBottom: 12
                  }}>
                    <p style={{ fontSize: 11, fontWeight: 800, color: C.gold, textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 10 }}>
                      👤 Info Pelanggan
                    </p>
                    <div style={{ display: "grid", gap: 6 }}>
                      {[
                        { label: "Nama", value: selected.customer_name || "—" },
                        { label: "WhatsApp", value: selected.customer_phone?.replace("@s.whatsapp.net","") || "—" },
                        { label: "Status percakapan", value: STATE_LABEL[selected.state] || selected.state },
                        { label: "AI aktif", value: selected.ai_enabled ? "Ya" : "Tidak (Mode admin)" },
                        { label: "Pesan total", value: selected.messages?.length ?? 0 },
                        { label: "Terakhir aktif", value: new Date(selected.last_message_at).toLocaleString("id-ID") },
                      ].map(({ label, value }) => (
                        <div key={label} style={{ display: "flex", gap: 8, fontSize: 12 }}>
                          <span style={{ color: C.gold, fontWeight: 700, minWidth: 140, flexShrink: 0 }}>{label}</span>
                          <span style={{ color: C.text }}>{String(value)}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <CollectedDataPanel raw={selected.collected_data} />

                  {!selected.collected_data && !isTravelFunnel(selected.state) && (
                    <div style={{ textAlign: "center", color: C.muted, marginTop: 20 }}>
                      <div style={{ fontSize: 32, marginBottom: 8 }}>📋</div>
                      <p style={{ fontSize: 13 }}>Belum ada data formulir yang dikumpulkan.</p>
                    </div>
                  )}
                </div>
              )}

              {/* Footer */}
              <div style={{ padding: "10px 16px", background: C.bg, borderTop: `1px solid ${C.border}`, fontSize: 12, color: C.muted, textAlign: "center", flexShrink: 0 }}>
                Balas langsung melalui WhatsApp untuk berkomunikasi dengan pelanggan.
              </div>
            </>
          )}
        </div>
      </div>

      {/* Reject modal */}
      {rejectDocId && (
        <>
          <div onClick={() => setRejectDocId(null)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.4)", zIndex: 1000 }} />
          <div style={{
            position: "fixed", top: "50%", left: "50%", transform: "translate(-50%,-50%)",
            zIndex: 1001, background: C.white, borderRadius: 20, padding: 28, width: "min(400px, calc(100vw - 40px))",
            boxShadow: "0 16px 48px rgba(0,0,0,0.15)",
          }}>
            <h3 style={{ margin: "0 0 16px", fontSize: 16, fontWeight: 800, color: C.red }}>✗ Tolak Dokumen</h3>
            <p style={{ fontSize: 13, color: C.muted, marginBottom: 12 }}>Berikan alasan penolakan agar pelanggan tahu apa yang perlu diperbaiki.</p>
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Contoh: Foto buram, paspor tidak terbaca…"
              rows={3}
              style={{
                width: "100%", padding: "12px 14px", borderRadius: 12, border: `2px solid ${C.border}`,
                fontSize: 13, fontFamily: "inherit", resize: "none", boxSizing: "border-box", outline: "none",
              }}
            />
            <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
              <button
                onClick={() => setRejectDocId(null)}
                style={{ flex: 1, padding: 12, borderRadius: 12, border: `1px solid ${C.border}`, background: C.white, fontFamily: "inherit", fontWeight: 700, cursor: "pointer", color: C.muted }}
              >Batal</button>
              <button
                onClick={handleRejectSubmit}
                disabled={!rejectReason.trim()}
                style={{
                  flex: 2, padding: 12, borderRadius: 12, border: "none", fontFamily: "inherit", fontWeight: 800, cursor: rejectReason.trim() ? "pointer" : "not-allowed",
                  background: rejectReason.trim() ? C.red : C.bg, color: rejectReason.trim() ? C.white : C.muted,
                }}
              >✗ Tolak Dokumen</button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}