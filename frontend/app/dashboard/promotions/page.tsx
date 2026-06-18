"use client";
import { useState, useEffect, useCallback, useRef } from "react";
import { Promotion, Customer, Product } from "@/types";
import { promotionsApi, customersApi, productsApi, uploadApi } from "@/lib/api";
import { PROMOTION_STATUS_CONFIG as STATUS_CONFIG } from "@/lib/status-config";

const G    = "#1B4332";
const GOLD = "#D4AF37";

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
        style={{ width: "100%", borderRadius: 8, border: "none", ...style }}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
      />
    );
  }

  if (type === "direct") {
    return (
      <video controls style={{ width: "100%", borderRadius: 8, ...style }}>
        <source src={url} />
        Browser Anda tidak mendukung pemutaran video.
      </video>
    );
  }

  return (
    <div style={{
      width: "100%", borderRadius: 8, background: "#1a1a2e",
      display: "flex", flexDirection: "column", alignItems: "center",
      justifyContent: "center", gap: 8, padding: "20px 12px",
      ...style,
    }}>
      <span style={{ fontSize: 32 }}>🎬</span>
      <a href={url} target="_blank" rel="noopener noreferrer"
        style={{ color: "#60A5FA", fontSize: 12, textAlign: "center", wordBreak: "break-all" }}>
        Buka Video ↗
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
    <div style={{ border: "1px solid #D1D5DB", borderRadius: 12, overflow: "hidden" }}>
      <div style={{ padding: "10px 12px", borderBottom: "1px solid #E5E7EB", display: "flex", gap: 10, alignItems: "center", background: "#F9FAFB" }}>
        <input
          placeholder="Cari pelanggan…"
          value={search}
          onChange={e => setSearch(e.target.value)}
          style={{ flex: 1, border: "1px solid #D1D5DB", borderRadius: 8, padding: "7px 10px", fontSize: 13, outline: "none" }}
        />
        <button type="button" onClick={toggleAll}
          style={{ fontSize: 12, fontWeight: 700, color: G, background: "none", border: "none", cursor: "pointer", whiteSpace: "nowrap" }}>
          {selected.length === customers.length ? "Hapus Semua" : "Pilih Semua"}
        </button>
      </div>
      <div style={{ maxHeight: 220, overflowY: "auto" }}>
        {filtered.length === 0 ? (
          <p style={{ textAlign: "center", padding: "20px", color: "#9CA3AF", fontSize: 13, margin: 0 }}>
            Pelanggan tidak ditemukan
          </p>
        ) : filtered.map(c => {
          const checked = selected.includes(c.id);
          return (
            <div key={c.id} onClick={() => toggle(c.id)} style={{
              display: "flex", alignItems: "center", gap: 12, padding: "10px 14px",
              cursor: "pointer", borderBottom: "1px solid #F3F4F6",
              background: checked ? "#F0FDF4" : "white",
            }}>
              <div style={{
                width: 18, height: 18, borderRadius: 5,
                border: `2px solid ${checked ? G : "#D1D5DB"}`,
                background: checked ? G : "white",
                display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
              }}>
                {checked && <span style={{ color: "white", fontSize: 11, fontWeight: 900 }}>✓</span>}
              </div>
              <div style={{ flex: 1 }}>
                <p style={{ margin: 0, fontWeight: 700, fontSize: 13, color: G }}>
                  {c.display_name ?? "Pelanggan Tanpa Nama"}
                </p>
                <p style={{ margin: 0, fontSize: 11, color: "#9CA3AF" }}>
                  +{c.whatsapp_phone.split("@")[0]}
                </p>
              </div>
            </div>
          );
        })}
      </div>
      <div style={{ padding: "8px 14px", background: "#F9FAFB", borderTop: "1px solid #E5E7EB" }}>
        <span style={{ fontSize: 12, color: "#6B7280", fontWeight: 700 }}>
          {selected.length} pelanggan dipilih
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
    <div style={{ background: "#ECE5DD", borderRadius: 14, padding: 16 }}>
      <p style={{ margin: "0 0 8px", fontSize: 10, fontWeight: 700, color: "#6B7280", textTransform: "uppercase" }}>
        Pratinjau WhatsApp
      </p>
      <div style={{ background: "white", borderRadius: 10, padding: "12px 14px", maxWidth: 300, boxShadow: "0 1px 3px rgba(0,0,0,0.1)" }}>
        {effectiveVideo ? (
          <div style={{ marginBottom: 10 }}>
            <VideoPlayer url={effectiveVideo} style={{ minHeight: 160 }} />
            {videoType === "unknown" && (
              <p style={{ margin: "4px 0 0", fontSize: 11, color: "#D97706" }}>
                ⚠️ Format tidak dikenali — akan dikirim sebagai tautan
              </p>
            )}
          </div>
        ) : effectiveImage ? (
          <img src={effectiveImage} alt="promo"
            style={{ width: "100%", borderRadius: 8, marginBottom: 10, objectFit: "cover", maxHeight: 160 }} />
        ) : null}

        <p style={{ margin: 0, fontSize: 13, color: "#111", lineHeight: 1.6, whiteSpace: "pre-wrap" }}>
          {message || "Pesan Anda akan muncul di sini…"}
        </p>

        {product && (
          <div style={{ marginTop: 10, paddingTop: 10, borderTop: "1px solid #F3F4F6" }}>
            <p style={{ margin: "0 0 2px", fontWeight: 800, fontSize: 13, color: G }}>🛍️ {product.name}</p>
            {discountNum > 0 ? (
              <p style={{ margin: 0, fontSize: 13 }}>
                <span style={{ textDecoration: "line-through", color: "#9CA3AF" }}>
                  Rp {Number(product.price).toLocaleString("id-ID")}
                </span>
                {" → "}
                <span style={{ fontWeight: 800, color: "#059669" }}>
                  Rp {Math.max(Number(product.price) - discountNum, 0).toLocaleString("id-ID")}
                </span>
              </p>
            ) : (
              <p style={{ margin: 0, fontSize: 13, fontWeight: 700 }}>
                Rp {Number(product.price).toLocaleString("id-ID")}
              </p>
            )}
          </div>
        )}
        <p style={{ margin: "8px 0 0", fontSize: 10, color: "#9CA3AF", textAlign: "right" }}>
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
        style={{ width: 72, height: 72, borderRadius: 12, objectFit: "cover", flexShrink: 0 }}
      />
    );
  }
  return (
    <div style={{ width: 72, height: 72, borderRadius: 12, background: "#1a1a2e", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 28, flexShrink: 0 }}>
      🎬
    </div>
  );
}

// ── Analytics Row ─────────────────────────────────────────────────────────────
function PromotionAnalyticsRow({ promotion }: { promotion: Promotion }) {
  const sent       = promotion.status === "sent" ? promotion.recipient_count : (() => {
    try { return promotion.recipient_customer_ids ? JSON.parse(promotion.recipient_customer_ids).length : 0; }
    catch { return 0; }
  })();
  const purchases  = promotion.resulted_in_purchase ?? 0;
  const acquired   = promotion.customers_acquired   ?? 0;
  const hasCoupon  = !!promotion.coupon_id;

  const convRate = sent > 0 && purchases > 0
    ? Math.round((purchases / sent) * 100)
    : null;

  // Only render the analytics row when the promo has been sent OR has any analytics data
  const hasData = promotion.status === "sent" || purchases > 0 || acquired > 0 || hasCoupon;
  if (!hasData) return null;

  return (
    <div style={{
      display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap",
      marginTop: 10, paddingTop: 10,
      borderTop: "1px solid #F3F4F6",
    }}>
      {/* Sent count */}
      <span style={{ fontSize: 12, color: "#6B7280", display: "flex", alignItems: "center", gap: 4 }}>
        <span>📨</span>
        <strong style={{ color: "#374151" }}>{sent}</strong> dikirim
      </span>

      {/* Purchases */}
      <span style={{ fontSize: 12, color: "#6B7280", display: "flex", alignItems: "center", gap: 4 }}>
        <span>✅</span>
        <strong style={{ color: "#059669" }}>{purchases}</strong> pembelian
      </span>

      {/* New customers */}
      <span style={{ fontSize: 12, color: "#6B7280", display: "flex", alignItems: "center", gap: 4 }}>
        <span>👥</span>
        <strong style={{ color: "#2563EB" }}>{acquired}</strong> pelanggan baru
      </span>

      {/* Coupon badge */}
      {hasCoupon && (
        <span style={{
          fontSize: 11, fontWeight: 700,
          background: "#FEF9C3", color: "#854D0E",
          border: "1px solid #FDE68A",
          padding: "2px 8px", borderRadius: 100,
          display: "flex", alignItems: "center", gap: 4,
        }}>
          🎟️ Kupon terlampir
        </span>
      )}

      {/* Conversion rate badge */}
      {convRate !== null && (
        <span style={{
          fontSize: 11, fontWeight: 800,
          background: convRate >= 10 ? "#DCFCE7" : convRate >= 5 ? "#FEF9C3" : "#FEE2E2",
          color:      convRate >= 10 ? "#166534" : convRate >= 5 ? "#854D0E" : "#991B1B",
          border: `1px solid ${convRate >= 10 ? "#BBF7D0" : convRate >= 5 ? "#FDE68A" : "#FCA5A5"}`,
          padding: "2px 10px", borderRadius: 100,
        }}>
          📈 Konversi {convRate}%
        </span>
      )}
    </div>
  );
}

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
    <div style={{ textAlign: "center", padding: "20px 0" }}>
      <p style={{ fontSize: 32, margin: "0 0 8px" }}>✅</p>
      <p style={{ fontWeight: 800, color: G, margin: "0 0 4px" }}>{result.created} kontak baru ditambahkan</p>
      <p style={{ color: "#9CA3AF", fontSize: 13 }}>{result.skipped} sudah ada (dilewati)</p>
    </div>
  ) : (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <p style={{ margin: 0, fontSize: 13, color: "#6B7280" }}>
        Upload file CSV dengan kolom <strong>name</strong> dan <strong>phone</strong> (atau <strong>nama</strong> / <strong>nomor</strong>).
        Nomor 08xx otomatis dikonversi. Duplikat dilewati.
      </p>
      <div onClick={() => fileRef.current?.click()}
        style={{ border: "2px dashed #D1D5DB", borderRadius: 12, padding: "24px", textAlign: "center", cursor: "pointer", background: file ? "#F0FDF4" : "#F9FAFB" }}>
        <input ref={fileRef} type="file" accept=".csv" style={{ display: "none" }}
          onChange={e => setFile(e.target.files?.[0] || null)} />
        {file
          ? <p style={{ margin: 0, fontWeight: 700, color: G }}>📄 {file.name}</p>
          : <p style={{ margin: 0, color: "#9CA3AF" }}>Klik untuk pilih file CSV</p>}
      </div>
      <a href="data:text/csv;charset=utf-8,name,phone%0ABudi%20Santoso,08123456789"
        download="template_kontak.csv"
        style={{ fontSize: 12, color: G }}>⬇ Download template CSV</a>
      {error && <p style={{ color: "#DC2626", fontSize: 13, margin: 0 }}>{error}</p>}
      <button onClick={handleImport} disabled={loading}
        style={{ background: G, color: "#fff", padding: "10px 24px", borderRadius: 10, border: "none", cursor: "pointer", fontWeight: 800, fontSize: 14, alignSelf: "flex-start", opacity: loading ? 0.6 : 1 }}>
        {loading ? "Mengimpor…" : "Import Sekarang"}
      </button>
    </div>
  );
}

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
          border: "2px dashed #D1D5DB", borderRadius: 12, padding: "20px",
          textAlign: "center", cursor: "pointer",
          background: value ? "#F0FDF4" : "#F9FAFB",
        }}>
        {uploading ? (
          <p style={{ margin: 0, color: "#9CA3AF", fontSize: 13 }}>Mengupload…</p>
        ) : value ? (
          <div>
            <img src={value} alt="preview"
              style={{ maxHeight: 120, borderRadius: 8, objectFit: "cover", marginBottom: 8 }} />
            <p style={{ margin: 0, fontSize: 12, color: G, fontWeight: 700 }}>Klik untuk ganti foto</p>
          </div>
        ) : (
          <div>
            <p style={{ margin: "0 0 4px", fontWeight: 700, color: "#374151" }}>📸 Klik untuk upload foto</p>
            <p style={{ margin: 0, fontSize: 12, color: "#9CA3AF" }}>JPG, PNG, WebP — maks 5MB</p>
          </div>
        )}
      </div>
      {error && <p style={{ color: "#DC2626", fontSize: 12, margin: "4px 0 0" }}>{error}</p>}
    </div>
  );
}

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
          border: "2px dashed #D1D5DB", borderRadius: 12, padding: "24px",
          textAlign: "center", cursor: uploading ? "default" : "pointer",
          background: value ? "#F0FDF4" : "#F9FAFB",
        }}>
        {uploading ? (
          <div>
            <p style={{ margin: "0 0 10px", fontWeight: 700, color: "#374151" }}>Mengupload video…</p>
            <div style={{ background: "#E5E7EB", borderRadius: 100, height: 8, overflow: "hidden" }}>
              <div style={{
                height: "100%", borderRadius: 100, background: G,
                width: `${progress}%`, transition: "width 0.3s",
              }} />
            </div>
            <p style={{ margin: "6px 0 0", fontSize: 12, color: "#9CA3AF" }}>{progress}%</p>
          </div>
        ) : value ? (
          <div>
            <p style={{ margin: "0 0 6px", fontSize: 28 }}>🎬</p>
            <p style={{ margin: "0 0 4px", fontWeight: 700, color: G, fontSize: 13 }}>Video siap dikirim</p>
            <p style={{ margin: 0, fontSize: 12, color: "#9CA3AF", wordBreak: "break-all" }}>
              {value.split("/").pop()}
            </p>
            <p style={{ margin: "6px 0 0", fontSize: 12, color: G, fontWeight: 700 }}>Klik untuk ganti video</p>
          </div>
        ) : (
          <div>
            <p style={{ margin: "0 0 4px", fontWeight: 700, color: "#374151" }}>🎬 Klik untuk upload video</p>
            <p style={{ margin: 0, fontSize: 12, color: "#9CA3AF" }}>MP4, MOV, WebM — maks 50MB</p>
          </div>
        )}
      </div>
      {error && <p style={{ color: "#DC2626", fontSize: 12, margin: "4px 0 0" }}>{error}</p>}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
export default function PromotionsPage() {
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [customers,  setCustomers]  = useState<Customer[]>([]);
  const [products,   setProducts]   = useState<Product[]>([]);
  const [loading,    setLoading]    = useState(true);
  const [showForm,   setShowForm]   = useState(false);
  const [sending,    setSending]    = useState<string | null>(null);
  const [showImport,   setShowImport]   = useState(false);
  const [personalize,  setPersonalize]  = useState(false);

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
    const [promoRes, custRes, prodRes] = await Promise.allSettled([
      promotionsApi.list(),
      customersApi.list(),
      productsApi.list(),
    ]);
    if (promoRes.status === "fulfilled") setPromotions(promoRes.value.data);
    if (custRes.status  === "fulfilled") setCustomers(custRes.value.data);
    if (prodRes.status  === "fulfilled") {
      const list = Array.isArray(prodRes.value.data) ? prodRes.value.data : [];
      setProducts(list.filter((p: Product) => p.is_active));
    }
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
      alert("Silakan pilih minimal satu penerima.");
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
    width: "100%", border: "1px solid #D1D5DB", borderRadius: 10,
    padding: "10px 14px", fontSize: 14, outline: "none", boxSizing: "border-box",
  };
  const labelStyle: React.CSSProperties = {
    display: "block", fontSize: 13, fontWeight: 700, color: "#374151", marginBottom: 6,
  };

  return (
    <div style={{ maxWidth: 960, margin: "0 auto" }}>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 28, gap: 16, flexWrap: "wrap" }}>
        <div>
          <h1 style={{ fontFamily: "'Baloo 2'", fontSize: 26, fontWeight: 800, color: G, margin: 0 }}>
            📢 Promosi Otomatis
          </h1>
          <p style={{ color: "#9CA3AF", fontSize: 14, margin: "4px 0 0" }}>
            Kirim penawaran personalisasi ke pelanggan WhatsApp Anda — teks, foto, atau video
          </p>
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button onClick={() => setShowImport(!showImport)}
            style={{
              background: "#F0FDF4", color: G, padding: "12px 18px",
              borderRadius: 12, border: "none", cursor: "pointer", fontWeight: 700, fontSize: 14
            }}>
            📋 Import Kontak
          </button>
          <button onClick={() => setShowForm(!showForm)}
            style={{ background: G, color: "#fff", padding: "12px 22px", borderRadius: 12, border: "none", cursor: "pointer", fontWeight: 800, fontSize: 14 }}>
            + Promosi Baru
          </button>
        </div>
      </div>

      {showImport && (
        <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 20, padding: 28, marginBottom: 24 }}>
          <h2 style={{ fontFamily: "'Baloo 2'", fontSize: 18, fontWeight: 800, color: G, margin: "0 0 20px" }}>
            📋 Import Kontak
          </h2>
          <ImportSection onImported={fetchAll} />
        </div>
      )}

      {/* Form */}
      {showForm && (
        <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 20, padding: 28, marginBottom: 24 }}>
          <h2 style={{ fontFamily: "'Baloo 2'", fontSize: 18, fontWeight: 800, color: G, margin: "0 0 24px" }}>
            Buat Promosi
          </h2>
          <div onClick={() => setPersonalize(!personalize)}
            style={{
              border: `2px solid ${personalize ? G : "#E5E7EB"}`,
              borderRadius: 14, padding: "14px 18px",
              background: personalize ? "#F0FDF4" : "#F9FAFB",
              cursor: "pointer", marginBottom: 4,
            }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <div style={{
                width: 42, height: 24, borderRadius: 12,
                background: personalize ? G : "#D1D5DB", position: "relative", flexShrink: 0,
              }}>
                <div style={{
                  position: "absolute", top: 3, left: personalize ? 20 : 3,
                  width: 18, height: 18, borderRadius: "50%", background: "white",
                  transition: "left 0.2s",
                }} />
              </div>
              <div>
                <p style={{ margin: 0, fontWeight: 800, fontSize: 14, color: personalize ? G : "#374151" }}>
                  ✨ Personalisasi AI per Pelanggan
                </p>
                <p style={{ margin: "2px 0 0", fontSize: 12, color: "#6B7280" }}>
                  Claude menulis pesan unik untuk setiap penerima berdasarkan status pendaftaran mereka
                </p>
              </div>
            </div>
          </div>
          <form onSubmit={handleCreate}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 320px", gap: 28 }}>

              {/* Left column */}
              <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
                <div>
                  <label style={labelStyle}>Judul</label>
                  <input style={inputStyle}
                    placeholder="Contoh: Promo Akhir Pekan - Diskon Rp 10.000"
                    value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} required />
                </div>

                <div>
                  <label style={labelStyle}>Pesan WhatsApp</label>
                  <textarea style={{ ...inputStyle, resize: "none", height: 90 }}
                    placeholder="🎉 Nikmati penawaran spesial kami akhir pekan ini!"
                    value={form.message} onChange={e => setForm({ ...form, message: e.target.value })} required />
                  <p style={{ margin: "4px 0 0", fontSize: 12, color: "#9CA3AF" }}>{form.message.length} karakter</p>
                </div>

                <div>
                  <label style={labelStyle}>
                    Produk yang Dipromosikan <span style={{ color: "#9CA3AF", fontWeight: 400 }}>(opsional)</span>
                  </label>
                  <select style={{ ...inputStyle, background: "white" }}
                    value={form.product_id} onChange={e => setForm({ ...form, product_id: e.target.value })}>
                    <option value="">— Pilih Produk —</option>
                    {products.map(p => (
                      <option key={p.id} value={p.id}>{p.name} — Rp {Number(p.price).toLocaleString("id-ID")}</option>
                    ))}
                  </select>
                </div>

                {form.product_id && (
                  <div>
                    <label style={labelStyle}>Potongan Harga Tetap (Rp)</label>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <input type="number" min="0"
                        style={{ width: 160, border: "1px solid #D1D5DB", borderRadius: 10, padding: "10px 14px", fontSize: 14, outline: "none" }}
                        placeholder="10000" value={form.discount} onChange={e => setForm({ ...form, discount: e.target.value })} />
                      <span style={{ fontSize: 13, color: "#6B7280" }}>Rupiah potongan</span>
                      {form.discount && selectedProduct && (
                        <span style={{ fontSize: 13, fontWeight: 800, color: "#059669" }}>
                          → Rp {Math.max(Number(selectedProduct.price) - parseFloat(form.discount), 0).toLocaleString("id-ID")}
                        </span>
                      )}
                    </div>
                  </div>
                )}

                {/* Media type selector */}
                <div>
                  <label style={labelStyle}>Media Promosi</label>
                  <div style={{ display: "flex", gap: 10, marginBottom: 12 }}>
                    {(["none", "image", "video"] as const).map(t => (
                      <button key={t} type="button"
                        onClick={() => { setMediaType(t); setForm({ ...form, image_url: "", video_url: "" }); }}
                        style={{
                          padding: "8px 16px", borderRadius: 10, border: "2px solid",
                          borderColor: mediaType === t ? G : "#D1D5DB",
                          background: mediaType === t ? G : "white",
                          color: mediaType === t ? "white" : "#374151",
                          fontWeight: 700, fontSize: 13, cursor: "pointer",
                        }}>
                        {t === "none" ? "Teks Saja" : t === "image" ? "📸 Foto" : "🎬 Video"}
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
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                  <div>
                    <label style={labelStyle}>
                      📅 Mulai Kirim <span style={{ color: "#9CA3AF", fontWeight: 400 }}>(opsional)</span>
                    </label>
                    <input type="datetime-local" style={{ ...inputStyle }}
                      value={form.scheduled_at} onChange={e => setForm({ ...form, scheduled_at: e.target.value })} />
                  </div>
                  <div>
                    <label style={labelStyle}>
                      ⏰ Akhir Promosi <span style={{ color: "#9CA3AF", fontWeight: 400 }}>(opsional)</span>
                    </label>
                    <input type="datetime-local" style={{ ...inputStyle }}
                      value={form.expires_at} onChange={e => setForm({ ...form, expires_at: e.target.value })} />
                    <p style={{ margin: "4px 0 0", fontSize: 11, color: "#9CA3AF" }}>
                      Setelah tanggal ini, promosi ditandai kedaluwarsa
                    </p>
                  </div>
                </div>

                {/* Recipients */}
                <div>
                  <label style={labelStyle}>
                    Penerima <span style={{ color: "#DC2626" }}>*</span>
                  </label>
                  {customers.length === 0 ? (
                    <p style={{ color: "#9CA3AF", fontSize: 13 }}>
                      Belum ada pelanggan. Mereka akan muncul setelah mengirim pesan ke WhatsApp Anda.
                    </p>
                  ) : (
                    <CustomerPicker customers={customers} selected={selectedCustomers} onChange={setSelectedCustomers} />
                  )}
                </div>
              </div>

              {/* Right column: preview */}
              <div style={{ position: "sticky", top: 20, alignSelf: "start" }}>
                <label style={labelStyle}>Pratinjau</label>
                <MessagePreview
                  message={form.message}
                  product={selectedProduct}
                  discount={form.discount}
                  imageUrl={form.image_url}
                  videoUrl={form.video_url}
                />
                {selectedCustomers.length > 0 && (
                  <div style={{ marginTop: 12, background: "#F0FDF4", border: "1px solid #BBF7D0", borderRadius: 10, padding: "10px 14px" }}>
                    <p style={{ margin: 0, fontSize: 13, color: "#065F46", fontWeight: 700 }}>
                      ✅ {selectedCustomers.length} pelanggan dipilih
                    </p>
                  </div>
                )}
                {form.expires_at && (
                  <div style={{ marginTop: 10, background: "#FFFBEB", border: "1px solid #FDE68A", borderRadius: 10, padding: "10px 14px" }}>
                    <p style={{ margin: 0, fontSize: 12, color: "#92400E", fontWeight: 700 }}>
                      ⏰ Berakhir pada {new Date(form.expires_at).toLocaleString("id-ID")}
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div style={{ display: "flex", gap: 12, marginTop: 24, paddingTop: 20, borderTop: "1px solid #E5E7EB" }}>
              <button type="submit"
                style={{ background: G, color: "#fff", padding: "12px 28px", borderRadius: 12, border: "none", cursor: "pointer", fontWeight: 800, fontSize: 14 }}>
                Buat Promosi
              </button>
              <button type="button" onClick={resetForm}
                style={{ background: "#F3F4F6", color: "#374151", padding: "12px 24px", borderRadius: 12, border: "none", cursor: "pointer", fontWeight: 700, fontSize: 14 }}>
                Batal
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Promotion list */}
      {loading ? (
        <div style={{ textAlign: "center", padding: "60px 0", color: "#9CA3AF" }}>Memuat data…</div>
      ) : promotions.length === 0 ? (
        <div style={{ textAlign: "center", padding: "60px 20px", background: "#fff", border: "2px dashed #E5E7EB", borderRadius: 20 }}>
          <div style={{ fontSize: 48, marginBottom: 12 }}>📭</div>
          <p style={{ fontWeight: 700, color: G, fontSize: 16, margin: "0 0 4px" }}>Belum ada promosi saat ini</p>
          <p style={{ color: "#9CA3AF", fontSize: 14, margin: 0 }}>Mulai buat kampanye WhatsApp pertama Anda</p>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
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
                background: "#fff",
                border: `1px solid ${expired ? "#FCA5A5" : "#E5E7EB"}`,
                borderRadius: 18, padding: "20px 24px", display: "flex", gap: 16,
                opacity: expired ? 0.85 : 1,
              }}>
                {/* Thumbnail */}
                {hasVideo ? (
                  <VideoThumbnail url={videoUrl!} />
                ) : p.product?.image_url ? (
                  <img src={p.product.image_url} alt={p.product.name}
                    style={{ width: 72, height: 72, borderRadius: 12, objectFit: "cover", flexShrink: 0 }} />
                ) : (
                  <div style={{ width: 72, height: 72, borderRadius: 12, background: "#F3F4F6", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 28, flexShrink: 0 }}>
                    📢
                  </div>
                )}

                <div style={{ flex: 1 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4, flexWrap: "wrap" }}>
                    <span style={{ fontWeight: 800, fontSize: 15, color: G }}>{p.title}</span>
                    <span style={{ fontSize: 11, fontWeight: 700, padding: "3px 10px", borderRadius: 100, background: cfg.bg, color: cfg.color }}>
                      {cfg.label}
                    </span>
                    {hasVideo && (
                      <span style={{ fontSize: 11, fontWeight: 700, padding: "3px 10px", borderRadius: 100, background: "#EFF6FF", color: "#1D4ED8" }}>
                        🎬 {detectVideoType(videoUrl!) === "youtube" ? "YouTube" : detectVideoType(videoUrl!) === "vimeo" ? "Vimeo" : "Video"}
                      </span>
                    )}
                    {expired && (
                      <span style={{ fontSize: 11, fontWeight: 700, padding: "3px 10px", borderRadius: 100, background: "#FEF2F2", color: "#DC2626" }}>
                        ⏰ Kedaluwarsa
                      </span>
                    )}
                  </div>

                  {p.product && (
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                      <span style={{ fontSize: 12, fontWeight: 700, color: "#374151" }}>🛍️ {p.product.name}</span>
                      {p.discount_amount && (
                        <span style={{ fontSize: 11, fontWeight: 800, background: "#F0FDF4", color: "#059669", padding: "2px 8px", borderRadius: 100 }}>
                          -Rp {Number(p.discount_amount).toLocaleString("id-ID")}
                        </span>
                      )}
                    </div>
                  )}

                  <p style={{ margin: "0 0 8px", fontSize: 13, color: "#6B7280", lineHeight: 1.5, maxWidth: 500 }}>
                    {p.message.length > 100 ? p.message.slice(0, 100) + "…" : p.message}
                  </p>

                  {/* ── Delivery stats (existing) ── */}
                  <div style={{ display: "flex", gap: 14, flexWrap: "wrap", fontSize: 12, color: "#9CA3AF" }}>
                    {p.scheduled_at && (
                      <span>📅 Dikirim: {new Date(p.scheduled_at).toLocaleString("id-ID")}</span>
                    )}
                    {p.expires_at && (
                      <span style={{ color: expired ? "#DC2626" : "#D97706", fontWeight: expired ? 700 : 400 }}>
                        ⏰ {expired ? "Kedaluwarsa" : "Berakhir"} {new Date(p.expires_at).toLocaleString("id-ID")}
                      </span>
                    )}
                    <span>👥 {p.status === "sent" ? p.recipient_count : recipientCount} penerima</span>
                    {p.status === "sent" && (
                      <span style={{ color: "#059669", fontWeight: 700 }}>
                        ✅ {p.delivered_count} terkirim
                        {p.recipient_count > 0 && ` (${Math.round(p.delivered_count / p.recipient_count * 100)}%)`}
                      </span>
                    )}
                    <span>Dibuat {new Date(p.created_at).toLocaleDateString("id-ID")}</span>
                  </div>

                  {/* ── Analytics row (NEW — Section 5) ── */}
                  <PromotionAnalyticsRow promotion={p} />
                </div>

                {p.status !== "sent" && p.status !== "sending" && (
                  <div style={{ display: "flex", flexDirection: "column", gap: 8, flexShrink: 0, justifyContent: "center" }}>
                    {!expired && (
                      <button onClick={() => handleSendNow(p.id)} disabled={sending === p.id}
                        style={{ background: GOLD, color: "#fff", padding: "9px 18px", borderRadius: 10, border: "none", cursor: "pointer", fontWeight: 800, fontSize: 13, opacity: sending === p.id ? 0.6 : 1, whiteSpace: "nowrap" }}>
                        {sending === p.id ? "Mengirim…" : "🚀 Kirim Sekarang"}
                      </button>
                    )}
                    <button onClick={() => handleDelete(p.id)}
                      style={{ background: "#FEF2F2", color: "#DC2626", padding: "9px 14px", borderRadius: 10, border: "none", cursor: "pointer", fontWeight: 700, fontSize: 13 }}>
                      🗑 Hapus
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}