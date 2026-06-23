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
  // Travel / Hajj accent
  teal: "#0F766E", tealLight: "#F0FDFA", tealBorder: "#99F6E4",
  indigo: "#3730A3", indigoLight: "#EEF2FF", indigoBorder: "#C7D2FE",
};

function useBusinessType(): BusinessType | null {
  const [type, setType] = useState<BusinessType | null>(null);
  useEffect(() => {
    authApi.me().then((r) => setType(r.data.business_type)).catch(() => {});
  }, []);
  return type;
}

// ── Catalog config ─────────────────────────────────────────────────────────────
interface CatalogConfig {
  pageTitle: string; pageIcon: string;
  itemLabel: string; itemLabelPlural: string; addLabel: string;
  emptyTitle: string; emptyDesc: string;
  hasStock: boolean; hasUnit: boolean; hasSizes: boolean; hasDuration: boolean;
  hasTravelFields: boolean;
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

    // ── TRAVEL / HAJJ & UMRAH ──────────────────────────────────────────────────
    case "travel_packages":
      return {
        pageTitle: "Paket Haji & Umrah", pageIcon: "🕌",
        itemLabel: "paket", itemLabelPlural: "paket", addLabel: "Tambah Paket",
        emptyTitle: "Belum ada paket perjalanan",
        emptyDesc: "Tambahkan paket Haji atau Umrah Anda. Bot WhatsApp akan mempresentasikannya kepada calon jamaah dan memulai proses pendaftaran secara otomatis.",
        hasStock: false, hasUnit: false, hasSizes: false, hasDuration: false,
        hasTravelFields: true,
        priceSuffix: "IDR", namePlaceholder: "Contoh: Umrah Reguler 9 Hari, Haji Plus 2025…",
        descPlaceholder: "Fasilitas, itinerary, jadwal, keunggulan paket…",
        priceLabel: "Harga per orang (pax)",
        categories: [
          { value: "umrah_reguler",  label: "Umrah Reguler",  emoji: "🕌" },
          { value: "umrah_plus",     label: "Umrah Plus",     emoji: "✨" },
          { value: "umrah_vip",      label: "Umrah VIP",      emoji: "👑" },
          { value: "haji_plus",      label: "Haji Plus",      emoji: "🕋" },
          { value: "haji_khusus",    label: "Haji Khusus",    emoji: "⭐" },
          { value: "wisata_religi",  label: "Wisata Religi",  emoji: "🌍" },
          { value: "paket_custom",   label: "Paket Khusus",   emoji: "🎯" },
        ],
      };

    case "fnb":
      return {
        pageTitle: "Menu Saya", pageIcon: "🍽️",
        itemLabel: "menu", itemLabelPlural: "menu", addLabel: "Tambah Menu",
        emptyTitle: "Menu Anda masih kosong", emptyDesc: "Tambahkan hidangan, minuman, dan dessert Anda.",
        hasStock: false, hasUnit: false, hasSizes: false, hasDuration: false, hasTravelFields: false,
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
        emptyDesc: "Tambahkan rute perjalanan beserta tarifnya.",
        hasStock: true, hasUnit: true, hasSizes: false, hasDuration: false, hasTravelFields: false,
        priceSuffix: "IDR", namePlaceholder: "Contoh: Jakarta → Bandung…",
        descPlaceholder: "Jadwal keberangkatan, titik berangkat, durasi…",
        priceLabel: "Harga per tempat duduk",
        categories: [
          { value: "bus",       label: "Bus",               emoji: "🚌", units: ["tempat duduk", "tiket"], defaultUnit: "tempat duduk" },
          { value: "minibus",   label: "Minibus",           emoji: "🚐", units: ["tempat duduk", "tiket"], defaultUnit: "tempat duduk" },
          { value: "taxi",      label: "Taksi / Mobil",     emoji: "🚗", units: ["tempat duduk", "perjalanan"], defaultUnit: "tempat duduk" },
          { value: "moto",      label: "Ojek",              emoji: "🛺", units: ["tempat duduk", "perjalanan"], defaultUnit: "tempat duduk" },
          { value: "avion",     label: "Penerbangan",       emoji: "✈️", units: ["tiket", "tempat duduk"], defaultUnit: "tiket" },
          { value: "location",  label: "Sewa Kendaraan",    emoji: "🔑", units: ["hari", "jam", "km"], defaultUnit: "hari" },
          { value: "transfert", label: "Transfer Bandara",  emoji: "🛬", units: ["perjalanan", "tempat duduk"], defaultUnit: "perjalanan" },
        ],
      };

    case "health":
      return {
        pageTitle: "Layanan Saya", pageIcon: "🏥",
        itemLabel: "layanan", itemLabelPlural: "layanan", addLabel: "Tambah Layanan",
        emptyTitle: "Belum ada layanan terdaftar", emptyDesc: "Tambahkan konsultasi dan layanan medis Anda.",
        hasStock: false, hasUnit: false, hasSizes: false, hasDuration: true, hasTravelFields: false,
        priceSuffix: "IDR", namePlaceholder: "Contoh: Konsultasi umum, Pemeriksaan darah…",
        descPlaceholder: "Deskripsi layanan, persiapan yang diperlukan…",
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
        emptyTitle: "Belum ada kelas terdaftar", emptyDesc: "Tambahkan kelas dan pelatihan Anda.",
        hasStock: true, hasUnit: true, hasSizes: false, hasDuration: true, hasTravelFields: false,
        priceSuffix: "IDR", namePlaceholder: "Contoh: Matematika SD, Bahasa Inggris pemula…",
        descPlaceholder: "Silabus, level yang dibutuhkan, materi…",
        priceLabel: "Biaya pendaftaran / SPP",
        categories: [
          { value: "primaire",     label: "SD",               emoji: "🏫", units: ["bulan", "triwulan", "tahun"], defaultUnit: "bulan" },
          { value: "secondaire",   label: "SMP/SMA",          emoji: "🏛️", units: ["bulan", "triwulan", "tahun"], defaultUnit: "bulan" },
          { value: "superieur",    label: "Perguruan Tinggi", emoji: "🎓", units: ["bulan", "semester", "tahun"], defaultUnit: "semester" },
          { value: "formation",    label: "Pelatihan Kerja",  emoji: "💼", units: ["sesi", "minggu", "bulan"], defaultUnit: "bulan" },
          { value: "langue",       label: "Bahasa",           emoji: "🌍", units: ["sesi", "minggu", "bulan"], defaultUnit: "bulan" },
          { value: "informatique", label: "Komputer",         emoji: "💻", units: ["sesi", "minggu", "bulan"], defaultUnit: "bulan" },
          { value: "cours_part",   label: "Les Privat",       emoji: "📖", units: ["sesi", "jam", "bulan"], defaultUnit: "sesi" },
          { value: "autre_edu",    label: "Lainnya",          emoji: "📚", units: ["sesi", "bulan", "tahun"], defaultUnit: "bulan" },
        ],
      };

    case "real_estate":
      return {
        pageTitle: "Properti Saya", pageIcon: "🏠",
        itemLabel: "properti", itemLabelPlural: "properti", addLabel: "Tambah Properti",
        emptyTitle: "Belum ada properti terdaftar", emptyDesc: "Tambahkan properti untuk disewa atau dijual.",
        hasStock: true, hasUnit: true, hasSizes: false, hasDuration: false, hasTravelFields: false,
        priceSuffix: "IDR", namePlaceholder: "Contoh: Villa 3 kamar Bali…",
        descPlaceholder: "Luas, lokasi lengkap, fasilitas, kondisi…",
        priceLabel: "Harga (sewa bulanan atau harga jual)",
        categories: [
          { value: "location_maison",  label: "Sewa Rumah",     emoji: "🏠", units: ["bulan", "tahun"], defaultUnit: "bulan" },
          { value: "location_appart",  label: "Sewa Apartemen", emoji: "🏢", units: ["bulan", "tahun"], defaultUnit: "bulan" },
          { value: "location_bureau",  label: "Sewa Kantor",    emoji: "🏗️", units: ["bulan", "tahun"], defaultUnit: "bulan" },
          { value: "vente_maison",     label: "Jual Rumah",     emoji: "🔑", units: ["unit", "properti"], defaultUnit: "unit" },
          { value: "vente_terrain",    label: "Jual Tanah",     emoji: "🌳", units: ["unit", "m²"], defaultUnit: "unit" },
          { value: "vente_immeuble",   label: "Jual Gedung",    emoji: "🏦", units: ["unit", "properti"], defaultUnit: "unit" },
          { value: "autre_immo",       label: "Lainnya",        emoji: "🏘️", units: ["unit", "bulan"], defaultUnit: "unit" },
        ],
      };

    case "events":
      return {
        pageTitle: "Layanan Acara Saya", pageIcon: "🎉",
        itemLabel: "layanan", itemLabelPlural: "layanan", addLabel: "Tambah Layanan",
        emptyTitle: "Belum ada layanan acara terdaftar", emptyDesc: "Tambahkan layanan acara Anda.",
        hasStock: false, hasUnit: false, hasSizes: false, hasDuration: false, hasTravelFields: false,
        priceSuffix: "IDR", namePlaceholder: "Contoh: DJ + Sound System 6 jam…",
        descPlaceholder: "Yang termasuk, durasi, peralatan yang disediakan…",
        priceLabel: "Tarif dasar",
        categories: [
          { value: "dj",          label: "DJ / Musik",    emoji: "🎵" },
          { value: "photo",       label: "Foto / Video",  emoji: "📸" },
          { value: "deco",        label: "Dekorasi",      emoji: "💐" },
          { value: "traiteur",    label: "Katering",      emoji: "🍽️" },
          { value: "animation",   label: "Hiburan",       emoji: "🎤" },
          { value: "organisation",label: "Penyelenggara", emoji: "🎪" },
          { value: "autre_event", label: "Lainnya",       emoji: "🎉" },
        ],
      };

    case "service_information":
      return {
        pageTitle: "Layanan Saya", pageIcon: "🛠️",
        itemLabel: "layanan", itemLabelPlural: "layanan", addLabel: "Tambah Layanan",
        emptyTitle: "Belum ada layanan", emptyDesc: "Tambahkan layanan Anda.",
        hasStock: false, hasUnit: false, hasSizes: false, hasDuration: true, hasTravelFields: false,
        priceSuffix: "IDR", namePlaceholder: "Contoh: Potong + blow dry, Pijat relaksasi…",
        descPlaceholder: "Deskripsikan layanan Anda…", priceLabel: "Harga",
        categories: [
          { value: "coiffure",       label: "Rambut",                emoji: "✂️" },
          { value: "beaute",         label: "Kecantikan & Perawatan", emoji: "💅" },
          { value: "massage",        label: "Pijat & Spa",           emoji: "💆" },
          { value: "medical",        label: "Medis / Kesehatan",     emoji: "🏥" },
          { value: "juridique",      label: "Hukum",                 emoji: "⚖️" },
          { value: "comptabilite",   label: "Akuntansi",             emoji: "📊" },
          { value: "informatique",   label: "Komputer",              emoji: "💻" },
          { value: "formation",      label: "Pelatihan",             emoji: "📚" },
          { value: "transport",      label: "Transportasi",          emoji: "🚗" },
          { value: "nettoyage",      label: "Kebersihan",            emoji: "🧹" },
          { value: "evenement",      label: "Acara",                 emoji: "🎉" },
          { value: "photo",          label: "Foto / Video",          emoji: "📷" },
          { value: "autre_service",  label: "Lainnya",               emoji: "🔧" },
        ],
      };

    default:
      return {
        pageTitle: "Produk Saya", pageIcon: "📦",
        itemLabel: "produk", itemLabelPlural: "produk", addLabel: "Tambah Produk",
        emptyTitle: "Tambahkan produk pertama Anda",
        emptyDesc: "Setelah ditambahkan, bot WhatsApp dapat mempresentasikan produk ini dan menerima pesanan secara otomatis.",
        hasStock: true, hasUnit: true, hasSizes: true, hasDuration: false, hasTravelFields: false,
        priceSuffix: "IDR", namePlaceholder: "Contoh: Dress batik biru, Beras 5kg…",
        descPlaceholder: "Bahan, warna, penggunaan…", priceLabel: "Harga",
        categories: [
          { value: "vetements",    label: "Pakaian",            emoji: "👗", unitMode: "sizes" as UnitMode, sizeGroups: [
            { label: "Ukuran standar", sizes: ["XS","S","M","L","XL","XXL","XXXL"] },
            { label: "Ukuran angka",   sizes: ["34","36","38","40","42","44","46","48","50"] },
            { label: "Satu ukuran",    sizes: ["Satu ukuran"] },
          ]},
          { value: "chaussures",   label: "Sepatu",             emoji: "👟", unitMode: "sizes" as UnitMode, sizeGroups: [
            { label: "Dewasa",    sizes: ["36","37","38","39","40","41","42","43","44","45","46"] },
            { label: "Anak-anak", sizes: ["20","21","22","23","24","25","26","27","28","29","30","31","32","33","34","35"] },
          ]},
          { value: "accessoires",  label: "Tas & Aksesori",     emoji: "👜", units: ["pcs","paket 2","paket 3","paket 5"] },
          { value: "alimentation", label: "Makanan",            emoji: "🥕", units: ["kg","g","500g","liter","karung","kotak","botol","sachet","pcs","paket"] },
          { value: "boissons",     label: "Minuman & Jus",      emoji: "🥤", units: ["liter","cl","botol","karton","paket 6","paket 12"] },
          { value: "cosmetiques",  label: "Kosmetik",           emoji: "💄", units: ["botol","tube","pot","pcs","kit","paket 2"] },
          { value: "electronique", label: "Elektronik",         emoji: "📱", units: ["pcs","kit"], defaultUnit: "pcs" },
          { value: "electromenager",label: "Peralatan Rumah",   emoji: "🍳", units: ["pcs"], defaultUnit: "pcs" },
          { value: "meubles",      label: "Furnitur & Dekorasi",emoji: "🛋️", units: ["pcs","set"], defaultUnit: "pcs" },
          { value: "tissus",       label: "Kain & Batik",       emoji: "🧵", units: ["meter","2 meter","6 yard","rol","pcs"] },
          { value: "materiel",     label: "Material Bangunan",  emoji: "🧱", units: ["pcs","kg","ton","karung","meter","karton"] },
          { value: "medicaments",  label: "Farmasi",            emoji: "💊", units: ["kotak","botol","tablet","sachet","tube"] },
          { value: "jouets",       label: "Mainan",             emoji: "🧸", units: ["pcs","paket","kit"], defaultUnit: "pcs" },
          { value: "autre",        label: "Lainnya",            emoji: "📦", units: ["pcs","kg","liter","meter","karung","kotak","paket"] },
        ],
      };
  }
}

// ── Travel-specific form fields ────────────────────────────────────────────────
interface TravelFields {
  departureDate: string;
  returnDate: string;
  departureCity: string;
  destination: string;
  durationDays: string;
  hotelMakkah: string;
  hotelMakkahRating: string;
  hotelMadinah: string;
  hotelMadinahRating: string;
  airline: string;
  quotaTotal: string;
  quotaRemaining: string;
  dpMinimum: string;
}

const EMPTY_TRAVEL: TravelFields = {
  departureDate: "", returnDate: "", departureCity: "", destination: "",
  durationDays: "", hotelMakkah: "", hotelMakkahRating: "5",
  hotelMadinah: "", hotelMadinahRating: "5",
  airline: "", quotaTotal: "", quotaRemaining: "", dpMinimum: "",
};

const AIRLINES = [
  "Garuda Indonesia", "Saudi Airlines (Saudia)", "Lion Air", "Batik Air",
  "Air Asia", "Citilink", "Flynas", "flyadeal", "Lainnya",
];

// ── Tipe data ──────────────────────────────────────────────────────────────────
interface VariantDraft {
  _key: string; id?: string; name: string; color_hex: string; image_url: string; stock: string; uploading: boolean;
}
interface FormState {
  name: string; description: string; price: string; image_url: string; imageUploading: boolean;
  category: string; unit: string; selectedSizes: string[]; stockPerSize: Record<string, string>;
  globalStock: string; duration: string; pricingType: string; variants: VariantDraft[]; hasVariants: boolean;
  travel: TravelFields;
}
const EMPTY_FORM: FormState = {
  name: "", description: "", price: "", image_url: "", imageUploading: false,
  category: "", unit: "", selectedSizes: [], stockPerSize: {}, globalStock: "",
  duration: "", pricingType: "fixed", variants: [], hasVariants: false,
  travel: EMPTY_TRAVEL,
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

const STAR_RATINGS = ["3","4","5"];

// ── Payload builders ───────────────────────────────────────────────────────────
function buildVariantsPayload(variants: VariantDraft[]) {
  return variants.map((v, i) => ({
    name: v.name.trim(), color_hex: v.color_hex || null, image_url: v.image_url || null,
    stock: parseInt(v.stock || "0", 10), sort_order: i,
  }));
}

function buildTravelPayload(form: FormState) {
  const t = form.travel;
  const quota = parseInt(t.quotaTotal || "0", 10);
  const remaining = t.quotaRemaining ? parseInt(t.quotaRemaining, 10) : quota;
  return {
    name: form.name,
    description: form.description || "",
    price: parseFloat(form.price),
    stock: remaining,
    unit: "pax",
    image_url: form.image_url || null,
    variants: [],
    departure_date:       t.departureDate || null,
    return_date:          t.returnDate || null,
    departure_city:       t.departureCity || null,
    destination:          t.destination || "Arab Saudi",
    duration_days:        t.durationDays ? parseInt(t.durationDays) : null,
    hotel_makkah:         t.hotelMakkah || null,
    hotel_makkah_rating:  t.hotelMakkahRating ? parseInt(t.hotelMakkahRating) : null,
    hotel_madinah:        t.hotelMadinah || null,
    hotel_madinah_rating: t.hotelMadinahRating ? parseInt(t.hotelMadinahRating) : null,
    airline:              t.airline || null,
    quota_total:          quota || null,
    quota_remaining:      remaining || null,
    dp_minimum:           t.dpMinimum ? parseFloat(t.dpMinimum) : null,
  };
}

function buildPayload(form: FormState, config: CatalogConfig, cat?: Category) {
  if (config.hasTravelFields) return buildTravelPayload(form);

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

  if (config.hasTravelFields) {
    const pp = p as any;
    return {
      ...EMPTY_FORM,
      name: p.name, price: String(p.price), image_url: p.image_url || "",
      category: "umrah_reguler", description: p.description || "",
      travel: {
        departureDate:      pp.departure_date?.split("T")[0] || "",
        returnDate:         pp.return_date?.split("T")[0] || "",
        departureCity:      pp.departure_city || "",
        destination:        pp.destination || "Arab Saudi",
        durationDays:       pp.duration_days ? String(pp.duration_days) : "",
        hotelMakkah:        pp.hotel_makkah || "",
        hotelMakkahRating:  pp.hotel_makkah_rating ? String(pp.hotel_makkah_rating) : "5",
        hotelMadinah:       pp.hotel_madinah || "",
        hotelMadinahRating: pp.hotel_madinah_rating ? String(pp.hotel_madinah_rating) : "5",
        airline:            pp.airline || "",
        quotaTotal:         pp.quota_total ? String(pp.quota_total) : "",
        quotaRemaining:     pp.quota_remaining ? String(pp.quota_remaining) : "",
        dpMinimum:          pp.dp_minimum ? String(pp.dp_minimum) : "",
      },
    };
  }

  const sizeMatch = p.description?.match(/Ukuran tersedia: (.+)/);
  if (sizeMatch) {
    const pairs = sizeMatch[1].split(", ");
    const selectedSizes: string[] = []; const stockPerSize: Record<string, string> = {};
    pairs.forEach((pair) => { const [size, qty] = pair.split(": "); if (size) { selectedSizes.push(size); stockPerSize[size] = qty || "0"; } });
    return { ...EMPTY_FORM, name: p.name, price: String(p.price), image_url: p.image_url || "", category: "vetements", description: p.description?.replace(/\nUkuran tersedia:.+/, "") || "", selectedSizes, stockPerSize, variants: variantDrafts, hasVariants, travel: EMPTY_TRAVEL };
  }
  const durationMatch = p.description?.match(/\nDurasi: (.+)/);
  const cleanDesc = p.description?.replace(/\nDurasi: .+/, "") || "";
  return { ...EMPTY_FORM, name: p.name, price: String(p.price), image_url: p.image_url || "", category: "autre", description: cleanDesc, unit: p.unit, globalStock: String(p.stock), duration: durationMatch?.[1] || "", variants: variantDrafts, hasVariants, travel: EMPTY_TRAVEL };
}

// ── UI atoms ───────────────────────────────────────────────────────────────────
function Chip({ label, selected, onClick, accent = C.green }: { label: string; selected: boolean; onClick: () => void; accent?: string }) {
  return <button type="button" onClick={onClick} style={{ padding: "6px 13px", borderRadius: 100, fontSize: 12, fontFamily: "inherit", cursor: "pointer", transition: "all 0.12s", border: `1px solid ${selected ? accent : C.border}`, background: selected ? C.greenLight : C.white, color: selected ? accent : C.muted, fontWeight: selected ? 700 : 500 }}>{label}</button>;
}
function FL({ children }: { children: React.ReactNode }) {
  return <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: C.muted, textTransform: "uppercase" as const, letterSpacing: "0.06em", marginBottom: 8 }}>{children}</label>;
}
const inp: React.CSSProperties = { width: "100%", padding: "11px 14px", background: "#fff", border: `1px solid ${C.border}`, borderRadius: 10, color: C.text, fontSize: 14, fontFamily: "inherit", outline: "none", boxSizing: "border-box", transition: "border-color 0.2s" };

// ── Star rating selector ───────────────────────────────────────────────────────
function StarSelector({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div style={{ display: "flex", gap: 6 }}>
      {STAR_RATINGS.map(r => (
        <button key={r} type="button" onClick={() => onChange(r)}
          style={{ padding: "5px 12px", borderRadius: 8, fontSize: 13, fontFamily: "inherit", cursor: "pointer",
            border: `1px solid ${value === r ? C.gold : C.border}`,
            background: value === r ? C.goldLight : C.white,
            color: value === r ? C.orange : C.muted, fontWeight: value === r ? 700 : 500 }}>
          {"⭐".repeat(parseInt(r))} {r}★
        </button>
      ))}
    </div>
  );
}

// ── Travel fields panel ────────────────────────────────────────────────────────
function TravelFieldsPanel({ travel, onChange }: {
  travel: TravelFields;
  onChange: (t: TravelFields) => void;
}) {
  const set = (k: keyof TravelFields, v: string) => onChange({ ...travel, [k]: v });

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      {/* Banner */}
      <div style={{ background: C.indigoLight, border: `1px solid ${C.indigoBorder}`, borderRadius: 12, padding: "12px 16px" }}>
        <p style={{ fontSize: 12, fontWeight: 700, color: C.indigo, margin: 0 }}>
          🕌 Lengkapi detail paket — bot akan menyampaikan informasi ini kepada calon jamaah secara otomatis.
        </p>
      </div>

      {/* Dates & duration */}
      <div>
        <FL>📅 Tanggal Keberangkatan & Kepulangan</FL>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          <div>
            <p style={{ fontSize: 11, color: C.muted, marginBottom: 4 }}>Berangkat</p>
            <input type="date" style={{ ...inp }} value={travel.departureDate} onChange={e => set("departureDate", e.target.value)} />
          </div>
          <div>
            <p style={{ fontSize: 11, color: C.muted, marginBottom: 4 }}>Pulang</p>
            <input type="date" style={{ ...inp }} value={travel.returnDate} onChange={e => set("returnDate", e.target.value)} />
          </div>
        </div>
        <div style={{ marginTop: 10 }}>
          <p style={{ fontSize: 11, color: C.muted, marginBottom: 4 }}>Durasi (hari)</p>
          <input type="number" min="1" style={{ ...inp, width: 120 }} placeholder="9" value={travel.durationDays} onChange={e => set("durationDays", e.target.value)} />
        </div>
      </div>

      {/* Cities */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
        <div>
          <FL>✈️ Kota Keberangkatan</FL>
          <input style={{ ...inp }} placeholder="Jakarta, Surabaya, Medan…" value={travel.departureCity} onChange={e => set("departureCity", e.target.value)} />
        </div>
        <div>
          <FL>🌍 Destinasi</FL>
          <input style={{ ...inp }} placeholder="Arab Saudi" value={travel.destination} onChange={e => set("destination", e.target.value)} />
        </div>
      </div>

      {/* Airline */}
      <div>
        <FL>✈️ Maskapai</FL>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {AIRLINES.map(a => (
            <button key={a} type="button" onClick={() => set("airline", a)}
              style={{ padding: "6px 12px", borderRadius: 8, fontSize: 12, fontFamily: "inherit", cursor: "pointer",
                border: `1px solid ${travel.airline === a ? C.teal : C.border}`,
                background: travel.airline === a ? C.tealLight : C.white,
                color: travel.airline === a ? C.teal : C.muted, fontWeight: travel.airline === a ? 700 : 500 }}>
              {a}
            </button>
          ))}
        </div>
        {travel.airline === "Lainnya" && (
          <input style={{ ...inp, marginTop: 8 }} placeholder="Nama maskapai…" value={travel.airline === "Lainnya" ? "" : travel.airline} onChange={e => set("airline", e.target.value)} />
        )}
      </div>

      {/* Hotels */}
      <div>
        <FL>🏨 Hotel Makkah</FL>
        <input style={{ ...inp, marginBottom: 8 }} placeholder="Contoh: Hotel Hilton Makkah Convention…" value={travel.hotelMakkah} onChange={e => set("hotelMakkah", e.target.value)} />
        <StarSelector value={travel.hotelMakkahRating} onChange={v => set("hotelMakkahRating", v)} />
      </div>

      <div>
        <FL>🏨 Hotel Madinah</FL>
        <input style={{ ...inp, marginBottom: 8 }} placeholder="Contoh: Hotel Dar Al Iman Intercontinental…" value={travel.hotelMadinah} onChange={e => set("hotelMadinah", e.target.value)} />
        <StarSelector value={travel.hotelMadinahRating} onChange={v => set("hotelMadinahRating", v)} />
      </div>

      {/* Quota */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
        <div>
          <FL>👥 Total Kuota (seat)</FL>
          <input type="number" min="1" style={{ ...inp }} placeholder="40" value={travel.quotaTotal} onChange={e => set("quotaTotal", e.target.value)} />
        </div>
        <div>
          <FL>✅ Kuota Tersisa</FL>
          <input type="number" min="0" style={{ ...inp }} placeholder="Sama dengan total jika baru" value={travel.quotaRemaining} onChange={e => set("quotaRemaining", e.target.value)} />
        </div>
      </div>

      {/* DP minimum */}
      <div>
        <FL>💰 DP Minimum (Rp)</FL>
        <div style={{ position: "relative" }}>
          <input type="number" min="0" style={{ ...inp, paddingRight: 60 }} placeholder="5000000" value={travel.dpMinimum} onChange={e => set("dpMinimum", e.target.value)} />
          <span style={{ position: "absolute", right: 14, top: "50%", transform: "translateY(-50%)", fontSize: 12, fontWeight: 700, color: C.muted }}>IDR</span>
        </div>
        {travel.dpMinimum && !isNaN(parseFloat(travel.dpMinimum)) && (
          <p style={{ fontSize: 12, color: C.teal, marginTop: 5, fontWeight: 600 }}>
            ✓ DP minimum: Rp {parseFloat(travel.dpMinimum).toLocaleString("id-ID")}
          </p>
        )}
      </div>
    </div>
  );
}

// ── Variant row ────────────────────────────────────────────────────────────────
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
                  {PRESET_COLORS.map((col) => <button key={col} type="button" onClick={() => { onChange(variant._key, "color_hex", col); setShowColorPicker(false); }} style={{ width: 24, height: 24, borderRadius: 6, background: col, border: variant.color_hex === col ? "2px solid #1B4332" : `1px solid ${C.border}`, cursor: "pointer" }} />)}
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

// ── Travel product card renderer ───────────────────────────────────────────────
function TravelProductCard({ p }: { p: Product }) {
  const pp = p as any;
  const quota = pp.quota_remaining ?? pp.quota_total ?? p.stock;
  const quotaTotal = pp.quota_total ?? 0;
  const pct = quotaTotal > 0 ? Math.round(((quotaTotal - quota) / quotaTotal) * 100) : 0;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6, maxWidth: 320 }}>
      {/* Quota bar */}
      {quotaTotal > 0 && (
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 3 }}>
            <span style={{ fontSize: 11, color: C.muted }}>Kuota terisi</span>
            <span style={{ fontSize: 11, fontWeight: 700, color: quota <= 5 ? C.red : C.green }}>
              {quota} seat tersisa
            </span>
          </div>
          <div style={{ height: 5, background: C.border, borderRadius: 100, overflow: "hidden" }}>
            <div style={{ width: `${pct}%`, height: "100%", background: pct >= 80 ? "#EF4444" : pct >= 50 ? "#F59E0B" : C.teal, borderRadius: 100 }} />
          </div>
        </div>
      )}
      {pp.departure_date && (
        <p style={{ fontSize: 12, color: C.muted }}>
          ✈️ {new Date(pp.departure_date).toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" })}
          {pp.return_date && ` → ${new Date(pp.return_date).toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" })}`}
        </p>
      )}
      {pp.departure_city && <p style={{ fontSize: 12, color: C.muted }}>🛫 {pp.departure_city}</p>}
      {pp.dp_minimum && (
        <p style={{ fontSize: 12, color: C.teal, fontWeight: 700 }}>
          💰 DP min: Rp {Number(pp.dp_minimum).toLocaleString("id-ID")}
        </p>
      )}
    </div>
  );
}

// ── Main page ──────────────────────────────────────────────────────────────────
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
  const isTravel = bizType === "travel_packages";

  const load = () =>
    productsApi.list()
      .then((r) => setProducts(r.data))
      .catch(() => toast.error("Tidak dapat memuat data. Coba lagi."))
      .finally(() => setLoading(false));

  useEffect(() => { load(); }, []);
  useEffect(() => { document.body.style.overflow = showModal ? "hidden" : ""; return () => { document.body.style.overflow = ""; }; }, [showModal]);

  const openCreate = () => {
    setEditing(null);
    const base = { ...EMPTY_FORM };
    if (isTravel) base.category = "umrah_reguler";
    setForm(base);
    setShowDesc(false);
    setShowModal(true);
  };
  const openEdit = (p: Product) => {
    setEditing(p);
    setForm(fromProduct(p, config));
    setShowDesc(!!(p.description));
    setShowModal(true);
  };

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
  const setTravel = (t: TravelFields) => setForm((p) => ({ ...p, travel: t }));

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
    if (isTravel) return true; // travel fields are optional extras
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
    if (!isTravel && form.hasVariants) {
      if (form.variants.length === 0) { toast.error("Tambahkan minimal satu varian."); return; }
      if (form.variants.find((v) => !v.name.trim())) { toast.error("Beri nama untuk setiap varian."); return; }
    } else if (!isTravel && config.hasStock && selectedCat?.unitMode !== "sizes") {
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
    if (isTravel) {
      const pp = p as any;
      const remaining = pp.quota_remaining ?? pp.quota_total ?? p.stock;
      if (remaining === 0) return <span style={{ color: C.red, fontWeight: 700, fontSize: 13 }}>🔴 Kuota Penuh</span>;
      if (remaining <= 5) return <span style={{ color: C.orange, fontWeight: 700, fontSize: 13 }}>⚠️ {remaining} seat</span>;
      return <span style={{ color: C.teal, fontWeight: 700, fontSize: 13 }}>✅ {remaining} seat</span>;
    }
    if (config.hasDuration || !config.hasStock) return <span style={{ color: C.green, fontWeight: 600, fontSize: 13 }}>✓ Tersedia</span>;
    const hasVariants = p.variants && p.variants.length > 0;
    if (hasVariants) {
      const active = p.variants.filter((v) => v.is_active);
      const inStock = active.filter((v) => v.stock > 0);
      if (inStock.length === 0) return <span style={{ color: C.red, fontWeight: 700, fontSize: 13 }}>⚠️ Habis</span>;
      return <span style={{ color: C.green, fontWeight: 700, fontSize: 13 }}>{inStock.length}/{active.length} varian</span>;
    }
    if (p.stock === 0) return <span style={{ color: C.red, fontWeight: 700, fontSize: 13 }}>⚠️ Stok habis</span>;
    return <span style={{ color: p.stock <= 3 ? "#D97706" : C.green, fontWeight: 700, fontSize: 14 }}>{p.stock} <span style={{ fontWeight: 500, color: C.muted, fontSize: 12 }}>{p.unit}</span></span>;
  };

  if (!bizType) return null;

  return (
    <div style={{ maxWidth: 1280, margin: "0 auto", padding: "24px 20px" }}>
      <style>{`
        .prod-row { transition: background 0.15s; }
        .prod-row:hover { background: ${isTravel ? C.tealLight : C.goldLight} !important; }
        .inp:focus { border-color: ${isTravel ? C.tealBorder : C.greenBorder} !important; }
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
          <button onClick={openCreate} style={{ background: isTravel ? C.teal : C.green, color: C.white, border: "none", borderRadius: 12, padding: "12px 22px", fontSize: 15, fontWeight: 800, cursor: "pointer", display: "flex", alignItems: "center", gap: 8, boxShadow: `0 4px 14px ${isTravel ? "rgba(15,118,110,0.25)" : "rgba(27,67,50,0.25)"}` }}>
            + {config.addLabel}
          </button>
        </div>

        {/* Travel info banner */}
        {isTravel && (
          <div style={{ marginTop: 16, background: C.indigoLight, border: `1px solid ${C.indigoBorder}`, borderRadius: 14, padding: "14px 18px" }}>
            <p style={{ fontSize: 13, color: C.indigo, fontWeight: 700, margin: "0 0 4px" }}>
              🕌 Katalog Paket Haji & Umrah
            </p>
            <p style={{ fontSize: 12, color: "#4338CA", margin: 0, lineHeight: 1.6 }}>
              Setiap paket yang Anda tambahkan akan otomatis ditampilkan oleh bot kepada calon jamaah beserta detail hotel, maskapai, kuota, dan ketentuan DP.
            </p>
          </div>
        )}
      </div>

      {loading ? (
        <div style={{ textAlign: "center", padding: "100px 0", color: C.muted }}><div style={{ fontSize: 32, marginBottom: 12 }}>⏳</div>Memuat…</div>
      ) : products.length === 0 ? (
        <div style={{ background: C.white, borderRadius: 20, border: `1px solid ${C.border}`, padding: "80px 40px", textAlign: "center" }}>
          <div style={{ fontSize: 64, marginBottom: 16 }}>{config.pageIcon}</div>
          <h2 style={{ fontSize: 20, fontWeight: 800, color: C.text, marginBottom: 8 }}>{config.emptyTitle}</h2>
          <p style={{ color: C.muted, maxWidth: 380, margin: "0 auto 24px", lineHeight: 1.6 }}>{config.emptyDesc}</p>
          <button onClick={openCreate} style={{ background: isTravel ? C.teal : C.green, color: C.white, border: "none", borderRadius: 12, padding: "12px 28px", fontSize: 15, fontWeight: 700, cursor: "pointer" }}>+ {config.addLabel}</button>
        </div>
      ) : (
        <div style={{ background: C.white, borderRadius: 20, border: `1px solid ${C.border}`, overflow: "hidden" }}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ background: C.bg, borderBottom: `1px solid ${C.border}` }}>
                {["Foto", "Nama", "Harga", isTravel ? "Detail Keberangkatan" : "Ketersediaan", "Status", "Aksi"].map((h) => (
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
                      : <div style={{ width: 52, height: 52, borderRadius: 10, background: isTravel ? C.indigoLight : C.bg, border: `1px solid ${C.border}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22 }}>{config.pageIcon}</div>
                    }
                  </td>
                  <td style={{ padding: "14px 16px" }}>
                    <p style={{ fontWeight: 700, color: C.text, fontSize: 14, marginBottom: 2 }}>{p.name}</p>
                    {p.description && <p style={{ color: C.muted, fontSize: 12, maxWidth: 260, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{p.description}</p>}
                  </td>
                  <td style={{ padding: "14px 16px", whiteSpace: "nowrap" }}>
                    <p style={{ fontWeight: 900, color: C.gold, fontSize: 15 }}>
                      {Number(p.price) > 0
                        ? <>{Number(p.price).toLocaleString("id-ID")} <span style={{ fontSize: 11, fontWeight: 600, color: C.muted }}>IDR/pax</span></>
                        : <span style={{ color: C.muted, fontWeight: 600, fontSize: 13 }}>Sesuai kesepakatan</span>}
                    </p>
                  </td>
                  <td style={{ padding: "14px 16px" }}>
                    {isTravel ? <TravelProductCard p={p} /> : renderStock(p)}
                  </td>
                  <td style={{ padding: "14px 16px" }}>
                    <span style={{ padding: "4px 12px", borderRadius: 100, fontSize: 12, fontWeight: 700, background: p.is_active ? (isTravel ? C.tealLight : C.greenLight) : C.bg, color: p.is_active ? (isTravel ? C.teal : C.green) : C.muted, border: `1px solid ${p.is_active ? (isTravel ? C.tealBorder : C.greenBorder) : C.border}` }}>
                      {p.is_active ? "✓ Aktif" : "Tersembunyi"}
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

      {/* ── Modal ── */}
      {showModal && (
        <>
          <div onClick={() => setShowModal(false)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.45)", zIndex: 1000, backdropFilter: "blur(2px)" }} />
          <div style={{ position: "fixed", top: "50%", left: "50%", transform: "translate(-50%,-50%)", zIndex: 1001, background: C.white, borderRadius: 24, width: "min(600px, calc(100vw - 32px))", maxHeight: "calc(100vh - 48px)", display: "flex", flexDirection: "column", boxShadow: "0 24px 64px rgba(0,0,0,0.18)", overflow: "hidden", animation: "fadeIn 0.2s ease" }}>

            {/* Modal header */}
            <div style={{ padding: "20px 24px", borderBottom: `1px solid ${C.border}`, display: "flex", justifyContent: "space-between", alignItems: "center", background: isTravel ? C.tealLight : C.goldLight, flexShrink: 0 }}>
              <div>
                <p style={{ fontSize: 11, color: C.muted, fontWeight: 700, textTransform: "uppercase", letterSpacing: 1 }}>{editing ? `Edit ${config.itemLabel}` : `${config.itemLabel} baru`}</p>
                <h3 style={{ fontSize: 18, fontWeight: 900, color: isTravel ? C.teal : C.green, marginTop: 2 }}>{editing ? form.name || config.itemLabel : config.addLabel}</h3>
              </div>
              <button onClick={() => setShowModal(false)} style={{ background: C.border, border: "none", borderRadius: "50%", width: 36, height: 36, cursor: "pointer", color: C.muted, fontSize: 18, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>✕</button>
            </div>

            {/* Modal body */}
            <div style={{ padding: 24, overflowY: "auto", flex: 1, display: "flex", flexDirection: "column", gap: 20 }}>

              {/* Photo */}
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
                  <button type="button" onClick={() => fileInputRef.current?.click()} style={{ width: "100%", padding: "24px 20px", background: isTravel ? C.tealLight : C.goldLight, border: `2px dashed ${isTravel ? C.tealBorder : C.goldBorder}`, borderRadius: 12, cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "center", gap: 8, boxSizing: "border-box", fontFamily: "inherit" }}>
                    <span style={{ fontSize: 32 }}>📸</span>
                    <span style={{ fontWeight: 700, color: C.text, fontSize: 14 }}>Ketuk untuk menambah foto</span>
                    <span style={{ fontSize: 12, color: C.muted }}>Dari galeri atau kamera Anda</span>
                  </button>
                )}
              </div>

              {/* Name */}
              <div>
                <FL>Nama Paket <span style={{ color: C.gold }}>*</span></FL>
                <input className="inp" required value={form.name} onChange={(e) => set("name", e.target.value)} placeholder={config.namePlaceholder} style={{ ...inp, borderColor: form.name ? (isTravel ? C.tealBorder : C.greenBorder) : C.border }} />
              </div>

              {/* Category */}
              <div>
                <FL>Kategori <span style={{ color: C.gold }}>*</span></FL>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                  {config.categories.map((cat) => {
                    const active = form.category === cat.value;
                    return (
                      <button key={cat.value} type="button"
                        onClick={() => { set("category", cat.value); if (!cat.unitMode || cat.unitMode === "single") { set("unit", cat.defaultUnit || cat.units?.[0] || "pax"); } else { set("unit", ""); } set("selectedSizes", []); set("stockPerSize", {}); }}
                        style={{ padding: "8px 14px", borderRadius: 100, fontSize: 13, fontFamily: "inherit", cursor: "pointer", transition: "all 0.12s", border: `1px solid ${active ? (isTravel ? C.teal : C.green) : C.border}`, background: active ? (isTravel ? C.teal : C.green) : C.white, color: active ? C.white : C.text, fontWeight: active ? 700 : 500, display: "flex", alignItems: "center", gap: 6 }}>
                        {cat.emoji} {cat.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Price */}
              {form.category && (
                <div style={{ animation: "fadeIn 0.2s ease" }}>
                  <FL>{config.priceLabel} <span style={{ color: C.gold }}>*</span></FL>
                  <div style={{ position: "relative" }}>
                    <input type="number" min="0" className="inp" required value={form.price} onChange={(e) => set("price", e.target.value)} placeholder="Contoh: 25000000"
                      style={{ ...inp, borderColor: form.price ? C.goldBorder : C.border, paddingRight: 90, fontSize: 16, fontWeight: 600 }} />
                    <span style={{ position: "absolute", right: 14, top: "50%", transform: "translateY(-50%)", fontSize: 12, fontWeight: 700, color: C.muted }}>IDR/pax</span>
                  </div>
                  {form.price && !isNaN(parseFloat(form.price)) && (
                    <p style={{ fontSize: 12, color: C.teal, marginTop: 5, fontWeight: 600 }}>✓ Rp {parseFloat(form.price).toLocaleString("id-ID")} per orang</p>
                  )}
                </div>
              )}

              {/* Travel-specific fields */}
              {isTravel && form.category && (
                <div style={{ borderTop: `1px solid ${C.border}`, paddingTop: 20, animation: "fadeIn 0.2s ease" }}>
                  <TravelFieldsPanel travel={form.travel} onChange={setTravel} />
                </div>
              )}

              {/* Duration (service types) */}
              {config.hasDuration && !isTravel && form.category && (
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

              {/* Unit selector */}
              {config.hasUnit && !isTravel && selectedCat && !selectedCat.unitMode && selectedCat.units && (
                <div style={{ animation: "fadeIn 0.2s ease" }}>
                  <FL>Satuan <span style={{ color: C.gold }}>*</span></FL>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                    {selectedCat.units.map((u) => <Chip key={u} label={u} selected={form.unit === u} onClick={() => set("unit", u)} />)}
                  </div>
                </div>
              )}

              {/* Sizes */}
              {config.hasSizes && !isTravel && selectedCat?.unitMode === "sizes" && !form.hasVariants && (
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

              {/* Global stock */}
              {config.hasStock && !isTravel && selectedCat && selectedCat.unitMode !== "sizes" && form.unit && !form.hasVariants && (
                <div style={{ animation: "fadeIn 0.2s ease" }}>
                  <FL>Jumlah stok <span style={{ color: C.gold }}>*</span></FL>
                  <input type="number" min="0" className="inp" required value={form.globalStock} onChange={(e) => set("globalStock", e.target.value)} placeholder="Contoh: 30" style={{ ...inp, borderColor: form.globalStock ? C.greenBorder : C.border }} />
                </div>
              )}

              {/* Variants */}
              {!isTravel && form.category && bizType === "products_seller" && (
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

              {/* Description */}
              {form.category && (
                <div>
                  <button type="button" onClick={() => setShowDesc(!showDesc)} style={{ background: "none", border: "none", color: C.muted, cursor: "pointer", fontSize: 13, fontFamily: "inherit", padding: 0, display: "flex", alignItems: "center", gap: 6, fontWeight: 600 }}>
                    <span style={{ display: "inline-block", transition: "transform 0.2s", transform: showDesc ? "rotate(90deg)" : "none" }}>▶</span>
                    {showDesc ? "Sembunyikan deskripsi" : isTravel ? "Tambah deskripsi itinerary (opsional)" : "Tambah deskripsi (opsional)"}
                  </button>
                  {showDesc && (
                    <div style={{ marginTop: 10, animation: "fadeIn 0.2s ease" }}>
                      <textarea className="inp" value={form.description} onChange={(e) => set("description", e.target.value)} rows={4} placeholder={config.descPlaceholder} style={{ ...inp, resize: "none", marginTop: 6 }} />
                      <p style={{ fontSize: 11, color: C.muted, marginTop: 4 }}>
                        {isTravel ? "Bot akan membacakan itinerary ini kepada calon jamaah yang bertanya." : "Bot akan menggunakan teks ini untuk mendeskripsikan produk kepada pelanggan."}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Modal footer */}
            <div style={{ padding: "16px 24px", borderTop: `1px solid ${C.border}`, display: "flex", gap: 10, flexShrink: 0, background: C.white }}>
              <button type="button" onClick={() => setShowModal(false)} style={{ flex: 1, padding: 12, borderRadius: 12, border: `1px solid ${C.border}`, background: C.white, fontSize: 14, fontWeight: 700, cursor: "pointer", color: C.muted, fontFamily: "inherit" }}>Batal</button>
              <button type="button" onClick={handleSave} disabled={saving || !canSave}
                style={{ flex: 2, padding: 12, borderRadius: 12, border: "none", background: !canSave ? C.bg : saving ? "#9CA3AF" : isTravel ? C.teal : C.green, color: !canSave ? C.muted : C.white, fontSize: 15, fontWeight: 900, cursor: saving || !canSave ? "not-allowed" : "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 8, boxShadow: (!canSave || saving) ? "none" : `0 4px 14px ${isTravel ? "rgba(15,118,110,0.25)" : "rgba(27,67,50,0.25)"}`, transition: "all 0.2s", fontFamily: "inherit" }}>
                {saving || form.imageUploading || anyVariantUploading
                  ? <><span style={{ width: 14, height: 14, border: "2px solid rgba(255,255,255,0.3)", borderTopColor: "#fff", borderRadius: "50%", animation: "spin 0.8s linear infinite", display: "inline-block" }} />{form.imageUploading ? "Mengunggah…" : "Menyimpan…"}</>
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