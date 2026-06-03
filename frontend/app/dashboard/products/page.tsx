"use client";
import { useEffect, useState, useRef } from "react";
import { productsApi, uploadApi } from "@/lib/api";
import { authApi } from "@/lib/api";
import { Product, ProductVariant, BusinessType } from "@/types";
import toast from "react-hot-toast";

const C = {
  gold: "#C5A034", goldLight: "#FFF8E7", goldBorder: "#F0D88A",
  green: "#1B4332", greenLight: "#F0FDF4", greenBorder: "#BBF7D0",
  text: "#111827", muted: "#6B7280", border: "#E5E7EB",
  bg: "#F9FAFB", white: "#FFFFFF",
  blue: "#1E40AF", blueLight: "#EFF6FF", blueBorder: "#BFDBFE",
  purple: "#6D28D9", purpleLight: "#F5F3FF", purpleBorder: "#C4B5FD",
  red: "#991B1B", redLight: "#FEF2F2", redBorder: "#FECACA",
  orange: "#92400E", orangeLight: "#FFFBEB", orangeBorder: "#FDE68A",
};

function useBusinessType(): BusinessType | null {
  const [type, setType] = useState<BusinessType | null>(null);
  useEffect(() => {
    authApi.me().then((r) => setType(r.data.business_type)).catch(() => {});
  }, []);
  return type;
}

// ── Konfigurasi katalog ───────────────────────────────────────────────────────
interface CatalogConfig {
  pageTitle: string; pageIcon: string;
  itemLabel: string; itemLabelPlural: string; addLabel: string;
  emptyTitle: string; emptyDesc: string;
  hasStock: boolean; hasUnit: boolean; hasSizes: boolean; hasDuration: boolean;
  categories: Category[]; priceSuffix: string;
  namePlaceholder: string; descPlaceholder: string;
  priceLabel: string;
}

type UnitMode = "single" | "sizes";
interface Category {
  value: string; label: string; emoji: string;
  unitMode?: UnitMode; units?: string[];
  sizeGroups?: { label: string; sizes: string[] }[];
  defaultUnit?: string;
}

function getConfig(type: BusinessType): CatalogConfig {
  switch (type) {

    case "fnb":
      return {
        pageTitle: "Menu Saya", pageIcon: "🍽️",
        itemLabel: "menu", itemLabelPlural: "menu", addLabel: "Tambah Menu",
        emptyTitle: "Menu Anda masih kosong", emptyDesc: "Tambahkan hidangan, minuman, dan dessert Anda.",
        hasStock: false, hasUnit: false, hasSizes: false, hasDuration: false,
        priceSuffix: "IDR", namePlaceholder: "Contoh: Nasi goreng, Jus jahe…",
        descPlaceholder: "Bahan-bahan, alergen, porsi…", priceLabel: "Harga",
        categories: [
          { value: "entree",         label: "Pembuka",        emoji: "🥗" },
          { value: "plat",           label: "Hidangan Utama", emoji: "🍛" },
          { value: "accompagnement", label: "Lauk Pauk",      emoji: "🍚" },
          { value: "dessert",        label: "Dessert",        emoji: "🍰" },
          { value: "boisson",        label: "Minuman",        emoji: "🥤" },
          { value: "petit_dej",      label: "Sarapan",        emoji: "☕" },
          { value: "snack",          label: "Camilan",        emoji: "🍟" },
          { value: "special",        label: "Spesial",        emoji: "⭐" },
        ],
      };

    case "transport":
      return {
        pageTitle: "Rute Saya", pageIcon: "🚌",
        itemLabel: "rute", itemLabelPlural: "rute", addLabel: "Tambah Rute",
        emptyTitle: "Belum ada rute terdaftar",
        emptyDesc: "Tambahkan rute perjalanan beserta tarifnya. Bot WhatsApp akan mempresentasikannya kepada penumpang dan menerima reservasi secara otomatis.",
        hasStock: true, hasUnit: true, hasSizes: false, hasDuration: false,
        priceSuffix: "IDR", namePlaceholder: "Contoh: Jakarta → Bandung, Surabaya → Malang…",
        descPlaceholder: "Jadwal keberangkatan, titik berangkat, durasi perjalanan, pemberhentian…",
        priceLabel: "Harga per tempat duduk",
        categories: [
          { value: "bus",       label: "Bus",               emoji: "🚌", units: ["tempat duduk", "tiket"], defaultUnit: "tempat duduk" },
          { value: "minibus",   label: "Minibus",           emoji: "🚐", units: ["tempat duduk", "tiket"], defaultUnit: "tempat duduk" },
          { value: "taxi",      label: "Taksi / Mobil",     emoji: "🚗", units: ["tempat duduk", "perjalanan"], defaultUnit: "tempat duduk" },
          { value: "moto",      label: "Ojek",              emoji: "🛺", units: ["tempat duduk", "perjalanan"], defaultUnit: "tempat duduk" },
          { value: "avion",     label: "Penerbangan",       emoji: "✈️", units: ["tiket", "tempat duduk"], defaultUnit: "tiket" },
          { value: "location",  label: "Sewa Kendaraan",   emoji: "🔑", units: ["hari", "jam", "km"], defaultUnit: "hari" },
          { value: "transfert", label: "Transfer Bandara", emoji: "🛬", units: ["perjalanan", "tempat duduk"], defaultUnit: "perjalanan" },
        ],
      };

    case "health":
      return {
        pageTitle: "Layanan Saya", pageIcon: "🏥",
        itemLabel: "layanan", itemLabelPlural: "layanan", addLabel: "Tambah Layanan",
        emptyTitle: "Belum ada layanan terdaftar",
        emptyDesc: "Tambahkan konsultasi dan layanan medis Anda. Bot WhatsApp akan mempresentasikannya dan menerima jadwal konsultasi.",
        hasStock: false, hasUnit: false, hasSizes: false, hasDuration: true,
        priceSuffix: "IDR", namePlaceholder: "Contoh: Konsultasi umum, Pemeriksaan darah…",
        descPlaceholder: "Deskripsi layanan, persiapan yang diperlukan, kondisi…",
        priceLabel: "Tarif",
        categories: [
          { value: "consultation", label: "Konsultasi",   emoji: "🩺" },
          { value: "analyse",      label: "Pemeriksaan",  emoji: "🔬" },
          { value: "imagerie",     label: "Pencitraan",   emoji: "🩻" },
          { value: "chirurgie",    label: "Operasi",      emoji: "🔪" },
          { value: "pharmacie",    label: "Apotek",       emoji: "💊" },
          { value: "maternite",    label: "Maternitas",   emoji: "🤱" },
          { value: "dentaire",     label: "Gigi",         emoji: "🦷" },
          { value: "ophtalmologie",label: "Optalmologi",  emoji: "👁️" },
          { value: "autre_sante",  label: "Lainnya",      emoji: "🏥" },
        ],
      };

    case "education":
      return {
        pageTitle: "Kelas Saya", pageIcon: "📚",
        itemLabel: "kelas", itemLabelPlural: "kelas", addLabel: "Tambah Kelas",
        emptyTitle: "Belum ada kelas terdaftar",
        emptyDesc: "Tambahkan kelas dan pelatihan Anda. Bot WhatsApp akan mempresentasikannya dan menerima pendaftaran.",
        hasStock: true, hasUnit: true, hasSizes: false, hasDuration: true,
        priceSuffix: "IDR", namePlaceholder: "Contoh: Matematika SD, Bahasa Inggris pemula…",
        descPlaceholder: "Silabus, level yang dibutuhkan, materi, tujuan pembelajaran…",
        priceLabel: "Biaya pendaftaran / SPP",
        categories: [
          { value: "primaire",     label: "SD",              emoji: "🏫", units: ["bulan", "triwulan", "tahun"], defaultUnit: "bulan" },
          { value: "secondaire",   label: "SMP/SMA",         emoji: "🏛️", units: ["bulan", "triwulan", "tahun"], defaultUnit: "bulan" },
          { value: "superieur",    label: "Perguruan Tinggi",emoji: "🎓", units: ["bulan", "semester", "tahun"], defaultUnit: "semester" },
          { value: "formation",    label: "Pelatihan Kerja", emoji: "💼", units: ["sesi", "minggu", "bulan"], defaultUnit: "bulan" },
          { value: "langue",       label: "Bahasa",          emoji: "🌍", units: ["sesi", "minggu", "bulan"], defaultUnit: "bulan" },
          { value: "informatique", label: "Komputer",        emoji: "💻", units: ["sesi", "minggu", "bulan"], defaultUnit: "bulan" },
          { value: "cours_part",   label: "Les Privat",      emoji: "📖", units: ["sesi", "jam", "bulan"], defaultUnit: "sesi" },
          { value: "autre_edu",    label: "Lainnya",         emoji: "📚", units: ["sesi", "bulan", "tahun"], defaultUnit: "bulan" },
        ],
      };

    case "real_estate":
      return {
        pageTitle: "Properti Saya", pageIcon: "🏠",
        itemLabel: "properti", itemLabelPlural: "properti", addLabel: "Tambah Properti",
        emptyTitle: "Belum ada properti terdaftar",
        emptyDesc: "Tambahkan properti untuk disewa atau dijual. Bot WhatsApp akan mempresentasikannya dan menjadwalkan kunjungan.",
        hasStock: true, hasUnit: true, hasSizes: false, hasDuration: false,
        priceSuffix: "IDR", namePlaceholder: "Contoh: Villa 3 kamar Bali, Tanah kavling Jakarta…",
        descPlaceholder: "Luas, lokasi lengkap, fasilitas, kondisi, keistimewaan…",
        priceLabel: "Harga (sewa bulanan atau harga jual)",
        categories: [
          { value: "location_maison",  label: "Sewa Rumah",      emoji: "🏠", units: ["bulan", "tahun"], defaultUnit: "bulan" },
          { value: "location_appart",  label: "Sewa Apartemen",  emoji: "🏢", units: ["bulan", "tahun"], defaultUnit: "bulan" },
          { value: "location_bureau",  label: "Sewa Kantor",     emoji: "🏗️", units: ["bulan", "tahun"], defaultUnit: "bulan" },
          { value: "vente_maison",     label: "Jual Rumah",      emoji: "🔑", units: ["unit", "properti"], defaultUnit: "unit" },
          { value: "vente_terrain",    label: "Jual Tanah",      emoji: "🌳", units: ["unit", "m²"], defaultUnit: "unit" },
          { value: "vente_immeuble",   label: "Jual Gedung",     emoji: "🏦", units: ["unit", "properti"], defaultUnit: "unit" },
          { value: "autre_immo",       label: "Lainnya",         emoji: "🏘️", units: ["unit", "bulan"], defaultUnit: "unit" },
        ],
      };

    case "events":
      return {
        pageTitle: "Layanan Acara Saya", pageIcon: "🎉",
        itemLabel: "layanan", itemLabelPlural: "layanan", addLabel: "Tambah Layanan",
        emptyTitle: "Belum ada layanan acara terdaftar",
        emptyDesc: "Tambahkan layanan acara Anda. Bot WhatsApp akan mempresentasikannya dan mengumpulkan permintaan penawaran.",
        hasStock: false, hasUnit: false, hasSizes: false, hasDuration: false,
        priceSuffix: "IDR", namePlaceholder: "Contoh: DJ + Sound System 6 jam, Paket foto pernikahan…",
        descPlaceholder: "Yang termasuk, durasi, peralatan yang disediakan, syarat dan ketentuan…",
        priceLabel: "Tarif dasar",
        categories: [
          { value: "dj",          label: "DJ / Musik",       emoji: "🎵" },
          { value: "photo",       label: "Foto / Video",     emoji: "📸" },
          { value: "deco",        label: "Dekorasi",         emoji: "💐" },
          { value: "traiteur",    label: "Katering",         emoji: "🍽️" },
          { value: "animation",   label: "Hiburan",          emoji: "🎤" },
          { value: "organisation",label: "Penyelenggara",    emoji: "🎪" },
          { value: "autre_event", label: "Lainnya",          emoji: "🎉" },
        ],
      };

    case "service_information":
      return {
        pageTitle: "Layanan Saya", pageIcon: "🛠️",
        itemLabel: "layanan", itemLabelPlural: "layanan", addLabel: "Tambah Layanan",
        emptyTitle: "Belum ada layanan", emptyDesc: "Tambahkan layanan Anda.",
        hasStock: false, hasUnit: false, hasSizes: false, hasDuration: true,
        priceSuffix: "IDR", namePlaceholder: "Contoh: Potong + blow dry, Pijat relaksasi…",
        descPlaceholder: "Deskripsikan layanan Anda…", priceLabel: "Harga",
        categories: [
          { value: "coiffure",       label: "Rambut",            emoji: "✂️" },
          { value: "beaute",         label: "Kecantikan & Perawatan", emoji: "💅" },
          { value: "massage",        label: "Pijat & Spa",       emoji: "💆" },
          { value: "medical",        label: "Medis / Kesehatan", emoji: "🏥" },
          { value: "juridique",      label: "Hukum",             emoji: "⚖️" },
          { value: "comptabilite",   label: "Akuntansi",         emoji: "📊" },
          { value: "informatique",   label: "Komputer",          emoji: "💻" },
          { value: "formation",      label: "Pelatihan",         emoji: "📚" },
          { value: "transport",      label: "Transportasi",      emoji: "🚗" },
          { value: "nettoyage",      label: "Kebersihan",        emoji: "🧹" },
          { value: "evenement",      label: "Acara",             emoji: "🎉" },
          { value: "photo",          label: "Foto / Video",      emoji: "📷" },
          { value: "autre_service",  label: "Lainnya",           emoji: "🔧" },
        ],
      };

    // products_seller is default
    default:
      return {
        pageTitle: "Produk Saya", pageIcon: "📦",
        itemLabel: "produk", itemLabelPlural: "produk", addLabel: "Tambah Produk",
        emptyTitle: "Tambahkan produk pertama Anda",
        emptyDesc: "Setelah ditambahkan, bot WhatsApp dapat mempresentasikan produk ini, menerima pesanan, dan memproses pembayaran secara otomatis.",
        hasStock: true, hasUnit: true, hasSizes: true, hasDuration: false,
        priceSuffix: "IDR", namePlaceholder: "Contoh: Dress batik biru, Beras 5kg…",
        descPlaceholder: "Bahan, warna, penggunaan…", priceLabel: "Harga",
        categories: [
          { value: "vetements",    label: "Pakaian",           emoji: "👗", unitMode: "sizes" as UnitMode, sizeGroups: [
            { label: "Ukuran standar",   sizes: ["XS","S","M","L","XL","XXL","XXXL"] },
            { label: "Ukuran angka",     sizes: ["34","36","38","40","42","44","46","48","50"] },
            { label: "Satu ukuran",      sizes: ["Satu ukuran"] },
          ]},
          { value: "chaussures",   label: "Sepatu",            emoji: "👟", unitMode: "sizes" as UnitMode, sizeGroups: [
            { label: "Dewasa",  sizes: ["36","37","38","39","40","41","42","43","44","45","46"] },
            { label: "Anak-anak", sizes: ["20","21","22","23","24","25","26","27","28","29","30","31","32","33","34","35"] },
          ]},
          { value: "accessoires",  label: "Tas & Aksesori",    emoji: "👜", units: ["pcs","paket 2","paket 3","paket 5"] },
          { value: "alimentation", label: "Makanan",           emoji: "🥕", units: ["kg","g","500g","liter","karung","kotak","botol","sachet","pcs","paket"] },
          { value: "boissons",     label: "Minuman & Jus",     emoji: "🥤", units: ["liter","cl","botol","karton","paket 6","paket 12"] },
          { value: "cosmetiques",  label: "Kosmetik",          emoji: "💄", units: ["botol","tube","pot","pcs","kit","paket 2"] },
          { value: "electronique", label: "Elektronik",        emoji: "📱", units: ["pcs","kit"], defaultUnit: "pcs" },
          { value: "electromenager",label: "Peralatan Rumah",  emoji: "🍳", units: ["pcs"], defaultUnit: "pcs" },
          { value: "meubles",      label: "Furnitur & Dekorasi",emoji: "🛋️", units: ["pcs","set"], defaultUnit: "pcs" },
          { value: "tissus",       label: "Kain & Batik",      emoji: "🧵", units: ["meter","2 meter","6 yard","rol","pcs"] },
          { value: "materiel",     label: "Material Bangunan", emoji: "🧱", units: ["pcs","kg","ton","karung","meter","karton"] },
          { value: "medicaments",  label: "Farmasi",           emoji: "💊", units: ["kotak","botol","tablet","sachet","tube"] },
          { value: "jouets",       label: "Mainan",            emoji: "🧸", units: ["pcs","paket","kit"], defaultUnit: "pcs" },
          { value: "autre",        label: "Lainnya",           emoji: "📦", units: ["pcs","kg","liter","meter","karung","kotak","paket"] },
        ],
      };
  }
}

// ── Tipe data ─────────────────────────────────────────────────────────────────
interface VariantDraft {
  _key: string; id?: string; name: string; color_hex: string; image_url: string; stock: string; uploading: boolean;
}
interface FormState {
  name: string; description: string; price: string; image_url: string; imageUploading: boolean;
  category: string; unit: string; selectedSizes: string[]; stockPerSize: Record<string, string>;
  globalStock: string; duration: string; pricingType: string; variants: VariantDraft[]; hasVariants: boolean;
}
const EMPTY_FORM: FormState = {
  name: "", description: "", price: "", image_url: "", imageUploading: false,
  category: "", unit: "", selectedSizes: [], stockPerSize: {}, globalStock: "",
  duration: "", pricingType: "fixed", variants: [], hasVariants: false,
};
function newVariantDraft(): VariantDraft {
  return { _key: crypto.randomUUID(), name: "", color_hex: "", image_url: "", stock: "1", uploading: false };
}

const DURATIONS = ["15 menit","30 menit","45 menit","1 jam","1,5 jam","2 jam","3 jam","Setengah hari","Seharian","Sesuai kesepakatan"];
const PRICING_TYPES = [
  { value: "fixed",  label: "Harga tetap" },
  { value: "hourly", label: "Per jam" },
  { value: "from",   label: "Mulai dari" },
];
const PRESET_COLORS = [
  "#111827","#FFFFFF","#EF4444","#F97316","#EAB308","#22C55E",
  "#3B82F6","#8B5CF6","#EC4899","#14B8A6","#F59E0B","#6B7280",
  "#92400E","#065F46","#1E40AF","#7C3AED","#BE185D","#0F766E",
];

// ── Pembangun payload ─────────────────────────────────────────────────────────
function buildVariantsPayload(variants: VariantDraft[]) {
  return variants.map((v, i) => ({
    name: v.name.trim(), color_hex: v.color_hex || null, image_url: v.image_url || null,
    stock: parseInt(v.stock || "0", 10), sort_order: i,
  }));
}
function buildPayload(form: FormState, config: CatalogConfig, cat?: Category) {
  const variantsPayload = form.hasVariants && form.variants.length > 0 ? buildVariantsPayload(form.variants) : [];
  const globalStock = variantsPayload.length > 0
    ? variantsPayload.reduce((s, v) => s + v.stock, 0)
    : parseInt(form.globalStock || "0", 10);

  if (config.hasDuration) {
    const durationNote = form.duration ? `\nDurasi: ${form.duration}` : "";
    const pricingNote = form.pricingType === "hourly" ? " / jam" : form.pricingType === "from" ? " (mulai dari)" : "";
    return { name: form.name, description: `${form.description || ""}${durationNote}`.trim(), price: parseFloat(form.price), stock: globalStock, unit: pricingNote || "layanan", image_url: form.image_url || null, variants: variantsPayload };
  }
  if (!config.hasStock) {
    return { name: form.name, description: form.description || "", price: parseFloat(form.price), stock: 999, unit: "porsi", image_url: form.image_url || null, variants: variantsPayload };
  }
  if (cat?.unitMode === "sizes") {
    const sizeLines = form.selectedSizes.map((s) => `${s}: ${form.stockPerSize[s] || "0"}`).join(", ");
    const totalStock = form.selectedSizes.reduce((sum, s) => sum + parseInt(form.stockPerSize[s] || "0", 10), 0);
    return { name: form.name, description: form.description ? `${form.description}\nUkuran tersedia: ${sizeLines}` : `Ukuran tersedia: ${sizeLines}`, price: parseFloat(form.price), stock: totalStock, unit: "pcs", image_url: form.image_url || null, variants: variantsPayload };
  }
  return { name: form.name, description: form.description || "", price: parseFloat(form.price), stock: globalStock, unit: form.unit || "pcs", image_url: form.image_url || null, variants: variantsPayload };
}
function fromProduct(p: Product, config: CatalogConfig): FormState {
  const hasVariants = p.variants && p.variants.length > 0;
  const variantDrafts: VariantDraft[] = hasVariants
    ? p.variants.map((v) => ({ _key: v.id, id: v.id, name: v.name, color_hex: v.color_hex || "", image_url: v.image_url || "", stock: String(v.stock), uploading: false }))
    : [];
  const sizeMatch = p.description?.match(/Ukuran tersedia: (.+)/);
  if (sizeMatch) {
    const pairs = sizeMatch[1].split(", ");
    const selectedSizes: string[] = []; const stockPerSize: Record<string, string> = {};
    pairs.forEach((pair) => { const [size, qty] = pair.split(": "); if (size) { selectedSizes.push(size); stockPerSize[size] = qty || "0"; } });
    return { ...EMPTY_FORM, name: p.name, price: String(p.price), image_url: p.image_url || "", category: "vetements", description: p.description?.replace(/\nUkuran tersedia:.+/, "") || "", selectedSizes, stockPerSize, variants: variantDrafts, hasVariants };
  }
  const durationMatch = p.description?.match(/\nDurasi: (.+)/);
  const cleanDesc = p.description?.replace(/\nDurasi: .+/, "") || "";
  return { ...EMPTY_FORM, name: p.name, price: String(p.price), image_url: p.image_url || "", category: "autre", description: cleanDesc, unit: p.unit, globalStock: String(p.stock), duration: durationMatch?.[1] || "", variants: variantDrafts, hasVariants };
}

// ── Komponen UI kecil ─────────────────────────────────────────────────────────
function Chip({ label, selected, onClick, accent = C.green }: { label: string; selected: boolean; onClick: () => void; accent?: string }) {
  return <button type="button" onClick={onClick} style={{ padding: "6px 13px", borderRadius: 100, fontSize: 12, fontFamily: "inherit", cursor: "pointer", transition: "all 0.12s", border: `1px solid ${selected ? accent : C.border}`, background: selected ? C.greenLight : C.white, color: selected ? accent : C.muted, fontWeight: selected ? 700 : 500 }}>{label}</button>;
}
function FL({ children }: { children: React.ReactNode }) {
  return <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: C.muted, textTransform: "uppercase" as const, letterSpacing: "0.06em", marginBottom: 8 }}>{children}</label>;
}
const inp: React.CSSProperties = { width: "100%", padding: "11px 14px", background: "#fff", border: `1px solid ${C.border}`, borderRadius: 10, color: C.text, fontSize: 14, fontFamily: "inherit", outline: "none", boxSizing: "border-box", transition: "border-color 0.2s" };

// ── Baris varian ──────────────────────────────────────────────────────────────
function VariantRow({ variant, index, onChange, onDelete, onUpload }: { variant: VariantDraft; index: number; onChange: (key: string, field: keyof VariantDraft, value: string | boolean) => void; onDelete: (key: string) => void; onUpload: (key: string, file: File) => void }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [showColorPicker, setShowColorPicker] = useState(false);
  return (
    <div style={{ background: C.bg, border: `1px solid ${C.border}`, borderRadius: 14, padding: 14, position: "relative", animation: "fadeIn 0.2s ease" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
        <span style={{ fontSize: 12, fontWeight: 700, color: C.muted }}>Varian {index + 1}</span>
        <button type="button" onClick={() => onDelete(variant._key)} style={{ background: C.redLight, border: `1px solid ${C.redBorder}`, borderRadius: 8, color: C.red, cursor: "pointer", padding: "3px 10px", fontSize: 12, fontFamily: "inherit", fontWeight: 700 }}>✕ Hapus</button>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <input ref={fileRef} type="file" accept="image/*" capture="environment" style={{ display: "none" }} onChange={(e) => { const f = e.target.files?.[0]; if (f) onUpload(variant._key, f); if (fileRef.current) fileRef.current.value = ""; }} />
          {variant.image_url ? (
            <div style={{ position: "relative", borderRadius: 10, overflow: "hidden", height: 80, background: C.border }}>
              <img src={variant.image_url} alt={variant.name || "varian"} style={{ width: "100%", height: "100%", objectFit: "cover", opacity: variant.uploading ? 0.5 : 1 }} />
              {variant.uploading && <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(255,255,255,0.7)" }}><span style={{ width: 18, height: 18, border: `2px solid ${C.border}`, borderTopColor: C.green, borderRadius: "50%", animation: "spin 0.8s linear infinite", display: "inline-block" }} /></div>}
              <button type="button" onClick={() => onChange(variant._key, "image_url", "")} style={{ position: "absolute", top: 4, right: 4, background: C.white, border: `1px solid ${C.border}`, borderRadius: "50%", width: 22, height: 22, cursor: "pointer", color: C.muted, fontSize: 11, display: "flex", alignItems: "center", justifyContent: "center" }}>✕</button>
            </div>
          ) : (
            <button type="button" onClick={() => fileRef.current?.click()} style={{ height: 80, background: C.goldLight, border: `2px dashed ${C.goldBorder}`, borderRadius: 10, cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 4, fontFamily: "inherit" }}>
              <span style={{ fontSize: 20 }}>📸</span><span style={{ fontSize: 11, color: C.muted, fontWeight: 600 }}>Foto</span>
            </button>
          )}
          <div style={{ position: "relative" }}>
            <button type="button" onClick={() => setShowColorPicker(!showColorPicker)} style={{ width: "100%", padding: "7px 10px", borderRadius: 8, border: `1px solid ${C.border}`, background: C.white, cursor: "pointer", display: "flex", alignItems: "center", gap: 8, fontFamily: "inherit", fontSize: 12 }}>
              <span style={{ width: 16, height: 16, borderRadius: 4, background: variant.color_hex || "#E5E7EB", border: `1px solid ${C.border}`, flexShrink: 0 }} />
              <span style={{ color: variant.color_hex ? C.text : C.muted, fontSize: 11 }}>{variant.color_hex || "Warna (opsional)"}</span>
            </button>
            {showColorPicker && (
              <div style={{ position: "absolute", top: "110%", left: 0, zIndex: 50, background: C.white, border: `1px solid ${C.border}`, borderRadius: 12, padding: 12, boxShadow: "0 8px 24px rgba(0,0,0,0.12)", width: 200 }}>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(6,1fr)", gap: 6, marginBottom: 10 }}>
                  {PRESET_COLORS.map((c) => <button key={c} type="button" onClick={() => { onChange(variant._key, "color_hex", c); setShowColorPicker(false); }} style={{ width: 24, height: 24, borderRadius: 6, background: c, border: variant.color_hex === c ? "2px solid #1B4332" : `1px solid ${C.border}`, cursor: "pointer" }} />)}
                </div>
                <input type="text" value={variant.color_hex} onChange={(e) => onChange(variant._key, "color_hex", e.target.value)} placeholder="#000000" style={{ ...inp, padding: "6px 10px", fontSize: 12 }} />
                {variant.color_hex && <button type="button" onClick={() => { onChange(variant._key, "color_hex", ""); setShowColorPicker(false); }} style={{ marginTop: 6, width: "100%", padding: "5px", borderRadius: 6, border: `1px solid ${C.border}`, background: C.white, color: C.muted, cursor: "pointer", fontSize: 11, fontFamily: "inherit" }}>Hapus warna</button>}
              </div>
            )}
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <div>
            <p style={{ fontSize: 11, color: C.muted, fontWeight: 600, marginBottom: 4 }}>Nama *</p>
            <input className="inp" value={variant.name} onChange={(e) => onChange(variant._key, "name", e.target.value)} placeholder="Contoh: Merah, Motif bunga…" style={{ ...inp, fontSize: 13, padding: "9px 12px", borderColor: variant.name ? C.greenBorder : C.border }} />
          </div>
          <div>
            <p style={{ fontSize: 11, color: C.muted, fontWeight: 600, marginBottom: 4 }}>Stok *</p>
            <input type="number" min="0" className="inp" value={variant.stock} onChange={(e) => onChange(variant._key, "stock", e.target.value)} placeholder="0" style={{ ...inp, fontSize: 13, padding: "9px 12px", textAlign: "center", fontWeight: 700 }} />
          </div>
          {variant.stock && parseInt(variant.stock) > 0 && <div style={{ background: C.greenLight, borderRadius: 8, padding: "6px 10px", textAlign: "center" }}><span style={{ fontSize: 12, color: C.green, fontWeight: 700 }}>{parseInt(variant.stock)} stok tersedia</span></div>}
        </div>
      </div>
    </div>
  );
}

// ── Halaman Utama ─────────────────────────────────────────────────────────────
export default function ProductsPage() {
  const bizType = useBusinessType();
  const [products, setProducts]   = useState<Product[]>([]);
  const [loading, setLoading]     = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing]     = useState<Product | null>(null);
  const [form, setForm]           = useState<FormState>(EMPTY_FORM);
  const [saving, setSaving]       = useState(false);
  const [showDesc, setShowDesc]   = useState(false);
  const fileInputRef              = useRef<HTMLInputElement>(null);

  const config = getConfig(bizType ?? "products_seller");

  const load = () =>
    productsApi.list()
      .then((r) => setProducts(r.data))
      .catch(() => toast.error("Tidak dapat memuat data. Coba lagi."))
      .finally(() => setLoading(false));

  useEffect(() => { load(); }, []);
  useEffect(() => { document.body.style.overflow = showModal ? "hidden" : ""; return () => { document.body.style.overflow = ""; }; }, [showModal]);

  const openCreate = () => { setEditing(null); setForm(EMPTY_FORM); setShowDesc(false); setShowModal(true); };
  const openEdit   = (p: Product) => { setEditing(p); setForm(fromProduct(p, config)); setShowDesc(!!p.description); setShowModal(true); };

  const handleImageFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return;
    const previewUrl = URL.createObjectURL(file);
    setForm((p) => ({ ...p, image_url: previewUrl, imageUploading: true }));
    try {
      const res = await uploadApi.uploadImage(file);
      setForm((p) => ({ ...p, image_url: res.data.url, imageUploading: false }));
      toast.success("📷 Foto berhasil ditambahkan!");
    } catch { setForm((p) => ({ ...p, image_url: "", imageUploading: false })); toast.error("Gagal mengunggah foto."); }
    finally { URL.revokeObjectURL(previewUrl); if (fileInputRef.current) fileInputRef.current.value = ""; }
  };

  const set = (k: keyof FormState, v: any) => setForm((p) => ({ ...p, [k]: v }));
  const toggleSize = (size: string) => {
    const already = form.selectedSizes.includes(size);
    const next = already ? form.selectedSizes.filter((s) => s !== size) : [...form.selectedSizes, size];
    const nextStock = { ...form.stockPerSize };
    if (!already) nextStock[size] = nextStock[size] || "1";
    set("selectedSizes", next); set("stockPerSize", nextStock);
  };

  const addVariant    = () => setForm((p) => ({ ...p, variants: [...p.variants, newVariantDraft()], hasVariants: true }));
  const changeVariant = (key: string, field: keyof VariantDraft, value: string | boolean) =>
    setForm((p) => ({ ...p, variants: p.variants.map((v) => v._key === key ? { ...v, [field]: value } : v) }));
  const deleteVariant = (key: string) => setForm((p) => { const next = p.variants.filter((v) => v._key !== key); return { ...p, variants: next, hasVariants: next.length > 0 }; });
  const uploadVariantImage = async (key: string, file: File) => {
    const previewUrl = URL.createObjectURL(file);
    changeVariant(key, "image_url", previewUrl); changeVariant(key, "uploading", true);
    try {
      const res = await uploadApi.uploadImage(file);
      setForm((p) => ({ ...p, variants: p.variants.map((v) => v._key === key ? { ...v, image_url: res.data.url, uploading: false } : v) }));
      toast.success("📷 Foto varian berhasil ditambahkan!");
    } catch {
      setForm((p) => ({ ...p, variants: p.variants.map((v) => v._key === key ? { ...v, image_url: "", uploading: false } : v) }));
      toast.error("Gagal mengunggah foto.");
    } finally { URL.revokeObjectURL(previewUrl); }
  };

  const selectedCat = config.categories.find((c) => c.value === form.category);
  const variantTotalStock = form.variants.reduce((s, v) => s + parseInt(v.stock || "0", 10), 0);
  const anyVariantUploading = form.variants.some((v) => v.uploading);

  const canSave = (() => {
    if (!form.name.trim() || !form.category || !form.price || form.imageUploading || anyVariantUploading) return false;
    if (form.hasVariants) { if (form.variants.length === 0) return false; if (form.variants.some((v) => !v.name.trim())) return false; return true; }
    if (config.hasDuration) return true;
    if (!config.hasStock) return true;
    if (selectedCat?.unitMode === "sizes") return form.selectedSizes.length > 0;
    return !!form.globalStock && !!form.unit;
  })();

  const handleSave = async () => {
    if (!form.name.trim()) { toast.error("Nama wajib diisi."); return; }
    if (!form.category) { toast.error("Pilih kategori."); return; }
    if (!form.price || isNaN(parseFloat(form.price))) { toast.error("Masukkan harga yang valid."); return; }
    if (form.imageUploading || anyVariantUploading) { toast.error("Tunggu hingga upload selesai."); return; }
    if (form.hasVariants) {
      if (form.variants.length === 0) { toast.error("Tambahkan minimal satu varian."); return; }
      if (form.variants.find((v) => !v.name.trim())) { toast.error("Beri nama untuk setiap varian."); return; }
    } else if (config.hasStock && selectedCat?.unitMode !== "sizes") {
      if (!form.globalStock || isNaN(parseInt(form.globalStock))) { toast.error("Masukkan jumlah stok."); return; }
      if (!form.unit) { toast.error("Pilih satuan."); return; }
    }
    setSaving(true);
    try {
      const payload = buildPayload(form, config, selectedCat);
      editing ? await productsApi.update(editing.id, payload) : await productsApi.create(payload);
      toast.success(editing ? `✅ ${config.itemLabel} berhasil diperbarui!` : `✅ ${config.itemLabel} berhasil ditambahkan!`);
      setShowModal(false); load();
    } catch { toast.error("Terjadi kesalahan. Coba lagi."); }
    finally { setSaving(false); }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Hapus "${name}"?`)) return;
    try { await productsApi.delete(id); toast.success("Berhasil dihapus."); load(); }
    catch { toast.error("Gagal menghapus."); }
  };

  const renderStock = (p: Product) => {
    if (config.hasDuration || !config.hasStock) return <span style={{ color: C.green, fontWeight: 600, fontSize: 13 }}>✓ Tersedia</span>;
    const hasVariants = p.variants && p.variants.length > 0;
    if (hasVariants) {
      const active = p.variants.filter((v) => v.is_active);
      const inStock = active.filter((v) => v.stock > 0);
      if (inStock.length === 0) return <span style={{ color: "#DC2626", fontWeight: 700, fontSize: 13 }}>⚠️ Habis</span>;
      return <span style={{ color: C.green, fontWeight: 700, fontSize: 13 }}>{inStock.length}/{active.length} varian</span>;
    }
    if (p.stock === 0) return <span style={{ color: "#DC2626", fontWeight: 700, fontSize: 13 }}>⚠️ {bizType === "transport" ? "Penuh" : "Stok habis"}</span>;
    return <span style={{ color: p.stock <= 3 ? "#D97706" : C.green, fontWeight: 700, fontSize: 14 }}>{p.stock} <span style={{ fontWeight: 500, color: C.muted, fontSize: 12 }}>{p.unit}</span></span>;
  };

  if (!bizType) return null;

  return (
    <div style={{ maxWidth: 1280, margin: "0 auto", padding: "24px 20px" }}>
      <style>{`
        .prod-row { transition: background 0.15s; }
        .prod-row:hover { background: ${C.goldLight} !important; }
        .inp:focus { border-color: ${C.greenBorder} !important; }
        @keyframes spin   { to { transform: rotate(360deg); } }
        @keyframes fadeIn { from { opacity:0; transform:translateY(6px); } to { opacity:1; transform:none; } }
      `}</style>

      {/* Header */}
      <div style={{ marginBottom: 28 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 12 }}>
          <div>
            <h1 style={{ fontSize: 28, fontWeight: 900, color: C.text, marginBottom: 4 }}>{config.pageIcon} {config.pageTitle}</h1>
            <p style={{ color: C.muted, fontSize: 14 }}>
              {loading ? "Memuat…" : products.length === 0 ? `Belum ada ${config.itemLabel}` : `${products.length} ${config.itemLabel} dalam katalog Anda`}
            </p>
          </div>
          <button onClick={openCreate} style={{ background: C.green, color: C.white, border: "none", borderRadius: 12, padding: "12px 22px", fontSize: 15, fontWeight: 800, cursor: "pointer", display: "flex", alignItems: "center", gap: 8, boxShadow: "0 4px 14px rgba(27,67,50,0.25)" }}>
            + {config.addLabel}
          </button>
        </div>
      </div>

      {loading ? (
        <div style={{ textAlign: "center", padding: "100px 0", color: C.muted }}><div style={{ fontSize: 32, marginBottom: 12 }}>⏳</div>Memuat…</div>
      ) : products.length === 0 ? (
        <div style={{ background: C.white, borderRadius: 20, border: `1px solid ${C.border}`, padding: "80px 40px", textAlign: "center" }}>
          <div style={{ fontSize: 64, marginBottom: 16 }}>{config.pageIcon}</div>
          <h2 style={{ fontSize: 20, fontWeight: 800, color: C.text, marginBottom: 8 }}>{config.emptyTitle}</h2>
          <p style={{ color: C.muted, maxWidth: 380, margin: "0 auto 24px", lineHeight: 1.6 }}>{config.emptyDesc}</p>
          <button onClick={openCreate} style={{ background: C.green, color: C.white, border: "none", borderRadius: 12, padding: "12px 28px", fontSize: 15, fontWeight: 700, cursor: "pointer" }}>+ {config.addLabel}</button>
        </div>
      ) : (
        <div style={{ background: C.white, borderRadius: 20, border: `1px solid ${C.border}`, overflow: "hidden" }}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ background: C.bg, borderBottom: `1px solid ${C.border}` }}>
                {["Foto", "Nama", "Harga", config.hasDuration ? "Durasi" : config.hasStock ? "Ketersediaan" : "Kat.", "Status", "Aksi"].map((h) => (
                  <th key={h} style={{ padding: "14px 16px", textAlign: "left", fontSize: 11, color: C.muted, fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.5 }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.id} className="prod-row" style={{ borderBottom: `1px solid ${C.border}` }}>
                  <td style={{ padding: "14px 16px", width: 64 }}>
                    {p.image_url
                      ? <img src={p.image_url} alt={p.name} style={{ width: 52, height: 52, borderRadius: 10, objectFit: "cover", border: `1px solid ${C.border}`, display: "block" }} onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }} />
                      : <div style={{ width: 52, height: 52, borderRadius: 10, background: C.bg, border: `1px solid ${C.border}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22 }}>{config.pageIcon}</div>
                    }
                  </td>
                  <td style={{ padding: "14px 16px" }}>
                    <p style={{ fontWeight: 700, color: C.text, fontSize: 14, marginBottom: 2 }}>{p.name}</p>
                    {p.description && <p style={{ color: C.muted, fontSize: 12, maxWidth: 260, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{p.description}</p>}
                  </td>
                  <td style={{ padding: "14px 16px", whiteSpace: "nowrap" }}>
                    <p style={{ fontWeight: 900, color: C.gold, fontSize: 15 }}>
                      {Number(p.price) > 0 ? <>{Number(p.price).toLocaleString("id-ID")} <span style={{ fontSize: 11, fontWeight: 600, color: C.muted }}>IDR</span></> : <span style={{ color: C.muted, fontWeight: 600, fontSize: 13 }}>Sesuai kesepakatan</span>}
                    </p>
                  </td>
                  <td style={{ padding: "14px 16px" }}>{renderStock(p)}</td>
                  <td style={{ padding: "14px 16px" }}>
                    <span style={{ padding: "4px 12px", borderRadius: 100, fontSize: 12, fontWeight: 700, background: p.is_active ? C.greenLight : C.bg, color: p.is_active ? C.green : C.muted, border: `1px solid ${p.is_active ? C.greenBorder : C.border}` }}>
                      {p.is_active ? "✓ Terlihat" : "Tersembunyi"}
                    </span>
                  </td>
                  <td style={{ padding: "14px 16px" }}>
                    <div style={{ display: "flex", gap: 8 }}>
                      <button onClick={() => openEdit(p)} style={{ background: C.blueLight, border: `1px solid ${C.blueBorder}`, borderRadius: 8, color: C.blue, cursor: "pointer", padding: "6px 12px", fontSize: 13, fontWeight: 700, fontFamily: "inherit" }}>✏️ Edit</button>
                      <button onClick={() => handleDelete(p.id, p.name)} style={{ background: C.redLight, border: `1px solid ${C.redBorder}`, borderRadius: 8, color: C.red, cursor: "pointer", padding: "6px 10px", fontSize: 13, fontFamily: "inherit" }}>🗑️</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <>
          <div onClick={() => setShowModal(false)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.45)", zIndex: 1000, backdropFilter: "blur(2px)" }} />
          <div style={{ position: "fixed", top: "50%", left: "50%", transform: "translate(-50%,-50%)", zIndex: 1001, background: C.white, borderRadius: 24, width: "min(560px, calc(100vw - 32px))", maxHeight: "calc(100vh - 48px)", display: "flex", flexDirection: "column", boxShadow: "0 24px 64px rgba(0,0,0,0.18)", overflow: "hidden", animation: "fadeIn 0.2s ease" }}>

            {/* Header modal */}
            <div style={{ padding: "20px 24px", borderBottom: `1px solid ${C.border}`, display: "flex", justifyContent: "space-between", alignItems: "center", background: C.goldLight, flexShrink: 0 }}>
              <div>
                <p style={{ fontSize: 11, color: C.muted, fontWeight: 700, textTransform: "uppercase", letterSpacing: 1 }}>{editing ? `Edit ${config.itemLabel}` : `${config.itemLabel} baru`}</p>
                <h3 style={{ fontSize: 18, fontWeight: 900, color: C.green, marginTop: 2 }}>{editing ? form.name || config.itemLabel : config.addLabel}</h3>
              </div>
              <button onClick={() => setShowModal(false)} style={{ background: C.border, border: "none", borderRadius: "50%", width: 36, height: 36, cursor: "pointer", color: C.muted, fontSize: 18, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>✕</button>
            </div>

            {/* Isi modal */}
            <div style={{ padding: 24, overflowY: "auto", flex: 1, display: "flex", flexDirection: "column", gap: 20 }}>

              {/* Foto */}
              <div>
                <FL>📷 Foto utama <span style={{ fontWeight: 400, textTransform: "none", letterSpacing: 0, fontSize: 11, color: C.muted }}>(opsional)</span></FL>
                <input ref={fileInputRef} type="file" accept="image/*" capture="environment" style={{ display: "none" }} onChange={handleImageFile} />
                {form.image_url ? (
                  <div style={{ position: "relative", borderRadius: 12, overflow: "hidden", height: 140, background: C.bg, border: `1px solid ${C.border}` }}>
                    <img src={form.image_url} alt="Pratinjau" style={{ width: "100%", height: "100%", objectFit: "cover", opacity: form.imageUploading ? 0.5 : 1 }} />
                    {form.imageUploading ? (
                      <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 8, background: "rgba(255,255,255,0.7)" }}>
                        <span style={{ width: 24, height: 24, border: `3px solid ${C.border}`, borderTopColor: C.green, borderRadius: "50%", animation: "spin 0.8s linear infinite", display: "inline-block" }} />
                        <span style={{ fontSize: 12, color: C.muted }}>Mengunggah…</span>
                      </div>
                    ) : (
                      <button type="button" onClick={() => set("image_url", "")} style={{ position: "absolute", top: 8, right: 8, background: C.white, border: `1px solid ${C.border}`, borderRadius: "50%", width: 28, height: 28, color: C.muted, cursor: "pointer", fontSize: 14, display: "flex", alignItems: "center", justifyContent: "center" }}>✕</button>
                    )}
                  </div>
                ) : (
                  <button type="button" onClick={() => fileInputRef.current?.click()} style={{ width: "100%", padding: "24px 20px", background: C.goldLight, border: `2px dashed ${C.goldBorder}`, borderRadius: 12, cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "center", gap: 8, boxSizing: "border-box", fontFamily: "inherit" }}>
                    <span style={{ fontSize: 32 }}>📸</span>
                    <span style={{ fontWeight: 700, color: C.text, fontSize: 14 }}>Ketuk untuk menambah foto</span>
                    <span style={{ fontSize: 12, color: C.muted }}>Dari galeri atau kamera Anda</span>
                  </button>
                )}
              </div>

              {/* Nama */}
              <div>
                <FL>Nama <span style={{ color: C.gold }}>*</span></FL>
                <input className="inp" required value={form.name} onChange={(e) => set("name", e.target.value)} placeholder={config.namePlaceholder} style={{ ...inp, borderColor: form.name ? C.greenBorder : C.border }} />
              </div>

              {/* Kategori */}
              <div>
                <FL>Kategori <span style={{ color: C.gold }}>*</span></FL>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                  {config.categories.map((cat) => {
                    const active = form.category === cat.value;
                    return (
                      <button key={cat.value} type="button"
                        onClick={() => { set("category", cat.value); if (!cat.unitMode || cat.unitMode === "single") { set("unit", cat.defaultUnit || cat.units?.[0] || "pcs"); } else { set("unit", ""); } set("selectedSizes", []); set("stockPerSize", {}); }}
                        style={{ padding: "8px 14px", borderRadius: 100, fontSize: 13, fontFamily: "inherit", cursor: "pointer", transition: "all 0.12s", border: `1px solid ${active ? C.green : C.border}`, background: active ? C.green : C.white, color: active ? C.white : C.text, fontWeight: active ? 700 : 500, display: "flex", alignItems: "center", gap: 6 }}>
                        {cat.emoji} {cat.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Durasi (untuk jenis layanan) */}
              {config.hasDuration && form.category && (
                <div style={{ animation: "fadeIn 0.2s ease" }}>
                  <FL>Durasi <span style={{ fontWeight: 400, textTransform: "none", letterSpacing: 0, fontSize: 11, color: C.muted }}>(opsional)</span></FL>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 16 }}>
                    {DURATIONS.map((d) => <Chip key={d} label={d} selected={form.duration === d} onClick={() => set("duration", form.duration === d ? "" : d)} accent={C.purple} />)}
                  </div>
                  <FL>Jenis harga</FL>
                  <div style={{ display: "flex", gap: 8 }}>
                    {PRICING_TYPES.map((pt) => {
                      const active = form.pricingType === pt.value;
                      return <button key={pt.value} type="button" onClick={() => set("pricingType", pt.value)} style={{ flex: 1, padding: 10, borderRadius: 10, fontSize: 12, fontFamily: "inherit", cursor: "pointer", border: `1px solid ${active ? C.purpleBorder : C.border}`, background: active ? C.purpleLight : C.white, color: active ? C.purple : C.muted, fontWeight: active ? 700 : 500 }}>{pt.label}</button>;
                    })}
                  </div>
                </div>
              )}

              {/* Pilih satuan */}
              {config.hasUnit && selectedCat && !selectedCat.unitMode && selectedCat.units && (
                <div style={{ animation: "fadeIn 0.2s ease" }}>
                  <FL>Satuan <span style={{ color: C.gold }}>*</span></FL>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                    {selectedCat.units.map((u) => <Chip key={u} label={u} selected={form.unit === u} onClick={() => set("unit", u)} />)}
                  </div>
                </div>
              )}

              {/* Pilih ukuran (khusus pakaian/sepatu) */}
              {config.hasSizes && selectedCat?.unitMode === "sizes" && !form.hasVariants && (
                <div style={{ animation: "fadeIn 0.2s ease" }}>
                  <FL>Ukuran tersedia <span style={{ color: C.gold }}>*</span></FL>
                  {selectedCat.sizeGroups!.map((group) => (
                    <div key={group.label} style={{ marginBottom: 14 }}>
                      <p style={{ fontSize: 11, color: C.muted, marginBottom: 7, fontWeight: 600 }}>{group.label}</p>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                        {group.sizes.map((size) => <Chip key={size} label={size} selected={form.selectedSizes.includes(size)} onClick={() => toggleSize(size)} accent={C.purple} />)}
                      </div>
                    </div>
                  ))}
                  {form.selectedSizes.length > 0 && (
                    <div style={{ background: C.purpleLight, border: `1px solid ${C.purpleBorder}`, borderRadius: 12, padding: "14px 16px", marginTop: 4 }}>
                      <p style={{ fontSize: 12, color: C.purple, marginBottom: 12, fontWeight: 700 }}>Stok per ukuran:</p>
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(90px, 1fr))", gap: 10 }}>
                        {form.selectedSizes.map((size) => (
                          <div key={size}>
                            <p style={{ fontSize: 11, color: C.purple, marginBottom: 5, fontWeight: 700, textAlign: "center" }}>{size}</p>
                            <input type="number" min="0" className="inp" value={form.stockPerSize[size] || ""} onChange={(e) => set("stockPerSize", { ...form.stockPerSize, [size]: e.target.value })} placeholder="0" style={{ ...inp, textAlign: "center", padding: "8px", fontSize: 14, fontWeight: 600 }} />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Harga */}
              {form.category && (
                <div style={{ animation: "fadeIn 0.2s ease" }}>
                  <FL>{config.priceLabel} dalam IDR{form.unit && config.hasUnit ? ` (per ${form.unit})` : ""} <span style={{ color: C.gold }}>*</span></FL>
                  <div style={{ position: "relative" }}>
                    <input type="number" min="0" className="inp" required value={form.price} onChange={(e) => set("price", e.target.value)} placeholder="Contoh: 2500"
                      style={{ ...inp, borderColor: form.price ? C.goldBorder : C.border, paddingRight: 60, fontSize: 16, fontWeight: 600 }} />
                    <span style={{ position: "absolute", right: 14, top: "50%", transform: "translateY(-50%)", fontSize: 12, fontWeight: 700, color: C.muted }}>IDR</span>
                  </div>
                  {form.price && !isNaN(parseFloat(form.price)) && (
                    <p style={{ fontSize: 12, color: C.green, marginTop: 5, fontWeight: 600 }}>✓ {parseFloat(form.price).toLocaleString("id-ID")} IDR</p>
                  )}
                </div>
              )}

              {/* Stok global */}
              {config.hasStock && selectedCat && selectedCat.unitMode !== "sizes" && form.unit && !form.hasVariants && (
                <div style={{ animation: "fadeIn 0.2s ease" }}>
                  <FL>{bizType === "transport" ? "Jumlah tempat duduk tersedia" : "Jumlah stok"} <span style={{ color: C.gold }}>*</span></FL>
                  <input type="number" min="0" className="inp" required value={form.globalStock} onChange={(e) => set("globalStock", e.target.value)} placeholder="Contoh: 30" style={{ ...inp, borderColor: form.globalStock ? C.greenBorder : C.border }} />
                </div>
              )}

              {/* Varian (khusus penjual produk) */}
              {form.category && bizType === "products_seller" && (
                <div style={{ borderTop: `1px solid ${C.border}`, paddingTop: 20 }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
                    <div>
                      <p style={{ fontSize: 13, fontWeight: 800, color: C.text }}>🎨 Warna / Desain / Varian</p>
                      <p style={{ fontSize: 12, color: C.muted, marginTop: 2 }}>Punya beberapa warna atau desain? Tambahkan di sini.</p>
                    </div>
                    {!form.hasVariants && <button type="button" onClick={() => { set("hasVariants", true); addVariant(); }} style={{ background: C.purpleLight, border: `1px solid ${C.purpleBorder}`, borderRadius: 10, color: C.purple, cursor: "pointer", padding: "8px 14px", fontSize: 13, fontWeight: 700, fontFamily: "inherit", whiteSpace: "nowrap" }}>+ Tambah</button>}
                  </div>
                  {form.hasVariants && (
                    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                      {form.variants.length > 0 && (
                        <div style={{ background: C.purpleLight, border: `1px solid ${C.purpleBorder}`, borderRadius: 10, padding: "10px 14px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                          <span style={{ fontSize: 13, color: C.purple, fontWeight: 700 }}>{form.variants.length} varian — total stok: {variantTotalStock}</span>
                        </div>
                      )}
                      {form.variants.map((v, i) => <VariantRow key={v._key} variant={v} index={i} onChange={changeVariant} onDelete={deleteVariant} onUpload={uploadVariantImage} />)}
                      <button type="button" onClick={addVariant} style={{ width: "100%", padding: "12px", background: C.white, border: `2px dashed ${C.purpleBorder}`, borderRadius: 12, color: C.purple, cursor: "pointer", fontSize: 14, fontWeight: 700, fontFamily: "inherit", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>+ Tambah varian</button>
                      <button type="button" onClick={() => { set("variants", []); set("hasVariants", false); }} style={{ background: "none", border: "none", color: C.muted, cursor: "pointer", fontSize: 12, fontFamily: "inherit", textDecoration: "underline", padding: 0, alignSelf: "center" }}>Hapus semua varian</button>
                    </div>
                  )}
                </div>
              )}

              {/* Deskripsi */}
              {form.category && (
                <div>
                  <button type="button" onClick={() => setShowDesc(!showDesc)} style={{ background: "none", border: "none", color: C.muted, cursor: "pointer", fontSize: 13, fontFamily: "inherit", padding: 0, display: "flex", alignItems: "center", gap: 6, fontWeight: 600 }}>
                    <span style={{ display: "inline-block", transition: "transform 0.2s", transform: showDesc ? "rotate(90deg)" : "none" }}>▶</span>
                    {showDesc ? "Sembunyikan deskripsi" : "Tambah deskripsi (opsional)"}
                  </button>
                  {showDesc && (
                    <div style={{ marginTop: 10, animation: "fadeIn 0.2s ease" }}>
                      <textarea className="inp" value={form.description} onChange={(e) => set("description", e.target.value)} rows={3} placeholder={config.descPlaceholder} style={{ ...inp, resize: "none", marginTop: 6 }} />
                      <p style={{ fontSize: 11, color: C.muted, marginTop: 4 }}>Bot akan menggunakan teks ini untuk mendeskripsikan produk kepada pelanggan.</p>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Footer modal */}
            <div style={{ padding: "16px 24px", borderTop: `1px solid ${C.border}`, display: "flex", gap: 10, flexShrink: 0, background: C.white }}>
              <button type="button" onClick={() => setShowModal(false)} style={{ flex: 1, padding: 12, borderRadius: 12, border: `1px solid ${C.border}`, background: C.white, fontSize: 14, fontWeight: 700, cursor: "pointer", color: C.muted, fontFamily: "inherit" }}>Batal</button>
              <button type="button" onClick={handleSave} disabled={saving || !canSave}
                style={{ flex: 2, padding: 12, borderRadius: 12, border: "none", background: !canSave ? C.bg : saving ? "#9CA3AF" : C.green, color: !canSave ? C.muted : C.white, fontSize: 15, fontWeight: 900, cursor: saving || !canSave ? "not-allowed" : "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 8, boxShadow: (!canSave || saving) ? "none" : "0 4px 14px rgba(27,67,50,0.25)", transition: "all 0.2s", fontFamily: "inherit" }}>
                {saving || form.imageUploading || anyVariantUploading
                  ? <><span style={{ width: 14, height: 14, border: "2px solid rgba(255,255,255,0.3)", borderTopColor: "#fff", borderRadius: "50%", animation: "spin 0.8s linear infinite", display: "inline-block" }} />{anyVariantUploading ? "Unggah varian…" : form.imageUploading ? "Mengunggah…" : "Menyimpan…"}</>
                  : !canSave ? "Lengkapi kolom yang wajib diisi"
                  : editing ? "✅ Simpan perubahan"
                  : `✅ Tambah ${config.itemLabel}`}
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}