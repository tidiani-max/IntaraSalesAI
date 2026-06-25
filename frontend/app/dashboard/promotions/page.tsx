"use client";
import { useState, useEffect, useCallback, useRef } from "react";
import { Promotion, Customer, Product } from "@/types";
import { promotionsApi, customersApi, productsApi, uploadApi, couponsApi } from "@/lib/api";
import { PROMOTION_STATUS_CONFIG as STATUS_CONFIG } from "@/lib/status-config";
import {
  Megaphone, ClipboardList, Plus, Sparkles, Image as ImageIcon, Video, Calendar,
  Clock, CheckCircle, Users, Ticket, TrendingUp, AlertTriangle, ShoppingBag, Send,
  Trash2, Upload, FileText, Check, ExternalLink, X, Clapperboard, MonitorPlay,
  CheckSquare, Inbox,
  Search
} from "lucide-react";
import toast from "react-hot-toast";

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

function isExpired(expires_at: string | null): boolean {
  if (!expires_at) return false;
  return new Date(expires_at) < new Date();
}

// ── Video URL helpers ─────────────────────────────────────────────────────────
function getYouTubeId(url: string): string | null {
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/shorts\/([a-zA-Z0-9_-]{11})/,
  ];
  for (const p of patterns) {
    const m = url.match(p);
    if (m) return m[1];
  }
  return null;
}

function getVimeoId(url: string): string | null {
  const m = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  return m ? m[1] : null;
}

type VideoType = "youtube" | "vimeo" | "direct" | "unknown";

function detectVideoType(url: string): VideoType {
  if (!url) return "unknown";
  if (getYouTubeId(url)) return "youtube";
  if (getVimeoId(url)) return "vimeo";
  if (url.match(/\.(mp4|webm|ogg|mov)(\?.*)?$/i)) return "direct";
  return "unknown";
}

function getEmbedUrl(url: string): string | null {
  const ytId = getYouTubeId(url);
  if (ytId) return `https://www.youtube.com/embed/${ytId}`;
  const vmId = getVimeoId(url);
  if (vmId) return `https://player.vimeo.com/video/${vmId}`;
  return null;
}

// ── Video Player ──────────────────────────────────────────────────────────────
function VideoPlayer({ url, style }: { url: string; style?: React.CSSProperties }) {
  const type = detectVideoType(url);
  const embedUrl = getEmbedUrl(url);

  if ((type === "youtube" || type === "vimeo") && embedUrl) {
    return (
      <iframe
        src={embedUrl}
        style={{ width: "100%", borderRadius: 12, border: "none", ...style }}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
      />
    );
  }

  if (type === "direct") {
    return (
      <video controls style={{ width: "100%", borderRadius: 12, ...style }}>
        <source src={url} />
        Browser Anda tidak mendukung pemutaran video.
      </video>
    );
  }

  return (
    <div style={{
      width: "100%", borderRadius: 12, background: C.navy,
      display: "flex", flexDirection: "column", alignItems: "center",
      justifyContent: "center", gap: 12, padding: "24px",
      ...style,
    }}>
      <Clapperboard size={32} color={C.white} opacity={0.8} />
      <a href={url} target="_blank" rel="noopener noreferrer"
        style={{ color: C.blueLight, fontSize: 13, textAlign: "center", wordBreak: "break-all", fontWeight: 600, display: "flex", alignItems: "center", gap: 6, textDecoration: "none" }}>
        Buka Video <ExternalLink size={14} />
      </a>
    </div>
  );
}

// ── Customer Picker ───────────────────────────────────────────────────────────
function CustomerPicker({ customers, selected, onChange }: {
  customers: Customer[];
  selected: string[];
  onChange: (ids: string[]) => void;
}) {
  const [search, setSearch] = useState("");
  const filtered = customers.filter(c =>
    (c.display_name ?? c.whatsapp_phone).toLowerCase().includes(search.toLowerCase()) ||
    c.whatsapp_phone.includes(search)
  );
  const toggle = (id: string) =>
    onChange(selected.includes(id) ? selected.filter(s => s !== id) : [...selected, id]);
  const toggleAll = () =>
    onChange(selected.length === customers.length ? [] : customers.map(c => c.id));

  return (
    <div style={{ border: `1px solid ${C.border}`, borderRadius: 16, overflow: "hidden", background: C.white }}>
      <div style={{ padding: "12px 16px", borderBottom: `1px solid ${C.border}`, display: "flex", gap: 12, alignItems: "center", background: C.bg }}>
        <div style={{ position: "relative", flex: 1 }}>
          <Search size={16} color={C.muted} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)" }} />
          <input
            placeholder="Cari pelanggan…"
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{ width: "100%", border: `1px solid ${C.border}`, borderRadius: 10, padding: "10px 12px 10px 36px", fontSize: 13, outline: "none", boxSizing: "border-box", transition: "border-color 0.2s" }}
            onFocus={e => e.target.style.borderColor = C.teal}
            onBlur={e => e.target.style.borderColor = C.border}
          />
        </div>
        <button type="button" onClick={toggleAll}
          style={{ fontSize: 13, fontWeight: 800, color: C.teal, background: "none", border: "none", cursor: "pointer", whiteSpace: "nowrap", padding: "8px" }}>
          {selected.length === customers.length ? "Hapus Semua" : "Pilih Semua"}
        </button>
      </div>
      <div style={{ maxHeight: 260, overflowY: "auto" }}>
        {filtered.length === 0 ? (
          <div style={{ textAlign: "center", padding: "40px 20px", color: C.muted, display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
            <Users size={24} opacity={0.5} />
            <p style={{ fontSize: 14, margin: 0, fontWeight: 600 }}>Pelanggan tidak ditemukan</p>
          </div>
        ) : filtered.map(c => {
          const checked = selected.includes(c.id);
          return (
            <div key={c.id} onClick={() => toggle(c.id)} style={{
              display: "flex", alignItems: "center", gap: 16, padding: "12px 16px",
              cursor: "pointer", borderBottom: `1px solid ${C.bg}`,
              background: checked ? C.tealLight : C.white,
              transition: "background 0.2s"
            }}>
              <div style={{
                width: 20, height: 20, borderRadius: 6,
                border: `2px solid ${checked ? C.teal : C.border}`,
                background: checked ? C.teal : "transparent",
                display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
                transition: "all 0.2s"
              }}>
                {checked && <Check size={14} color={C.white} strokeWidth={3} />}
              </div>
              <div style={{ flex: 1 }}>
                <p style={{ margin: 0, fontWeight: 800, fontSize: 14, color: C.text }}>
                  {c.display_name ?? "Pelanggan Tanpa Nama"}
                </p>
                <p style={{ margin: "2px 0 0", fontSize: 12, color: C.muted, fontWeight: 500 }}>
                  +{c.whatsapp_phone.split("@")[0]}
                </p>
              </div>
            </div>
          );
        })}
      </div>
      <div style={{ padding: "12px 16px", background: C.bg, borderTop: `1px solid ${C.border}` }}>
        <span style={{ fontSize: 13, color: C.text, fontWeight: 700, display: "flex", alignItems: "center", gap: 6 }}>
          <Users size={16} color={C.teal} /> {selected.length} pelanggan dipilih
        </span>
      </div>
    </div>
  );
}

// ── Message Preview ───────────────────────────────────────────────────────────
function MessagePreview({ message, product, discount, imageUrl, videoUrl }: {
  message: string;
  product: Product | null;
  discount: string;
  imageUrl: string;
  videoUrl: string;
}) {
  const discountNum = parseFloat(discount) || 0;
  const effectiveVideo = videoUrl.trim() || null;
  const effectiveImage = !effectiveVideo ? (imageUrl.trim() || product?.image_url || null) : null;
  const videoType = effectiveVideo ? detectVideoType(effectiveVideo) : null;

  return (
    <div style={{ background: "#EFEAE2", borderRadius: 24, padding: "24px 16px", boxShadow: "inset 0 2px 10px rgba(0,0,0,0.05)" }}>
      <p style={{ margin: "0 0 12px", fontSize: 11, fontWeight: 800, color: C.muted, textTransform: "uppercase", letterSpacing: "0.05em", textAlign: "center" }}>
        Pratinjau WhatsApp
      </p>
      <div style={{ background: C.white, borderRadius: "16px 16px 16px 4px", padding: 16, maxWidth: 320, margin: "0 auto", boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}>
        {effectiveVideo ? (
          <div style={{ marginBottom: 12 }}>
            <VideoPlayer url={effectiveVideo} style={{ minHeight: 180 }} />
            {videoType === "unknown" && (
              <p style={{ margin: "8px 0 0", fontSize: 12, color: C.orange, display: "flex", alignItems: "center", gap: 6, fontWeight: 600 }}>
                <AlertTriangle size={14} /> Format tidak dikenali (akan dikirim sebagai tautan)
              </p>
            )}
          </div>
        ) : effectiveImage ? (
          <img src={effectiveImage} alt="promo"
            style={{ width: "100%", borderRadius: 12, marginBottom: 12, objectFit: "cover", maxHeight: 200, border: `1px solid ${C.border}` }} />
        ) : null}

        <p style={{ margin: 0, fontSize: 14, color: C.text, lineHeight: 1.5, whiteSpace: "pre-wrap" }}>
          {message || "Pesan Anda akan muncul di sini…"}
        </p>

        {product && (
          <div style={{ marginTop: 12, paddingTop: 12, borderTop: `1px solid ${C.bg}` }}>
            <p style={{ margin: "0 0 4px", fontWeight: 800, fontSize: 14, color: C.text, display: "flex", alignItems: "center", gap: 6 }}>
              <ShoppingBag size={16} color={C.teal} /> {product.name}
            </p>
            {discountNum > 0 ? (
              <p style={{ margin: 0, fontSize: 13, display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ textDecoration: "line-through", color: C.muted, fontWeight: 500 }}>
                  Rp {Number(product.price).toLocaleString("id-ID")}
                </span>
                <span style={{ fontWeight: 800, color: C.emerald }}>
                  Rp {Math.max(Number(product.price) - discountNum, 0).toLocaleString("id-ID")}
                </span>
              </p>
            ) : (
              <p style={{ margin: 0, fontSize: 14, fontWeight: 800, color: C.text }}>
                Rp {Number(product.price).toLocaleString("id-ID")}
              </p>
            )}
          </div>
        )}
        <p style={{ margin: "8px 0 0", fontSize: 11, color: C.muted, textAlign: "right", fontWeight: 600 }}>
          {new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}
        </p>
      </div>
    </div>
  );
}

// ── Promotion Card Video Thumbnail ────────────────────────────────────────────
function VideoThumbnail({ url }: { url: string }) {
  const ytId = getYouTubeId(url);
  if (ytId) {
    return (
      <img
        src={`https://img.youtube.com/vi/${ytId}/mqdefault.jpg`}
        alt="video thumbnail"
        style={{ width: 80, height: 80, borderRadius: 16, objectFit: "cover", flexShrink: 0, border: `1px solid ${C.border}` }}
      />
    );
  }
  return (
    <div style={{ width: 80, height: 80, borderRadius: 16, background: C.navy, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
      <MonitorPlay size={32} color={C.white} opacity={0.8} />
    </div>
  );
}

// ── Analytics Row ─────────────────────────────────────────────────────────────
function PromotionAnalyticsRow({ promotion }: { promotion: Promotion }) {
  const sent = promotion.status === "sent" ? promotion.recipient_count : (() => {
    try { return promotion.recipient_customer_ids ? JSON.parse(promotion.recipient_customer_ids).length : 0; }
    catch { return 0; }
  })();
  const purchases = promotion.resulted_in_purchase ?? 0;
  const acquired  = promotion.customers_acquired   ?? 0;
  const hasCoupon = !!promotion.coupon_id;
  const convRate  = sent > 0 && purchases > 0 ? Math.round((purchases / sent) * 100) : null;

  const hasData = promotion.status === "sent" || purchases > 0 || acquired > 0 || hasCoupon;
  if (!hasData) return null;

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap", marginTop: 16, paddingTop: 16, borderTop: `1px solid ${C.bg}` }}>
      <span style={{ fontSize: 13, color: C.muted, display: "flex", alignItems: "center", gap: 6, fontWeight: 500 }}>
        <Send size={16} color={C.blue} />
        <strong style={{ color: C.text, fontWeight: 800 }}>{sent}</strong> dikirim
      </span>
      <span style={{ fontSize: 13, color: C.muted, display: "flex", alignItems: "center", gap: 6, fontWeight: 500 }}>
        <CheckCircle size={16} color={C.emerald} />
        <strong style={{ color: C.text, fontWeight: 800 }}>{purchases}</strong> pembelian
      </span>
      <span style={{ fontSize: 13, color: C.muted, display: "flex", alignItems: "center", gap: 6, fontWeight: 500 }}>
        <Users size={16} color={C.purple} />
        <strong style={{ color: C.text, fontWeight: 800 }}>{acquired}</strong> pelanggan baru
      </span>
      {hasCoupon && (
        <span style={{ fontSize: 12, fontWeight: 800, background: C.orangeLight, color: C.orange, border: `1px solid ${C.orangeBorder}`, padding: "4px 10px", borderRadius: 100, display: "flex", alignItems: "center", gap: 6 }}>
          <Ticket size={14} /> Kupon terlampir
        </span>
      )}
      {convRate !== null && (
        <span style={{ fontSize: 12, fontWeight: 900, background: convRate >= 10 ? C.emeraldLight : convRate >= 5 ? C.orangeLight : C.redLight, color: convRate >= 10 ? C.emerald : convRate >= 5 ? C.orange : C.red, border: `1px solid ${convRate >= 10 ? C.emeraldBorder : convRate >= 5 ? C.orangeBorder : C.redBorder}`, padding: "4px 12px", borderRadius: 100, display: "flex", alignItems: "center", gap: 6 }}>
          <TrendingUp size={14} /> Konversi {convRate}%
        </span>
      )}
    </div>
  );
}

// ── Import Section ────────────────────────────────────────────────────────────
function ImportSection({ onImported }: { onImported: () => void }) {
  const [file, setFile]       = useState<File | null>(null);
  const [result, setResult]   = useState<{ created: number; skipped: number } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const handleImport = async () => {
    if (!file) { setError("Pilih file CSV terlebih dahulu."); return; }
    setLoading(true); setError("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await (customersApi as any).import(fd);
      setResult(res.data);
      onImported();
    } catch (e: any) {
      setError(e?.response?.data?.detail || "Gagal mengimpor kontak.");
    } finally {
      setLoading(false);
    }
  };

  return result ? (
    <div style={{ textAlign: "center", padding: "32px 0", background: C.emeraldLight, borderRadius: 20, border: `1px solid ${C.emeraldBorder}` }}>
      <CheckCircle size={48} color={C.emerald} style={{ margin: "0 auto 16px", display: "block" }} />
      <p style={{ fontWeight: 800, color: C.emerald, margin: "0 0 8px", fontSize: 18 }}>{result.created} kontak baru ditambahkan</p>
      <p style={{ color: C.emerald, fontSize: 14, margin: 0, opacity: 0.8, fontWeight: 600 }}>{result.skipped} sudah ada (dilewati)</p>
    </div>
  ) : (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <p style={{ margin: 0, fontSize: 14, color: C.muted, lineHeight: 1.5 }}>
        Upload file CSV dengan kolom <strong>name</strong> dan <strong>phone</strong> (atau <strong>nama</strong> / <strong>nomor</strong>).
        Nomor 08xx otomatis dikonversi. Duplikat dilewati.
      </p>
      <div onClick={() => fileRef.current?.click()}
        style={{
          border: `2px dashed ${file ? C.teal : C.border}`, borderRadius: 16, padding: "32px 24px",
          textAlign: "center", cursor: "pointer", background: file ? C.tealLight : C.bg,
          transition: "all 0.2s"
        }}>
        <input ref={fileRef} type="file" accept=".csv" style={{ display: "none" }}
          onChange={e => setFile(e.target.files?.[0] || null)} />
        {file
          ? <p style={{ margin: 0, fontWeight: 800, color: C.teal, display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}><FileText size={20} /> {file.name}</p>
          : <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
              <Upload size={28} color={C.muted} opacity={0.6} />
              <p style={{ margin: 0, color: C.muted, fontWeight: 600 }}>Klik untuk pilih file CSV</p>
            </div>}
      </div>
      <a href="data:text/csv;charset=utf-8,name,phone%0ABudi%20Santoso,08123456789"
        download="template_kontak.csv"
        style={{ fontSize: 13, color: C.blue, fontWeight: 700, display: "flex", alignItems: "center", gap: 6, textDecoration: "none" }}>
        <ClipboardList size={16} /> Download template CSV
      </a>
      {error && <p style={{ color: C.red, fontSize: 13, margin: 0, fontWeight: 600, display: "flex", alignItems: "center", gap: 6 }}><AlertTriangle size={14} /> {error}</p>}
      <button onClick={handleImport} disabled={loading}
        style={{
          background: C.navy, color: C.white, padding: "12px 28px", borderRadius: 100, border: "none",
          cursor: "pointer", fontWeight: 800, fontSize: 14, alignSelf: "flex-start",
          opacity: loading ? 0.7 : 1, display: "flex", alignItems: "center", gap: 8,
          boxShadow: "0 4px 12px rgba(30,41,59,0.15)"
        }}>
        {loading ? <><Clock size={18} className="animate-spin" /> Mengimpor…</> : <><Upload size={18} /> Import Sekarang</>}
      </button>
    </div>
  );
}

// ── Image Upload Field ────────────────────────────────────────────────────────
function ImageUploadField({ value, onChange }: { value: string; onChange: (url: string) => void }) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const ref = useRef<HTMLInputElement>(null);

  const handle = async (file: File) => {
    if (!file.type.startsWith("image/")) { setError("File harus berupa gambar."); return; }
    if (file.size > 5 * 1024 * 1024) { setError("Gambar maksimal 5MB."); return; }
    setUploading(true); setError("");
    try {
      const res = await uploadApi.uploadImage(file);
      onChange(res.data.url);
    } catch {
      setError("Gagal upload gambar.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div>
      <input ref={ref} type="file" accept="image/*" style={{ display: "none" }}
        onChange={e => e.target.files?.[0] && handle(e.target.files[0])} />
      <div
        onClick={() => ref.current?.click()}
        style={{
          border: `2px dashed ${value ? C.teal : C.border}`, borderRadius: 16, padding: "24px",
          textAlign: "center", cursor: "pointer",
          background: value ? C.tealLight : C.bg, transition: "all 0.2s"
        }}>
        {uploading ? (
          <p style={{ margin: 0, color: C.muted, fontSize: 13, fontWeight: 600, display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}><Clock size={16} className="animate-spin" /> Mengupload…</p>
        ) : value ? (
          <div>
            <img src={value} alt="preview"
              style={{ maxHeight: 140, borderRadius: 12, objectFit: "cover", marginBottom: 12, border: `1px solid ${C.border}` }} />
            <p style={{ margin: 0, fontSize: 13, color: C.teal, fontWeight: 800 }}>Klik untuk ganti foto</p>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
            <ImageIcon size={32} color={C.muted} opacity={0.6} />
            <p style={{ margin: 0, fontWeight: 800, color: C.text, fontSize: 14 }}>Klik untuk upload foto</p>
            <p style={{ margin: 0, fontSize: 12, color: C.muted, fontWeight: 500 }}>JPG, PNG, WebP — maks 5MB</p>
          </div>
        )}
      </div>
      {error && <p style={{ color: C.red, fontSize: 12, margin: "6px 0 0", fontWeight: 600, display: "flex", alignItems: "center", gap: 4 }}><AlertTriangle size={12} /> {error}</p>}
    </div>
  );
}

// ── Video Upload Field ────────────────────────────────────────────────────────
function VideoUploadField({ value, onChange }: { value: string; onChange: (url: string) => void }) {
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const ref = useRef<HTMLInputElement>(null);

  const handle = async (file: File) => {
    const allowed = ["video/mp4", "video/quicktime", "video/webm"];
    if (!allowed.includes(file.type)) { setError("Gunakan format MP4, MOV, atau WebM."); return; }
    if (file.size > 50 * 1024 * 1024) { setError("Video maksimal 50MB."); return; }
    setUploading(true); setError(""); setProgress(0);
    const interval = setInterval(() => setProgress(p => Math.min(p + 8, 85)), 300);
    try {
      const res = await uploadApi.uploadVideo(file);
      setProgress(100);
      onChange(res.data.url);
    } catch {
      setError("Gagal upload video. Coba lagi.");
    } finally {
      clearInterval(interval);
      setUploading(false);
    }
  };

  return (
    <div>
      <input ref={ref} type="file" accept="video/mp4,video/quicktime,video/webm" style={{ display: "none" }}
        onChange={e => e.target.files?.[0] && handle(e.target.files[0])} />
      <div
        onClick={() => !uploading && ref.current?.click()}
        style={{
          border: `2px dashed ${value ? C.teal : C.border}`, borderRadius: 16, padding: "24px",
          textAlign: "center", cursor: uploading ? "default" : "pointer",
          background: value ? C.tealLight : C.bg, transition: "all 0.2s"
        }}>
        {uploading ? (
          <div>
            <p style={{ margin: "0 0 12px", fontWeight: 800, color: C.text, fontSize: 14 }}>Mengupload video…</p>
            <div style={{ background: C.border, borderRadius: 100, height: 8, overflow: "hidden" }}>
              <div style={{
                height: "100%", borderRadius: 100, background: C.teal,
                width: `${progress}%`, transition: "width 0.3s ease",
              }} />
            </div>
            <p style={{ margin: "8px 0 0", fontSize: 12, color: C.muted, fontWeight: 700 }}>{progress}%</p>
          </div>
        ) : value ? (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
            <MonitorPlay size={32} color={C.teal} style={{ marginBottom: 4 }} />
            <p style={{ margin: 0, fontWeight: 800, color: C.teal, fontSize: 14 }}>Video siap dikirim</p>
            <p style={{ margin: 0, fontSize: 12, color: C.muted, wordBreak: "break-all", fontWeight: 500 }}>
              {value.split("/").pop()}
            </p>
            <p style={{ margin: "4px 0 0", fontSize: 13, color: C.teal, fontWeight: 800 }}>Klik untuk ganti video</p>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
            <Clapperboard size={32} color={C.muted} opacity={0.6} />
            <p style={{ margin: 0, fontWeight: 800, color: C.text, fontSize: 14 }}>Klik untuk upload video</p>
            <p style={{ margin: 0, fontSize: 12, color: C.muted, fontWeight: 500 }}>MP4, MOV, WebM — maks 50MB</p>
          </div>
        )}
      </div>
      {error && <p style={{ color: C.red, fontSize: 12, margin: "6px 0 0", fontWeight: 600, display: "flex", alignItems: "center", gap: 4 }}><AlertTriangle size={12} /> {error}</p>}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
export default function PromotionsPage() {
  const [promotions,     setPromotions]     = useState<Promotion[]>([]);
  const [customers,      setCustomers]      = useState<Customer[]>([]);
  const [products,       setProducts]       = useState<Product[]>([]);
  const [loyalCustomers, setLoyalCustomers] = useState<{id:string;name:string|null;phone:string;order_count:number}[]>([]);
  const [loading,        setLoading]        = useState(true);
  const [showForm,       setShowForm]       = useState(false);
  const [sending,        setSending]        = useState<string | null>(null);
  const [showImport,     setShowImport]     = useState(false);
  const [personalize,    setPersonalize]    = useState(false);
  const [selectedLoyalCustomer, setSelectedLoyalCustomer] = useState<string | null>(null);

  const [form, setForm] = useState({
    title:        "",
    message:      "",
    product_id:   "",
    discount:     "",
    image_url:    "",
    video_url:    "",
    scheduled_at: "",
    expires_at:   "",
  });
  const [selectedCustomers, setSelectedCustomers] = useState<string[]>([]);
  const selectedProduct = products.find(p => p.id === form.product_id) ?? null;
  const [mediaType, setMediaType] = useState<"none" | "image" | "video">("none");

  const fetchAll = useCallback(async () => {
    const [promoRes, custRes, prodRes, loyalRes] = await Promise.allSettled([
      promotionsApi.list(),
      customersApi.list(),
      productsApi.list(),
      couponsApi.loyalCustomers(),
    ]);
    if (promoRes.status === "fulfilled") setPromotions(promoRes.value.data);
    if (custRes.status  === "fulfilled") setCustomers(custRes.value.data);
    if (prodRes.status  === "fulfilled") {
      const list = Array.isArray(prodRes.value.data) ? prodRes.value.data : [];
      setProducts(list.filter((p: Product) => p.is_active));
    }
    if (loyalRes.status === "fulfilled") setLoyalCustomers(loyalRes.value.data);
    setLoading(false);
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const resetForm = () => {
    setForm({ title: "", message: "", product_id: "", discount: "", image_url: "", video_url: "", scheduled_at: "", expires_at: "" });
    setSelectedCustomers([]);
    setMediaType("none");
    setShowForm(false);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedCustomers.length === 0) {
      toast.error("Silakan pilih minimal satu penerima.");
      return;
    }
    await promotionsApi.create({
      title:                  form.title,
      message:                form.message,
      product_id:             form.product_id || null,
      discount_amount:        form.discount ? parseFloat(form.discount) : null,
      image_url:              mediaType === "image" ? form.image_url || null : null,
      video_url:              mediaType === "video" ? form.video_url || null : null,
      recipient_customer_ids: selectedCustomers,
      scheduled_at:           form.scheduled_at || null,
      expires_at:             form.expires_at || null,
    });
    resetForm();
    fetchAll();
  };

  const handleSendNow = async (id: string) => {
    setSending(id);
    try {
      await promotionsApi.sendNow(id, personalize);
      fetchAll();
    } catch (err: any) {
      alert(err?.response?.data?.detail || "Gagal mengirim promosi");
    } finally {
      setSending(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Hapus promosi ini?")) return;
    await promotionsApi.delete(id);
    fetchAll();
  };

  const inputStyle: React.CSSProperties = {
    width: "100%", border: `1px solid ${C.border}`, borderRadius: 12,
    padding: "12px 16px", fontSize: 14, outline: "none", boxSizing: "border-box",
    transition: "border-color 0.2s", fontFamily: "inherit"
  };
  const labelStyle: React.CSSProperties = {
    display: "block", fontSize: 13, fontWeight: 800, color: C.text, marginBottom: 8,
  };

  return (
    <div style={{ maxWidth: 1100, margin: "0 auto", paddingBottom: 40 }}>

      {/* ── Header ── */}
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 32, gap: 16, flexWrap: "wrap" }}>
        <div>
          <h1 style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 32, fontWeight: 800, color: C.text, margin: 0, letterSpacing: "-0.02em", display: "flex", alignItems: "center", gap: 12 }}>
            <Megaphone size={36} color={C.teal} /> Promosi Otomatis
          </h1>
          <p style={{ color: C.muted, fontSize: 15, margin: "6px 0 0", fontWeight: 500 }}>
            Kirim penawaran personalisasi ke pelanggan WhatsApp Anda — teks, foto, atau video
          </p>
        </div>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
          <button onClick={() => setShowImport(!showImport)}
            style={{
              background: C.white, color: C.text, padding: "14px 20px",
              borderRadius: 100, border: `1px solid ${C.border}`, cursor: "pointer", fontWeight: 800, fontSize: 14,
              display: "flex", alignItems: "center", gap: 8, transition: "background 0.2s", boxShadow: "0 2px 4px rgba(0,0,0,0.02)"
            }}
            onMouseEnter={e => e.currentTarget.style.background = C.bg}
            onMouseLeave={e => e.currentTarget.style.background = C.white}
          >
            <ClipboardList size={18} /> Import Kontak
          </button>
          <button onClick={() => setShowForm(!showForm)}
            style={{
              background: C.navy, color: C.white, padding: "14px 24px",
              borderRadius: 100, border: "none", cursor: "pointer", fontWeight: 800, fontSize: 14,
              display: "flex", alignItems: "center", gap: 8, boxShadow: "0 4px 12px rgba(30,41,59,0.15)"
            }}>
            <Plus size={18} /> Promosi Baru
          </button>
        </div>
      </div>

      {/* ── Import Panel ── */}
      {showImport && (
        <div style={{ background: C.white, border: `1px solid ${C.border}`, borderRadius: 24, padding: 32, marginBottom: 28, boxShadow: "0 4px 24px rgba(0,0,0,0.03)" }}>
          <h2 style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 20, fontWeight: 800, color: C.text, margin: "0 0 24px", display: "flex", alignItems: "center", gap: 10 }}>
            <ClipboardList size={24} color={C.teal} /> Import Kontak
          </h2>
          <ImportSection onImported={fetchAll} />
        </div>
      )}

      {/* ── Create Form ── */}
      {showForm && (
        <div style={{ background: C.white, border: `1px solid ${C.border}`, borderRadius: 24, padding: 32, marginBottom: 28, boxShadow: "0 8px 32px rgba(0,0,0,0.04)" }}>
          <h2 style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 22, fontWeight: 800, color: C.text, margin: "0 0 24px" }}>
            Buat Promosi
          </h2>

          {/* Personalize toggle */}
          <div onClick={() => setPersonalize(!personalize)}
            style={{
              border: `2px solid ${personalize ? C.teal : C.border}`,
              borderRadius: 16, padding: "16px 20px",
              background: personalize ? C.tealLight : C.white,
              cursor: "pointer", marginBottom: 24, transition: "all 0.2s",
              display: "flex", alignItems: "center", gap: 16
            }}>
            <div style={{
              width: 48, height: 28, borderRadius: 100,
              background: personalize ? C.teal : C.border, position: "relative", flexShrink: 0,
              transition: "background 0.3s"
            }}>
              <div style={{
                position: "absolute", top: 4, left: personalize ? 24 : 4,
                width: 20, height: 20, borderRadius: "50%", background: C.white,
                transition: "left 0.3s cubic-bezier(0.4, 0.0, 0.2, 1)",
                boxShadow: "0 2px 4px rgba(0,0,0,0.1)"
              }} />
            </div>
            <div>
              <p style={{ margin: 0, fontWeight: 800, fontSize: 15, color: personalize ? C.teal : C.text, display: "flex", alignItems: "center", gap: 8 }}>
                <Sparkles size={18} /> Personalisasi AI per Pelanggan
              </p>
              <p style={{ margin: "4px 0 0", fontSize: 13, color: C.muted, fontWeight: 500 }}>
                Claude menulis pesan unik untuk setiap penerima berdasarkan status dan riwayat interaksi mereka.
              </p>
            </div>
          </div>

          <form onSubmit={handleCreate}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 340px", gap: 40 }}>

              {/* Left column */}
              <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
                <div>
                  <label style={labelStyle}>Judul Promosi</label>
                  <input style={inputStyle}
                    placeholder="Contoh: Promo Akhir Pekan - Diskon Rp 10.000"
                    value={form.title} onChange={e => setForm({ ...form, title: e.target.value })}
                    onFocus={e => e.target.style.borderColor = C.teal} onBlur={e => e.target.style.borderColor = C.border} required />
                </div>

                <div>
                  <label style={labelStyle}>Pesan WhatsApp</label>
                  <textarea style={{ ...inputStyle, resize: "none", height: 120 }}
                    placeholder="Nikmati penawaran spesial kami akhir pekan ini!"
                    value={form.message} onChange={e => setForm({ ...form, message: e.target.value })}
                    onFocus={e => e.target.style.borderColor = C.teal} onBlur={e => e.target.style.borderColor = C.border} required />
                  <p style={{ margin: "6px 0 0", fontSize: 12, color: C.muted, fontWeight: 600 }}>{form.message.length} karakter</p>
                </div>

                <div>
                  <label style={labelStyle}>
                    Produk yang Dipromosikan <span style={{ color: C.muted, fontWeight: 500 }}>(opsional)</span>
                  </label>
                  <select style={{ ...inputStyle, background: C.white }}
                    value={form.product_id} onChange={e => setForm({ ...form, product_id: e.target.value })}
                    onFocus={e => e.target.style.borderColor = C.teal} onBlur={e => e.target.style.borderColor = C.border}>
                    <option value="">— Pilih Produk —</option>
                    {products.map(p => (
                      <option key={p.id} value={p.id}>{p.name} — Rp {Number(p.price).toLocaleString("id-ID")}</option>
                    ))}
                  </select>
                </div>

                {form.product_id && (
                  <div>
                    <label style={labelStyle}>Potongan Harga Tetap (Rp)</label>
                    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                      <input type="number" min="0"
                        style={{ width: 180, border: `1px solid ${C.border}`, borderRadius: 12, padding: "12px 16px", fontSize: 14, outline: "none", transition: "border-color 0.2s", fontFamily: "inherit" }}
                        placeholder="10000" value={form.discount} onChange={e => setForm({ ...form, discount: e.target.value })}
                        onFocus={e => e.target.style.borderColor = C.teal} onBlur={e => e.target.style.borderColor = C.border} />
                      <span style={{ fontSize: 13, color: C.muted, fontWeight: 600 }}>Rupiah potongan</span>
                      {form.discount && selectedProduct && (
                        <span style={{ fontSize: 14, fontWeight: 800, color: C.emerald, background: C.emeraldLight, padding: "6px 12px", borderRadius: 100 }}>
                          → Rp {Math.max(Number(selectedProduct.price) - parseFloat(form.discount), 0).toLocaleString("id-ID")}
                        </span>
                      )}
                    </div>
                  </div>
                )}

                {/* Media type selector */}
                <div>
                  <label style={labelStyle}>Media Lampiran</label>
                  <div style={{ display: "flex", gap: 12, marginBottom: 16 }}>
                    {(["none", "image", "video"] as const).map(t => (
                      <button key={t} type="button"
                        onClick={() => { setMediaType(t); setForm({ ...form, image_url: "", video_url: "" }); }}
                        style={{
                          flex: 1, padding: "12px", borderRadius: 12, border: "2px solid",
                          borderColor: mediaType === t ? C.teal : C.border,
                          background: mediaType === t ? C.tealLight : C.white,
                          color: mediaType === t ? C.teal : C.text,
                          fontWeight: 800, fontSize: 13, cursor: "pointer", transition: "all 0.2s",
                          display: "flex", alignItems: "center", justifyContent: "center", gap: 8
                        }}>
                        {t === "none" ? <><FileText size={16} /> Teks Saja</> : t === "image" ? <><ImageIcon size={16} /> Foto</> : <><Video size={16} /> Video</>}
                      </button>
                    ))}
                  </div>

                  {mediaType === "image" && (
                    <ImageUploadField value={form.image_url} onChange={url => setForm({ ...form, image_url: url })} />
                  )}
                  {mediaType === "video" && (
                    <VideoUploadField value={form.video_url} onChange={url => setForm({ ...form, video_url: url })} />
                  )}
                </div>

                {/* Dates */}
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                  <div>
                    <label style={labelStyle}>
                      <span style={{ display: "flex", alignItems: "center", gap: 6 }}><Calendar size={14} /> Mulai Kirim</span>
                      <span style={{ color: C.muted, fontWeight: 500, fontSize: 12, display: "block", marginTop: 4 }}>(opsional - kirim otomatis)</span>
                    </label>
                    <input type="datetime-local" style={{ ...inputStyle }}
                      value={form.scheduled_at} onChange={e => setForm({ ...form, scheduled_at: e.target.value })}
                      onFocus={e => e.target.style.borderColor = C.teal} onBlur={e => e.target.style.borderColor = C.border} />
                  </div>
                  <div>
                    <label style={labelStyle}>
                      <span style={{ display: "flex", alignItems: "center", gap: 6 }}><Clock size={14} /> Akhir Promosi</span>
                      <span style={{ color: C.muted, fontWeight: 500, fontSize: 12, display: "block", marginTop: 4 }}>(opsional - kedaluwarsa)</span>
                    </label>
                    <input type="datetime-local" style={{ ...inputStyle }}
                      value={form.expires_at} onChange={e => setForm({ ...form, expires_at: e.target.value })}
                      onFocus={e => e.target.style.borderColor = C.teal} onBlur={e => e.target.style.borderColor = C.border} />
                  </div>
                </div>

                {/* Recipients */}
                <div>
                  <label style={labelStyle}>
                    Pilih Penerima <span style={{ color: C.red }}>*</span>
                  </label>
                  {customers.length === 0 ? (
                    <div style={{ padding: "20px", background: C.bg, borderRadius: 12, border: `1px solid ${C.border}` }}>
                      <p style={{ color: C.muted, fontSize: 13, margin: 0, fontWeight: 600 }}>
                        Belum ada pelanggan. Mereka akan muncul setelah mengirim pesan ke WhatsApp Anda.
                      </p>
                    </div>
                  ) : (
                    <CustomerPicker customers={customers} selected={selectedCustomers} onChange={setSelectedCustomers} />
                  )}
                </div>
              </div>

              {/* Right column: preview */}
              <div style={{ position: "sticky", top: 24, alignSelf: "start" }}>
                <MessagePreview
                  message={form.message}
                  product={selectedProduct}
                  discount={form.discount}
                  imageUrl={form.image_url}
                  videoUrl={form.video_url}
                />
                <div style={{ marginTop: 20, display: "flex", flexDirection: "column", gap: 10 }}>
                  {selectedCustomers.length > 0 && (
                    <div style={{ background: C.emeraldLight, border: `1px solid ${C.emeraldBorder}`, borderRadius: 12, padding: "12px 16px" }}>
                      <p style={{ margin: 0, fontSize: 13, color: C.emerald, fontWeight: 800, display: "flex", alignItems: "center", gap: 8 }}>
                        <CheckCircle size={16} /> {selectedCustomers.length} pelanggan dipilih
                      </p>
                    </div>
                  )}
                  {form.expires_at && (
                    <div style={{ background: C.orangeLight, border: `1px solid ${C.orangeBorder}`, borderRadius: 12, padding: "12px 16px" }}>
                      <p style={{ margin: 0, fontSize: 13, color: C.orange, fontWeight: 800, display: "flex", alignItems: "center", gap: 8 }}>
                        <Clock size={16} /> Berakhir {new Date(form.expires_at).toLocaleString("id-ID")}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>{/* end grid */}

            <div style={{ display: "flex", gap: 16, marginTop: 40, paddingTop: 24, borderTop: `1px solid ${C.border}` }}>
              <button type="submit"
                style={{ background: C.teal, color: C.white, padding: "14px 32px", borderRadius: 100, border: "none", cursor: "pointer", fontWeight: 800, fontSize: 15, display: "flex", alignItems: "center", gap: 8, boxShadow: "0 4px 12px rgba(13,148,136,0.2)" }}>
                <Megaphone size={18} /> Buat Promosi
              </button>
              <button type="button" onClick={resetForm}
                style={{ background: C.bg, color: C.text, padding: "14px 28px", borderRadius: 100, border: `1px solid ${C.border}`, cursor: "pointer", fontWeight: 800, fontSize: 15 }}>
                Batal
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ── Promotion List ── */}
      {loading ? (
        <div style={{ textAlign: "center", padding: "80px 0", color: C.muted, display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
          <Clock size={32} className="animate-spin" />
          <span style={{ fontWeight: 600 }}>Memuat promosi…</span>
        </div>
      ) : promotions.length === 0 ? (
        <div style={{ textAlign: "center", padding: "80px 20px", background: C.white, border: `2px dashed ${C.border}`, borderRadius: 24 }}>
          <Inbox size={48} color={C.muted} style={{ margin: "0 auto 16px", display: "block", opacity: 0.5 }} strokeWidth={1.5} />
          <p style={{ fontWeight: 800, color: C.text, fontSize: 18, margin: "0 0 8px" }}>Belum ada promosi saat ini</p>
          <p style={{ color: C.muted, fontSize: 15, margin: 0, fontWeight: 500 }}>Mulai buat kampanye WhatsApp pertama Anda untuk pelanggan.</p>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {promotions.map(p => {
            const cfg = STATUS_CONFIG[p.status] ?? STATUS_CONFIG.draft;
            const expired = isExpired(p.expires_at);
            const videoUrl = (p as any).video_url as string | null;
            const hasVideo = !!videoUrl;
            const recipientCount = (() => {
              try { return p.recipient_customer_ids ? JSON.parse(p.recipient_customer_ids).length : 0; }
              catch { return 0; }
            })();

            return (
              <div key={p.id} style={{
                background: C.white,
                border: `1px solid ${expired ? C.redBorder : C.border}`,
                borderRadius: 24, padding: "24px", display: "flex", gap: 24,
                opacity: expired ? 0.85 : 1,
                boxShadow: "0 4px 24px rgba(0,0,0,0.02)", transition: "transform 0.2s, box-shadow 0.2s"
              }}>
                {/* Thumbnail */}
                {hasVideo ? (
                  <VideoThumbnail url={videoUrl!} />
                ) : p.product?.image_url ? (
                  <img src={p.product.image_url} alt={p.product.name}
                    style={{ width: 80, height: 80, borderRadius: 16, objectFit: "cover", flexShrink: 0, border: `1px solid ${C.border}` }} />
                ) : (
                  <div style={{ width: 80, height: 80, borderRadius: 16, background: C.bg, border: `1px solid ${C.border}`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                    <Megaphone size={32} color={C.muted} opacity={0.6} />
                  </div>
                )}

                <div style={{ flex: 1 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 8, flexWrap: "wrap" }}>
                    <span style={{ fontWeight: 800, fontSize: 18, color: C.text }}>{p.title}</span>
                    <span style={{ fontSize: 12, fontWeight: 800, padding: "4px 12px", borderRadius: 100, background: cfg.bg, color: cfg.color, border: `1px solid ${cfg.color}30` }}>
                      {cfg.label}
                    </span>
                    {hasVideo && (
                      <span style={{ fontSize: 12, fontWeight: 800, padding: "4px 12px", borderRadius: 100, background: C.blueLight, color: C.blue, border: `1px solid ${C.blueBorder}`, display: "flex", alignItems: "center", gap: 6 }}>
                        <Clapperboard size={14} /> {detectVideoType(videoUrl!) === "youtube" ? "YouTube" : detectVideoType(videoUrl!) === "vimeo" ? "Vimeo" : "Video"}
                      </span>
                    )}
                    {expired && (
                      <span style={{ fontSize: 12, fontWeight: 800, padding: "4px 12px", borderRadius: 100, background: C.redLight, color: C.red, border: `1px solid ${C.redBorder}`, display: "flex", alignItems: "center", gap: 6 }}>
                        <AlertTriangle size={14} /> Kedaluwarsa
                      </span>
                    )}
                  </div>

                  {p.product && (
                    <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
                      <span style={{ fontSize: 13, fontWeight: 800, color: C.text, display: "flex", alignItems: "center", gap: 6 }}>
                        <ShoppingBag size={14} color={C.teal} /> {p.product.name}
                      </span>
                      {p.discount_amount && (
                        <span style={{ fontSize: 12, fontWeight: 900, background: C.emeraldLight, color: C.emerald, padding: "2px 10px", borderRadius: 100, border: `1px solid ${C.emeraldBorder}` }}>
                          -Rp {Number(p.discount_amount).toLocaleString("id-ID")}
                        </span>
                      )}
                    </div>
                  )}

                  <p style={{ margin: "0 0 12px", fontSize: 14, color: C.muted, lineHeight: 1.6, maxWidth: 600 }}>
                    {p.message.length > 120 ? p.message.slice(0, 120) + "…" : p.message}
                  </p>

                  {/* Delivery stats */}
                  <div style={{ display: "flex", gap: 16, flexWrap: "wrap", fontSize: 12, color: C.muted, fontWeight: 600 }}>
                    {p.scheduled_at && (
                      <span style={{ display: "flex", alignItems: "center", gap: 6 }}><Calendar size={14} /> Dikirim: {new Date(p.scheduled_at).toLocaleString("id-ID")}</span>
                    )}
                    {p.expires_at && (
                      <span style={{ color: expired ? C.red : C.orange, display: "flex", alignItems: "center", gap: 6 }}>
                        <Clock size={14} /> {expired ? "Kedaluwarsa" : "Berakhir"} {new Date(p.expires_at).toLocaleString("id-ID")}
                      </span>
                    )}
                    <span style={{ display: "flex", alignItems: "center", gap: 6 }}><Users size={14} /> {p.status === "sent" ? p.recipient_count : recipientCount} penerima</span>
                    {p.status === "sent" && (
                      <span style={{ color: C.emerald, display: "flex", alignItems: "center", gap: 6 }}>
                        <CheckCircle size={14} /> {p.delivered_count} terkirim
                        {p.recipient_count > 0 && ` (${Math.round(p.delivered_count / p.recipient_count * 100)}%)`}
                      </span>
                    )}
                    <span>Dibuat {new Date(p.created_at).toLocaleDateString("id-ID")}</span>
                  </div>

                  {/* Analytics row */}
                  <PromotionAnalyticsRow promotion={p} />
                </div>

                {p.status !== "sent" && p.status !== "sending" && (
                  <div style={{ display: "flex", flexDirection: "column", gap: 10, flexShrink: 0, justifyContent: "center" }}>
                    {!expired && (
                      <button onClick={() => handleSendNow(p.id)} disabled={sending === p.id}
                        style={{ background: C.navy, color: C.white, padding: "12px 20px", borderRadius: 100, border: "none", cursor: "pointer", fontWeight: 800, fontSize: 13, opacity: sending === p.id ? 0.7 : 1, whiteSpace: "nowrap", display: "flex", alignItems: "center", justifyContent: "center", gap: 8, boxShadow: "0 4px 12px rgba(30,41,59,0.15)" }}>
                        {sending === p.id ? <><Clock size={16} className="animate-spin" /> Mengirim…</> : <><Send size={16} /> Kirim Sekarang</>}
                      </button>
                    )}
                    <button onClick={() => handleDelete(p.id)}
                      style={{ background: C.white, color: C.red, padding: "12px 20px", borderRadius: 100, border: `1px solid ${C.redBorder}`, cursor: "pointer", fontWeight: 800, fontSize: 13, display: "flex", alignItems: "center", justifyContent: "center", gap: 8, transition: "background 0.2s" }}
                      onMouseEnter={e => e.currentTarget.style.background = C.redLight}
                      onMouseLeave={e => e.currentTarget.style.background = C.white}
                    >
                      <Trash2 size={16} /> Hapus
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* ── Loyal Customers Panel ── */}
      {loyalCustomers.length > 0 && (
        <div style={{ marginTop: 32, background: C.white, border: `1px solid ${C.border}`, borderRadius: 24, padding: 32, boxShadow: "0 4px 24px rgba(0,0,0,0.02)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 8 }}>
            <div style={{ width: 40, height: 40, borderRadius: 12, background: C.purpleLight, border: `1px solid ${C.purpleBorder}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Users size={20} color={C.purple} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 18, fontWeight: 800, color: C.text }}>Pelanggan Paling Setia</h3>
              <p style={{ margin: "4px 0 0", fontSize: 13, color: C.muted, fontWeight: 500 }}>Klik pelanggan lalu buat promosi khusus untuk mereka</p>
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 12, margin: "20px 0" }}>
            {loyalCustomers.map(c => (
              <div key={c.id}
                onClick={() => setSelectedLoyalCustomer(selectedLoyalCustomer === c.id ? null : c.id)}
                style={{
                  display: "flex", alignItems: "center", justifyContent: "space-between",
                  padding: "14px 18px", borderRadius: 14, cursor: "pointer", transition: "all 0.2s",
                  border: `2px solid ${selectedLoyalCustomer === c.id ? C.purple : C.border}`,
                  background: selectedLoyalCustomer === c.id ? C.purpleLight : C.white,
                }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ margin: 0, fontWeight: 800, color: C.text, fontSize: 14, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {c.name ?? "Tanpa Nama"}
                  </p>
                  <p style={{ margin: "3px 0 0", fontSize: 12, color: C.muted, fontWeight: 600 }}>
                    +{c.phone.split("@")[0]}
                    <span style={{ color: C.teal, fontWeight: 800, marginLeft: 6 }}>· {c.order_count} pesanan</span>
                  </p>
                </div>
                <div style={{
                  width: 22, height: 22, borderRadius: 6, marginLeft: 12, flexShrink: 0,
                  border: `2px solid ${selectedLoyalCustomer === c.id ? C.purple : C.border}`,
                  background: selectedLoyalCustomer === c.id ? C.purple : "transparent",
                  display: "flex", alignItems: "center", justifyContent: "center", transition: "all 0.2s"
                }}>
                  {selectedLoyalCustomer === c.id && <CheckSquare size={12} color={C.white} />}
                </div>
              </div>
            ))}
          </div>

          {selectedLoyalCustomer && (
            <div style={{
              background: C.purpleLight, border: `1px solid ${C.purpleBorder}`,
              borderRadius: 14, padding: "14px 20px",
              display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, flexWrap: "wrap"
            }}>
              <p style={{ margin: 0, fontSize: 14, color: C.purple, fontWeight: 700 }}>
                ✅ 1 pelanggan setia dipilih — buat promosi khusus untuknya
              </p>
              <button
                onClick={() => {
                  setSelectedCustomers([selectedLoyalCustomer]);
                  setShowForm(true);
                  setSelectedLoyalCustomer(null);
                  setTimeout(() => window.scrollTo({ top: 0, behavior: "smooth" }), 100);
                }}
                style={{
                  padding: "10px 20px", background: C.purple, color: C.white,
                  border: "none", borderRadius: 100, fontWeight: 800, fontSize: 13,
                  cursor: "pointer", whiteSpace: "nowrap",
                  display: "flex", alignItems: "center", gap: 8,
                  boxShadow: "0 4px 12px rgba(139,92,246,0.25)"
                }}
              >
                <Megaphone size={15} /> Buat Promosi Khusus
              </button>
            </div>
          )}
        </div>
      )}

    </div>
  );
}