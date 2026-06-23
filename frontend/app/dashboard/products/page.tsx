"use client";
import { useEffect, useState, useRef, ReactNode } from "react";
import { productsApi, uploadApi } from "@/lib/api";
import { authApi } from "@/lib/api";
import { Product, ProductVariant, BusinessType } from "@/types";
import toast from "react-hot-toast";
import {
  Map, Sparkles, Crown, Star, Globe, Target, MoonStar, Calendar,
  Utensils, Coffee, CupSoda, Leaf, ChefHat, Pizza, Cake,
  Bus, Car, Plane, Key, MapPin, 
  Stethoscope, HeartPulse, Activity, Syringe, PlusSquare, Hospital,
  GraduationCap, School, BookOpen, Briefcase, Laptop, PenTool,
  Building, Home, KeyRound, Trees, Factory, Banknote,
  Music, Camera, Gift, PartyPopper, Users, Ticket, Mic,
  Scissors, HandHeart, Scale, Calculator, Wrench, Droplets,
  Package, ShoppingBag, Shirt, Glasses, Monitor, Hammer, 
  Edit2, Trash2, X, Plus, AlertCircle, CheckCircle, UploadCloud, AlertTriangle, Save, Loader2, Info,
  CalendarDays, ImageIcon
} from "lucide-react";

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

function useBusinessType(): BusinessType | null {
  const [type, setType] = useState<BusinessType | null>(null);
  useEffect(() => {
    authApi.me().then((r) => setType(r.data.business_type)).catch(() => {});
  }, []);
  return type;
}

// ── Catalog config ─────────────────────────────────────────────────────────────
interface CatalogConfig {
  pageTitle: string; pageIcon: ReactNode;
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
  value: string; label: string; icon: ReactNode;
  unitMode?: UnitMode; units?: string[];
  sizeGroups?: { label: string; sizes: string[] }[];
  defaultUnit?: string;
}

function getConfig(type: BusinessType): CatalogConfig {
  switch (type) {

    // ── TRAVEL / HAJJ & UMRAH ──────────────────────────────────────────────────
    case "travel_packages":
      return {
        pageTitle: "Paket Haji & Umrah", pageIcon: <MoonStar size={32} color={C.teal} />,
        itemLabel: "paket", itemLabelPlural: "paket", addLabel: "Tambah Paket",
        emptyTitle: "Belum ada paket perjalanan",
        emptyDesc: "Tambahkan paket Haji atau Umrah Anda. Bot WhatsApp akan mempresentasikannya kepada calon jamaah dan memulai proses pendaftaran secara otomatis.",
        hasStock: false, hasUnit: false, hasSizes: false, hasDuration: false,
        hasTravelFields: true,
        priceSuffix: "IDR", namePlaceholder: "Contoh: Umrah Reguler 9 Hari, Haji Plus 2025…",
        descPlaceholder: "Fasilitas, itinerary, jadwal, keunggulan paket…",
        priceLabel: "Harga per orang (pax)",
        categories: [
          { value: "umrah_reguler",  label: "Umrah Reguler",  icon: <Map size={16} /> },
          { value: "umrah_plus",     label: "Umrah Plus",     icon: <Sparkles size={16} /> },
          { value: "umrah_vip",      label: "Umrah VIP",      icon: <Crown size={16} /> },
          { value: "haji_plus",      label: "Haji Plus",      icon: <Star size={16} /> },
          { value: "haji_khusus",    label: "Haji Khusus",    icon: <Globe size={16} /> },
          { value: "wisata_religi",  label: "Wisata Religi",  icon: <MapPin size={16} /> },
          { value: "paket_custom",   label: "Paket Khusus",   icon: <Target size={16} /> },
        ],
      };

    case "fnb":
      return {
        pageTitle: "Menu Saya", pageIcon: <Utensils size={32} color={C.blue} />,
        itemLabel: "menu", itemLabelPlural: "menu", addLabel: "Tambah Menu",
        emptyTitle: "Menu Anda masih kosong", emptyDesc: "Tambahkan hidangan, minuman, dan dessert Anda.",
        hasStock: false, hasUnit: false, hasSizes: false, hasDuration: false, hasTravelFields: false,
        priceSuffix: "IDR", namePlaceholder: "Contoh: Nasi goreng, Jus jahe…",
        descPlaceholder: "Bahan-bahan, alergen, porsi…", priceLabel: "Harga",
        categories: [
          { value: "entree",         label: "Pembuka",        icon: <Leaf size={16} /> },
          { value: "plat",           label: "Hidangan Utama", icon: <Utensils size={16} /> },
          { value: "accompagnement", label: "Lauk Pauk",      icon: <ChefHat size={16} /> },
          { value: "dessert",        label: "Dessert",        icon: <Cake size={16} /> },
          { value: "boisson",        label: "Minuman",        icon: <CupSoda size={16} /> },
          { value: "petit_dej",      label: "Sarapan",        icon: <Coffee size={16} /> },
          { value: "snack",          label: "Camilan",        icon: <Pizza size={16} /> },
          { value: "special",        label: "Spesial",        icon: <Star size={16} /> },
        ],
      };

    case "transport":
      return {
        pageTitle: "Rute Saya", pageIcon: <Bus size={32} color={C.teal} />,
        itemLabel: "rute", itemLabelPlural: "rute", addLabel: "Tambah Rute",
        emptyTitle: "Belum ada rute terdaftar",
        emptyDesc: "Tambahkan rute perjalanan beserta tarifnya.",
        hasStock: true, hasUnit: true, hasSizes: false, hasDuration: false, hasTravelFields: false,
        priceSuffix: "IDR", namePlaceholder: "Contoh: Jakarta → Bandung…",
        descPlaceholder: "Jadwal keberangkatan, titik berangkat, durasi…",
        priceLabel: "Harga per tempat duduk",
        categories: [
          { value: "bus",       label: "Bus",               icon: <Bus size={16} />, units: ["tempat duduk", "tiket"], defaultUnit: "tempat duduk" },
          { value: "minibus",   label: "Minibus",           icon: <Bus size={16} />, units: ["tempat duduk", "tiket"], defaultUnit: "tempat duduk" },
          { value: "taxi",      label: "Taksi / Mobil",     icon: <Car size={16} />, units: ["tempat duduk", "perjalanan"], defaultUnit: "tempat duduk" },
          { value: "moto",      label: "Kendaraan Roda 2",  icon: <Car size={16} />, units: ["tempat duduk", "perjalanan"], defaultUnit: "tempat duduk" },
          { value: "avion",     label: "Penerbangan",       icon: <Plane size={16} />, units: ["tiket", "tempat duduk"], defaultUnit: "tiket" },
          { value: "location",  label: "Sewa Kendaraan",    icon: <Key size={16} />, units: ["hari", "jam", "km"], defaultUnit: "hari" },
          { value: "transfert", label: "Transfer Bandara",  icon: <MapPin size={16} />, units: ["perjalanan", "tempat duduk"], defaultUnit: "perjalanan" },
        ],
      };

    case "health":
      return {
        pageTitle: "Layanan Medis", pageIcon: <HeartPulse size={32} color={C.emerald} />,
        itemLabel: "layanan", itemLabelPlural: "layanan", addLabel: "Tambah Layanan",
        emptyTitle: "Belum ada layanan terdaftar", emptyDesc: "Tambahkan konsultasi dan layanan medis Anda.",
        hasStock: false, hasUnit: false, hasSizes: false, hasDuration: true, hasTravelFields: false,
        priceSuffix: "IDR", namePlaceholder: "Contoh: Konsultasi umum, Pemeriksaan darah…",
        descPlaceholder: "Deskripsi layanan, persiapan yang diperlukan…",
        priceLabel: "Tarif",
        categories: [
          { value: "consultation", label: "Konsultasi",   icon: <Stethoscope size={16} /> },
          { value: "analyse",      label: "Pemeriksaan",  icon: <Activity size={16} /> },
          { value: "imagerie",     label: "Pencitraan",   icon: <Hospital size={16} /> },
          { value: "chirurgie",    label: "Operasi",      icon: <Syringe size={16} /> },
          { value: "pharmacie",    label: "Apotek",       icon: <PlusSquare size={16} /> },
          { value: "maternite",    label: "Maternitas",   icon: <Users size={16} /> },
          { value: "autre_sante",  label: "Lainnya",      icon: <HeartPulse size={16} /> },
        ],
      };

    case "education":
      return {
        pageTitle: "Kelas & Pelatihan", pageIcon: <GraduationCap size={32} color={C.blue} />,
        itemLabel: "kelas", itemLabelPlural: "kelas", addLabel: "Tambah Kelas",
        emptyTitle: "Belum ada kelas terdaftar", emptyDesc: "Tambahkan kelas dan pelatihan Anda.",
        hasStock: true, hasUnit: true, hasSizes: false, hasDuration: true, hasTravelFields: false,
        priceSuffix: "IDR", namePlaceholder: "Contoh: Matematika SD, Bahasa Inggris pemula…",
        descPlaceholder: "Silabus, level yang dibutuhkan, materi…",
        priceLabel: "Biaya pendaftaran / SPP",
        categories: [
          { value: "primaire",     label: "SD",               icon: <School size={16} />, units: ["bulan", "triwulan", "tahun"], defaultUnit: "bulan" },
          { value: "secondaire",   label: "SMP/SMA",          icon: <Building size={16} />, units: ["bulan", "triwulan", "tahun"], defaultUnit: "bulan" },
          { value: "superieur",    label: "Perguruan Tinggi", icon: <GraduationCap size={16} />, units: ["bulan", "semester", "tahun"], defaultUnit: "semester" },
          { value: "formation",    label: "Pelatihan Kerja",  icon: <Briefcase size={16} />, units: ["sesi", "minggu", "bulan"], defaultUnit: "bulan" },
          { value: "langue",       label: "Bahasa",           icon: <Globe size={16} />, units: ["sesi", "minggu", "bulan"], defaultUnit: "bulan" },
          { value: "informatique", label: "Komputer",         icon: <Laptop size={16} />, units: ["sesi", "minggu", "bulan"], defaultUnit: "bulan" },
          { value: "cours_part",   label: "Les Privat",       icon: <BookOpen size={16} />, units: ["sesi", "jam", "bulan"], defaultUnit: "sesi" },
          { value: "autre_edu",    label: "Lainnya",          icon: <PenTool size={16} />, units: ["sesi", "bulan", "tahun"], defaultUnit: "bulan" },
        ],
      };

    case "real_estate":
      return {
        pageTitle: "Katalog Properti", pageIcon: <Home size={32} color={C.teal} />,
        itemLabel: "properti", itemLabelPlural: "properti", addLabel: "Tambah Properti",
        emptyTitle: "Belum ada properti terdaftar", emptyDesc: "Tambahkan properti untuk disewa atau dijual.",
        hasStock: true, hasUnit: true, hasSizes: false, hasDuration: false, hasTravelFields: false,
        priceSuffix: "IDR", namePlaceholder: "Contoh: Villa 3 kamar Bali…",
        descPlaceholder: "Luas, lokasi lengkap, fasilitas, kondisi…",
        priceLabel: "Harga",
        categories: [
          { value: "location_maison",  label: "Sewa Rumah",     icon: <Home size={16} />, units: ["bulan", "tahun"], defaultUnit: "bulan" },
          { value: "location_appart",  label: "Sewa Apartemen", icon: <Building size={16} />, units: ["bulan", "tahun"], defaultUnit: "bulan" },
          { value: "location_bureau",  label: "Sewa Kantor",    icon: <Briefcase size={16} />, units: ["bulan", "tahun"], defaultUnit: "bulan" },
          { value: "vente_maison",     label: "Jual Rumah",     icon: <KeyRound size={16} />, units: ["unit", "properti"], defaultUnit: "unit" },
          { value: "vente_terrain",    label: "Jual Tanah",     icon: <Trees size={16} />, units: ["unit", "m²"], defaultUnit: "unit" },
          { value: "vente_immeuble",   label: "Jual Gedung",    icon: <Factory size={16} />, units: ["unit", "properti"], defaultUnit: "unit" },
          { value: "autre_immo",       label: "Lainnya",        icon: <MapPin size={16} />, units: ["unit", "bulan"], defaultUnit: "unit" },
        ],
      };

    case "events":
      return {
        pageTitle: "Layanan Acara", pageIcon: <PartyPopper size={32} color={C.purple} />,
        itemLabel: "layanan", itemLabelPlural: "layanan", addLabel: "Tambah Layanan",
        emptyTitle: "Belum ada layanan acara", emptyDesc: "Tambahkan layanan acara Anda.",
        hasStock: false, hasUnit: false, hasSizes: false, hasDuration: false, hasTravelFields: false,
        priceSuffix: "IDR", namePlaceholder: "Contoh: DJ + Sound System 6 jam…",
        descPlaceholder: "Yang termasuk, durasi, peralatan yang disediakan…",
        priceLabel: "Tarif dasar",
        categories: [
          { value: "dj",          label: "DJ / Musik",    icon: <Music size={16} /> },
          { value: "photo",       label: "Foto / Video",  icon: <Camera size={16} /> },
          { value: "deco",        label: "Dekorasi",      icon: <Gift size={16} /> },
          { value: "traiteur",    label: "Katering",      icon: <Utensils size={16} /> },
          { value: "animation",   label: "Hiburan",       icon: <Mic size={16} /> },
          { value: "organisation",label: "Penyelenggara", icon: <Ticket size={16} /> },
          { value: "autre_event", label: "Lainnya",       icon: <PartyPopper size={16} /> },
        ],
      };

    case "service_information":
      return {
        pageTitle: "Layanan Saya", pageIcon: <Wrench size={32} color={C.blue} />,
        itemLabel: "layanan", itemLabelPlural: "layanan", addLabel: "Tambah Layanan",
        emptyTitle: "Belum ada layanan", emptyDesc: "Tambahkan layanan Anda.",
        hasStock: false, hasUnit: false, hasSizes: false, hasDuration: true, hasTravelFields: false,
        priceSuffix: "IDR", namePlaceholder: "Contoh: Potong rambut, Pijat relaksasi…",
        descPlaceholder: "Deskripsikan layanan Anda…", priceLabel: "Harga",
        categories: [
          { value: "coiffure",       label: "Rambut",                icon: <Scissors size={16} /> },
          { value: "beaute",         label: "Kecantikan",            icon: <Sparkles size={16} /> },
          { value: "massage",        label: "Pijat & Spa",           icon: <HandHeart size={16} /> },
          { value: "medical",        label: "Medis",                 icon: <HeartPulse size={16} /> },
          { value: "juridique",      label: "Hukum",                 icon: <Scale size={16} /> },
          { value: "comptabilite",   label: "Akuntansi",             icon: <Calculator size={16} /> },
          { value: "informatique",   label: "Komputer",              icon: <Laptop size={16} /> },
          { value: "formation",      label: "Pelatihan",             icon: <GraduationCap size={16} /> },
          { value: "transport",      label: "Transportasi",          icon: <Car size={16} /> },
          { value: "nettoyage",      label: "Kebersihan",            icon: <Droplets size={16} /> },
          { value: "evenement",      label: "Acara",                 icon: <PartyPopper size={16} /> },
          { value: "autre_service",  label: "Lainnya",               icon: <Wrench size={16} /> },
        ],
      };

    default:
      return {
        pageTitle: "Katalog Produk", pageIcon: <Package size={32} color={C.teal} />,
        itemLabel: "produk", itemLabelPlural: "produk", addLabel: "Tambah Produk",
        emptyTitle: "Katalog belum memiliki produk",
        emptyDesc: "Setelah ditambahkan, bot WhatsApp dapat mempresentasikan produk ini dan menerima pesanan secara otomatis.",
        hasStock: true, hasUnit: true, hasSizes: true, hasDuration: false, hasTravelFields: false,
        priceSuffix: "IDR", namePlaceholder: "Contoh: Dress biru, Beras 5kg…",
        descPlaceholder: "Bahan, warna, penggunaan…", priceLabel: "Harga",
        categories: [
          { value: "vetements",    label: "Pakaian",            icon: <Shirt size={16} />, unitMode: "sizes" as UnitMode, sizeGroups: [
            { label: "Ukuran standar", sizes: ["XS","S","M","L","XL","XXL","XXXL"] },
            { label: "Ukuran angka",   sizes: ["34","36","38","40","42","44","46","48","50"] },
            { label: "Satu ukuran",    sizes: ["Satu ukuran"] },
          ]},
          { value: "chaussures",   label: "Sepatu",             icon: <Briefcase size={16} />, unitMode: "sizes" as UnitMode, sizeGroups: [
            { label: "Dewasa",    sizes: ["36","37","38","39","40","41","42","43","44","45","46"] },
            { label: "Anak-anak", sizes: ["20","21","22","23","24","25","26","27","28","29","30","31","32","33","34","35"] },
          ]},
          { value: "accessoires",  label: "Aksesori",           icon: <Glasses size={16} />, units: ["pcs","paket 2","paket 3","paket 5"] },
          { value: "alimentation", label: "Makanan",            icon: <Utensils size={16} />, units: ["kg","g","500g","liter","karung","kotak","botol","sachet","pcs","paket"] },
          { value: "boissons",     label: "Minuman",            icon: <CupSoda size={16} />, units: ["liter","cl","botol","karton","paket 6","paket 12"] },
          { value: "cosmetiques",  label: "Kosmetik",           icon: <Sparkles size={16} />, units: ["botol","tube","pot","pcs","kit","paket 2"] },
          { value: "electronique", label: "Elektronik",         icon: <Monitor size={16} />, units: ["pcs","kit"], defaultUnit: "pcs" },
          { value: "meubles",      label: "Furnitur",           icon: <Home size={16} />, units: ["pcs","set"], defaultUnit: "pcs" },
          { value: "materiel",     label: "Material",           icon: <Hammer size={16} />, units: ["pcs","kg","ton","karung","meter","karton"] },
          { value: "autre",        label: "Lainnya",            icon: <Package size={16} />, units: ["pcs","kg","liter","meter","karung","kotak","paket"] },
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
  "#0F172A","#FFFFFF","#EF4444","#F97316","#EAB308","#10B981",
  "#3B82F6","#8B5CF6","#EC4899","#14B8A6","#F59E0B","#64748B",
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
function Chip({ label, selected, onClick, accent = C.teal }: { label: string; selected: boolean; onClick: () => void; accent?: string }) {
  return <button type="button" onClick={onClick} style={{ padding: "6px 14px", borderRadius: 100, fontSize: 13, fontFamily: "inherit", cursor: "pointer", transition: "all 0.2s ease", border: `1px solid ${selected ? accent : C.border}`, background: selected ? `${accent}15` : C.white, color: selected ? accent : C.muted, fontWeight: selected ? 700 : 500 }}>{label}</button>;
}
function FL({ children }: { children: React.ReactNode }) {
  return <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: C.muted, textTransform: "uppercase" as const, letterSpacing: "0.05em", marginBottom: 8 }}>{children}</label>;
}
const inp: React.CSSProperties = { width: "100%", padding: "12px 16px", background: "#fff", border: `1px solid ${C.border}`, borderRadius: 12, color: C.text, fontSize: 14, fontFamily: "inherit", outline: "none", boxSizing: "border-box", transition: "border-color 0.2s ease, box-shadow 0.2s ease" };

// ── Star rating selector ───────────────────────────────────────────────────────
function StarSelector({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div style={{ display: "flex", gap: 8 }}>
      {STAR_RATINGS.map(r => {
        const isSel = value === r;
        return (
          <button key={r} type="button" onClick={() => onChange(r)}
            style={{ padding: "8px 16px", borderRadius: 10, fontSize: 13, fontFamily: "inherit", cursor: "pointer", display: "flex", alignItems: "center", gap: 6, transition: "all 0.2s",
              border: `1px solid ${isSel ? C.orange : C.border}`, background: isSel ? C.orangeLight : C.white, color: isSel ? C.orange : C.muted, fontWeight: isSel ? 700 : 500 }}>
            <Star size={16} fill={isSel ? C.orange : "none"} strokeWidth={isSel ? 0 : 2} /> {r}
          </button>
        );
      })}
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
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* Banner */}
      <div style={{ background: C.blueLight, border: `1px solid ${C.blueBorder}`, borderRadius: 14, padding: "14px 18px", display: "flex", gap: 12, alignItems: "center" }}>
        <Info size={24} color={C.blue} style={{ flexShrink: 0 }} />
        <p style={{ fontSize: 13, fontWeight: 600, color: C.blue, margin: 0, lineHeight: 1.5 }}>
          Lengkapi detail paket di bawah. Bot akan menyampaikan informasi ini kepada calon jamaah secara otomatis saat mereka bertanya.
        </p>
      </div>

      {/* Dates & duration */}
      <div>
        <FL><div style={{ display: "flex", gap: 6, alignItems: "center" }}><Calendar size={16} /> Tanggal Keberangkatan & Kepulangan</div></FL>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          <div>
            <p style={{ fontSize: 12, color: C.muted, marginBottom: 6, fontWeight: 600 }}>Berangkat</p>
            <input type="date" style={{ ...inp }} value={travel.departureDate} onChange={e => set("departureDate", e.target.value)} />
          </div>
          <div>
            <p style={{ fontSize: 12, color: C.muted, marginBottom: 6, fontWeight: 600 }}>Pulang</p>
            <input type="date" style={{ ...inp }} value={travel.returnDate} onChange={e => set("returnDate", e.target.value)} />
          </div>
        </div>
        <div style={{ marginTop: 12 }}>
          <p style={{ fontSize: 12, color: C.muted, marginBottom: 6, fontWeight: 600 }}>Durasi (hari)</p>
          <input type="number" min="1" style={{ ...inp, width: 140 }} placeholder="Contoh: 9" value={travel.durationDays} onChange={e => set("durationDays", e.target.value)} />
        </div>
      </div>

      {/* Cities */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        <div>
          <FL><div style={{ display: "flex", gap: 6, alignItems: "center" }}><Plane size={16} /> Kota Keberangkatan</div></FL>
          <input style={{ ...inp }} placeholder="Jakarta, Surabaya…" value={travel.departureCity} onChange={e => set("departureCity", e.target.value)} />
        </div>
        <div>
          <FL><div style={{ display: "flex", gap: 6, alignItems: "center" }}><Globe size={16} /> Destinasi</div></FL>
          <input style={{ ...inp }} placeholder="Arab Saudi" value={travel.destination} onChange={e => set("destination", e.target.value)} />
        </div>
      </div>

      {/* Airline */}
      <div>
        <FL><div style={{ display: "flex", gap: 6, alignItems: "center" }}><Plane size={16} /> Maskapai Penerbangan</div></FL>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {AIRLINES.map(a => (
            <button key={a} type="button" onClick={() => set("airline", a)}
              style={{ padding: "8px 14px", borderRadius: 10, fontSize: 13, fontFamily: "inherit", cursor: "pointer", transition: "all 0.2s",
                border: `1px solid ${travel.airline === a ? C.teal : C.border}`,
                background: travel.airline === a ? C.tealLight : C.white,
                color: travel.airline === a ? C.teal : C.muted, fontWeight: travel.airline === a ? 700 : 500 }}>
              {a}
            </button>
          ))}
        </div>
        {travel.airline === "Lainnya" && (
          <input style={{ ...inp, marginTop: 12 }} placeholder="Masukkan nama maskapai…" value={travel.airline === "Lainnya" ? "" : travel.airline} onChange={e => set("airline", e.target.value)} />
        )}
      </div>

      {/* Hotels */}
      <div>
        <FL><div style={{ display: "flex", gap: 6, alignItems: "center" }}><Building size={16} /> Hotel Makkah</div></FL>
        <input style={{ ...inp, marginBottom: 10 }} placeholder="Contoh: Hotel Hilton Makkah Convention…" value={travel.hotelMakkah} onChange={e => set("hotelMakkah", e.target.value)} />
        <StarSelector value={travel.hotelMakkahRating} onChange={v => set("hotelMakkahRating", v)} />
      </div>

      <div>
        <FL><div style={{ display: "flex", gap: 6, alignItems: "center" }}><Building size={16} /> Hotel Madinah</div></FL>
        <input style={{ ...inp, marginBottom: 10 }} placeholder="Contoh: Hotel Dar Al Iman Intercontinental…" value={travel.hotelMadinah} onChange={e => set("hotelMadinah", e.target.value)} />
        <StarSelector value={travel.hotelMadinahRating} onChange={v => set("hotelMadinahRating", v)} />
      </div>

      {/* Quota */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        <div>
          <FL><div style={{ display: "flex", gap: 6, alignItems: "center" }}><Users size={16} /> Total Kuota (pax)</div></FL>
          <input type="number" min="1" style={{ ...inp }} placeholder="Contoh: 40" value={travel.quotaTotal} onChange={e => set("quotaTotal", e.target.value)} />
        </div>
        <div>
          <FL><div style={{ display: "flex", gap: 6, alignItems: "center" }}><CheckCircle size={16} /> Kuota Tersisa</div></FL>
          <input type="number" min="0" style={{ ...inp }} placeholder="Sama dengan total jika baru" value={travel.quotaRemaining} onChange={e => set("quotaRemaining", e.target.value)} />
        </div>
      </div>

      {/* DP minimum */}
      <div>
        <FL><div style={{ display: "flex", gap: 6, alignItems: "center" }}><Banknote size={16} /> Uang Muka / DP Minimum</div></FL>
        <div style={{ position: "relative" }}>
          <input type="number" min="0" style={{ ...inp, paddingRight: 60 }} placeholder="Contoh: 5000000" value={travel.dpMinimum} onChange={e => set("dpMinimum", e.target.value)} />
          <span style={{ position: "absolute", right: 16, top: "50%", transform: "translateY(-50%)", fontSize: 13, fontWeight: 700, color: C.muted }}>IDR</span>
        </div>
        {travel.dpMinimum && !isNaN(parseFloat(travel.dpMinimum)) && (
          <p style={{ fontSize: 13, color: C.teal, marginTop: 6, fontWeight: 600 }}>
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
    <div style={{ background: C.bg, border: `1px solid ${C.border}`, borderRadius: 16, padding: 16, position: "relative", animation: "fadeIn 0.2s ease" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
        <span style={{ fontSize: 13, fontWeight: 800, color: C.muted }}>Varian {index + 1}</span>
        <button type="button" onClick={() => onDelete(variant._key)} style={{ background: C.redLight, border: `1px solid ${C.redBorder}`, borderRadius: 8, color: C.red, cursor: "pointer", padding: "6px 12px", fontSize: 12, fontFamily: "inherit", fontWeight: 700, display: "flex", gap: 6, alignItems: "center" }}><X size={14} /> Hapus</button>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <input ref={fileRef} type="file" accept="image/*" capture="environment" style={{ display: "none" }} onChange={(e) => { const f = e.target.files?.[0]; if (f) onUpload(variant._key, f); if (fileRef.current) fileRef.current.value = ""; }} />
          {variant.image_url ? (
            <div style={{ position: "relative", borderRadius: 12, overflow: "hidden", height: 100, background: C.border }}>
              <img src={variant.image_url} alt={variant.name || "varian"} style={{ width: "100%", height: "100%", objectFit: "cover", opacity: variant.uploading ? 0.5 : 1 }} />
              {variant.uploading && <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(255,255,255,0.7)" }}><Loader2 size={24} color={C.teal} className="animate-spin" /></div>}
              <button type="button" onClick={() => onChange(variant._key, "image_url", "")} style={{ position: "absolute", top: 6, right: 6, background: C.white, border: `1px solid ${C.border}`, borderRadius: "50%", width: 26, height: 26, cursor: "pointer", color: C.muted, display: "flex", alignItems: "center", justifyContent: "center" }}><X size={14} /></button>
            </div>
          ) : (
            <button type="button" onClick={() => fileRef.current?.click()} style={{ height: 100, background: C.white, border: `2px dashed ${C.border}`, borderRadius: 12, cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 6, fontFamily: "inherit", transition: "all 0.2s" }} onMouseEnter={(e) => e.currentTarget.style.borderColor = C.teal} onMouseLeave={(e) => e.currentTarget.style.borderColor = C.border}>
              <Camera size={24} color={C.muted} />
              <span style={{ fontSize: 12, color: C.muted, fontWeight: 600 }}>Tambah Foto</span>
            </button>
          )}
          <div style={{ position: "relative" }}>
            <button type="button" onClick={() => setShowColorPicker(!showColorPicker)} style={{ width: "100%", padding: "10px 12px", borderRadius: 10, border: `1px solid ${C.border}`, background: C.white, cursor: "pointer", display: "flex", alignItems: "center", gap: 8, fontFamily: "inherit", fontSize: 13, transition: "border-color 0.2s" }}>
              <span style={{ width: 18, height: 18, borderRadius: 6, background: variant.color_hex || "#E2E8F0", border: `1px solid ${C.border}`, flexShrink: 0 }} />
              <span style={{ color: variant.color_hex ? C.text : C.muted }}>{variant.color_hex || "Warna (opsional)"}</span>
            </button>
            {showColorPicker && (
              <div style={{ position: "absolute", top: "110%", left: 0, zIndex: 50, background: C.white, border: `1px solid ${C.border}`, borderRadius: 16, padding: 16, boxShadow: "0 12px 32px rgba(0,0,0,0.12)", width: 220 }}>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(6,1fr)", gap: 8, marginBottom: 14 }}>
                  {PRESET_COLORS.map((col) => <button key={col} type="button" onClick={() => { onChange(variant._key, "color_hex", col); setShowColorPicker(false); }} style={{ width: 24, height: 24, borderRadius: 6, background: col, border: variant.color_hex === col ? "2px solid #0F172A" : `1px solid ${C.border}`, cursor: "pointer" }} />)}
                </div>
                <input type="text" value={variant.color_hex} onChange={(e) => onChange(variant._key, "color_hex", e.target.value)} placeholder="#000000" style={{ ...inp, padding: "8px 12px", fontSize: 13 }} />
                {variant.color_hex && <button type="button" onClick={() => { onChange(variant._key, "color_hex", ""); setShowColorPicker(false); }} style={{ marginTop: 10, width: "100%", padding: "8px", borderRadius: 8, border: `1px solid ${C.border}`, background: C.white, color: C.muted, cursor: "pointer", fontSize: 12, fontFamily: "inherit", fontWeight: 600 }}>Hapus warna</button>}
              </div>
            )}
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div>
            <p style={{ fontSize: 12, color: C.muted, fontWeight: 700, marginBottom: 6 }}>Nama Varian <span style={{ color: C.orange }}>*</span></p>
            <input className="inp" value={variant.name} onChange={(e) => onChange(variant._key, "name", e.target.value)} placeholder="Contoh: Merah, L…" style={{ ...inp, borderColor: variant.name ? C.tealBorder : C.border }} />
          </div>
          <div>
            <p style={{ fontSize: 12, color: C.muted, fontWeight: 700, marginBottom: 6 }}>Stok <span style={{ color: C.orange }}>*</span></p>
            <input type="number" min="0" className="inp" value={variant.stock} onChange={(e) => onChange(variant._key, "stock", e.target.value)} placeholder="0" style={{ ...inp, textAlign: "center", fontWeight: 700 }} />
          </div>
          {variant.stock && parseInt(variant.stock) > 0 && <div style={{ background: C.emeraldLight, borderRadius: 10, padding: "8px 12px", textAlign: "center" }}><span style={{ fontSize: 12, color: C.emerald, fontWeight: 700 }}>{parseInt(variant.stock)} unit tersedia</span></div>}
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
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
            <span style={{ fontSize: 12, color: C.muted, fontWeight: 600 }}>Kuota terisi</span>
            <span style={{ fontSize: 12, fontWeight: 700, color: quota <= 5 ? C.red : C.emerald }}>
              {quota} seat sisa
            </span>
          </div>
          <div style={{ height: 6, background: C.border, borderRadius: 100, overflow: "hidden" }}>
            <div style={{ width: `${pct}%`, height: "100%", background: pct >= 80 ? C.red : pct >= 50 ? C.orange : C.teal, borderRadius: 100 }} />
          </div>
        </div>
      )}
      {pp.departure_date && (
        <div style={{ display: "flex", gap: 6, alignItems: "center", color: C.muted }}>
          <CalendarDays size={14} />
          <span style={{ fontSize: 13, fontWeight: 500 }}>
            {new Date(pp.departure_date).toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" })}
            {pp.return_date && ` - ${new Date(pp.return_date).toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" })}`}
          </span>
        </div>
      )}
      {pp.departure_city && (
        <div style={{ display: "flex", gap: 6, alignItems: "center", color: C.muted }}>
          <Plane size={14} />
          <span style={{ fontSize: 13, fontWeight: 500 }}>{pp.departure_city}</span>
        </div>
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
      toast.success("Foto berhasil ditambahkan!");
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
      toast.success("Foto varian berhasil ditambahkan!");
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
      toast.success(editing ? `${config.itemLabel} berhasil diperbarui!` : `${config.itemLabel} berhasil ditambahkan!`);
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
      if (remaining === 0) return <span style={{ color: C.red, fontWeight: 700, fontSize: 13, display: "flex", gap: 6, alignItems: "center" }}><AlertCircle size={14} /> Penuh</span>;
      if (remaining <= 5) return <span style={{ color: C.orange, fontWeight: 700, fontSize: 13, display: "flex", gap: 6, alignItems: "center" }}><AlertCircle size={14} /> {remaining} seat</span>;
      return <span style={{ color: C.emerald, fontWeight: 700, fontSize: 13, display: "flex", gap: 6, alignItems: "center" }}><CheckCircle size={14} /> {remaining} seat</span>;
    }
    if (config.hasDuration || !config.hasStock) return <span style={{ color: C.emerald, fontWeight: 700, fontSize: 13, display: "flex", gap: 6, alignItems: "center" }}><CheckCircle size={14} /> Tersedia</span>;
    const hasVariants = p.variants && p.variants.length > 0;
    if (hasVariants) {
      const active = p.variants.filter((v) => v.is_active);
      const inStock = active.filter((v) => v.stock > 0);
      if (inStock.length === 0) return <span style={{ color: C.red, fontWeight: 700, fontSize: 13, display: "flex", gap: 6, alignItems: "center" }}><AlertCircle size={14} /> Habis</span>;
      return <span style={{ color: C.emerald, fontWeight: 700, fontSize: 13, display: "flex", gap: 6, alignItems: "center" }}><CheckCircle size={14} /> {inStock.length}/{active.length} varian</span>;
    }
    if (p.stock === 0) return <span style={{ color: C.red, fontWeight: 700, fontSize: 13, display: "flex", gap: 6, alignItems: "center" }}><AlertCircle size={14} /> Stok habis</span>;
    return <span style={{ color: p.stock <= 3 ? C.orange : C.emerald, fontWeight: 800, fontSize: 14 }}>{p.stock} <span style={{ fontWeight: 600, color: C.muted, fontSize: 12 }}>{p.unit}</span></span>;
  };

  if (!bizType) return null;

  return (
    <div style={{ maxWidth: 1280, margin: "0 auto", padding: "24px 20px" }}>
      <style>{`
        .prod-row { transition: background 0.2s ease; }
        .prod-row:hover { background: #F8FAFC !important; }
        .inp:focus { border-color: ${C.teal} !important; box-shadow: 0 0 0 4px ${C.tealLight} !important; }
        @keyframes spin   { to { transform: rotate(360deg); } }
        @keyframes fadeIn { from { opacity:0; transform:translateY(8px); } to { opacity:1; transform:none; } }
        @keyframes modalFadeIn { from { opacity:0; transform:translate(-50%, -45%); } to { opacity:1; transform:translate(-50%, -50%); } }
      `}</style>

      {/* Header */}
      <div style={{ marginBottom: 32 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 16 }}>
          <div>
            <h1 style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 28, fontWeight: 800, color: C.text, margin: "0 0 6px", display: "flex", alignItems: "center", gap: 12, letterSpacing: "-0.02em" }}>
              {config.pageIcon} {config.pageTitle}
            </h1>
            <p style={{ color: C.muted, fontSize: 15, margin: 0 }}>
              {loading ? "Memuat data katalog..." : products.length === 0 ? `Belum ada ${config.itemLabel} yang terdaftar.` : `${products.length} ${config.itemLabel} aktif dalam katalog Anda.`}
            </p>
          </div>
          <button onClick={openCreate} style={{ background: C.text, color: C.white, border: "none", borderRadius: 100, padding: "12px 24px", fontSize: 14, fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", gap: 8, boxShadow: "0 8px 16px rgba(15,23,42,0.15)", transition: "transform 0.2s" }} onMouseEnter={e => e.currentTarget.style.transform = "translateY(-2px)"} onMouseLeave={e => e.currentTarget.style.transform = "none"}>
            <Plus size={18} strokeWidth={2.5} /> {config.addLabel}
          </button>
        </div>

        {/* Travel info banner */}
        {isTravel && (
          <div style={{ marginTop: 24, background: C.blueLight, border: `1px solid ${C.blueBorder}`, borderRadius: 16, padding: "16px 20px", display: "flex", gap: 14, alignItems: "flex-start", boxShadow: "0 4px 12px rgba(59, 130, 246, 0.05)" }}>
            <Info size={24} color={C.blue} style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <p style={{ fontSize: 14, color: C.blue, fontWeight: 800, margin: "0 0 4px", letterSpacing: "-0.01em" }}>
                Katalog Paket Haji & Umrah
              </p>
              <p style={{ fontSize: 13, color: "#1E3A8A", margin: 0, lineHeight: 1.6 }}>
                Setiap paket yang Anda tambahkan akan otomatis direkomendasikan oleh bot kepada calon jamaah beserta detail akomodasi, maskapai, dan prosedur pembayarannya.
              </p>
            </div>
          </div>
        )}
      </div>

      {loading ? (
        <div style={{ textAlign: "center", padding: "120px 0", color: C.muted, display: "flex", flexDirection: "column", alignItems: "center", gap: 16 }}>
          <Loader2 size={40} className="animate-spin" color={C.teal} />
          <span style={{ fontSize: 15, fontWeight: 600 }}>Memuat katalog...</span>
        </div>
      ) : products.length === 0 ? (
        <div style={{ background: C.white, borderRadius: 24, border: `1px solid ${C.border}`, padding: "100px 40px", textAlign: "center", boxShadow: "0 4px 20px rgba(0,0,0,0.02)" }}>
          <div style={{ display: "flex", justifyContent: "center", marginBottom: 24, opacity: 0.8 }}>{config.pageIcon}</div>
          <h2 style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 22, fontWeight: 800, color: C.text, margin: "0 0 10px", letterSpacing: "-0.02em" }}>{config.emptyTitle}</h2>
          <p style={{ color: C.muted, maxWidth: 420, margin: "0 auto 32px", lineHeight: 1.6, fontSize: 15 }}>{config.emptyDesc}</p>
          <button onClick={openCreate} style={{ background: C.text, color: C.white, border: "none", borderRadius: 100, padding: "14px 32px", fontSize: 15, fontWeight: 700, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 10, boxShadow: "0 8px 16px rgba(15,23,42,0.15)" }}>
            <Plus size={20} strokeWidth={2.5} /> {config.addLabel}
          </button>
        </div>
      ) : (
        <div style={{ background: C.white, borderRadius: 24, border: `1px solid ${C.border}`, overflow: "hidden", boxShadow: "0 4px 24px rgba(0,0,0,0.03)" }}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ background: C.bg, borderBottom: `1px solid ${C.border}` }}>
                {["Foto", "Nama", "Harga", isTravel ? "Detail Keberangkatan" : "Ketersediaan", "Status", "Aksi"].map((h) => (
                  <th key={h} style={{ padding: "16px 20px", textAlign: "left", fontSize: 12, color: C.muted, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.05em" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.id} className="prod-row" style={{ borderBottom: `1px solid ${C.border}` }}>
                  <td style={{ padding: "16px 20px", width: 80 }}>
                    {p.image_url
                      ? <img src={p.image_url} alt={p.name} style={{ width: 64, height: 64, borderRadius: 12, objectFit: "cover", border: `1px solid ${C.border}`, display: "block", boxShadow: "0 2px 8px rgba(0,0,0,0.05)" }} onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }} />
                      : <div style={{ width: 64, height: 64, borderRadius: 12, background: C.bg, border: `1px solid ${C.border}`, display: "flex", alignItems: "center", justifyContent: "center", color: C.muted }}>
                          <ImageIcon size={24} strokeWidth={1.5} />
                        </div>
                    }
                  </td>
                  <td style={{ padding: "16px 20px" }}>
                    <p style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontWeight: 800, color: C.text, fontSize: 15, margin: "0 0 4px" }}>{p.name}</p>
                    {p.description && <p style={{ color: C.muted, fontSize: 13, maxWidth: 300, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", margin: 0 }}>{p.description}</p>}
                  </td>
                  <td style={{ padding: "16px 20px", whiteSpace: "nowrap" }}>
                    <p style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontWeight: 800, color: C.text, fontSize: 16, margin: 0 }}>
                      {Number(p.price) > 0
                        ? <>Rp {Number(p.price).toLocaleString("id-ID")} <span style={{ fontSize: 12, fontWeight: 600, color: C.muted }}>/pax</span></>
                        : <span style={{ color: C.muted, fontWeight: 600, fontSize: 14 }}>Hubungi admin</span>}
                    </p>
                  </td>
                  <td style={{ padding: "16px 20px", verticalAlign: "middle" }}>
                    {isTravel ? <TravelProductCard p={p} /> : renderStock(p)}
                  </td>
                  <td style={{ padding: "16px 20px" }}>
                    <div style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "6px 12px", borderRadius: 100, fontSize: 12, fontWeight: 700, background: p.is_active ? C.emeraldLight : C.bg, color: p.is_active ? C.emerald : C.muted, border: `1px solid ${p.is_active ? C.emeraldBorder : C.border}` }}>
                      {p.is_active ? <><CheckCircle size={14} /> Aktif</> : <><AlertCircle size={14} /> Sembunyi</>}
                    </div>
                  </td>
                  <td style={{ padding: "16px 20px" }}>
                    <div style={{ display: "flex", gap: 8 }}>
                      <button onClick={() => openEdit(p)} style={{ background: C.white, border: `1px solid ${C.border}`, borderRadius: 10, color: C.text, cursor: "pointer", padding: "8px", display: "flex", alignItems: "center", justifyContent: "center", transition: "all 0.2s", boxShadow: "0 2px 4px rgba(0,0,0,0.02)" }} onMouseEnter={e => { e.currentTarget.style.borderColor = C.blue; e.currentTarget.style.color = C.blue; }} onMouseLeave={e => { e.currentTarget.style.borderColor = C.border; e.currentTarget.style.color = C.text; }}>
                        <Edit2 size={16} />
                      </button>
                      <button onClick={() => handleDelete(p.id, p.name)} style={{ background: C.white, border: `1px solid ${C.border}`, borderRadius: 10, color: C.text, cursor: "pointer", padding: "8px", display: "flex", alignItems: "center", justifyContent: "center", transition: "all 0.2s", boxShadow: "0 2px 4px rgba(0,0,0,0.02)" }} onMouseEnter={e => { e.currentTarget.style.borderColor = C.red; e.currentTarget.style.color = C.red; }} onMouseLeave={e => { e.currentTarget.style.borderColor = C.border; e.currentTarget.style.color = C.text; }}>
                        <Trash2 size={16} />
                      </button>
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
          <div onClick={() => setShowModal(false)} style={{ position: "fixed", inset: 0, background: "rgba(15, 23, 42, 0.6)", zIndex: 1000, backdropFilter: "blur(4px)", animation: "fadeIn 0.2s ease" }} />
          <div style={{ position: "fixed", top: "50%", left: "50%", transform: "translate(-50%,-50%)", zIndex: 1001, background: C.white, borderRadius: 24, width: "min(640px, calc(100vw - 32px))", maxHeight: "calc(100vh - 48px)", display: "flex", flexDirection: "column", boxShadow: "0 24px 64px rgba(0,0,0,0.2)", overflow: "hidden", animation: "modalFadeIn 0.3s ease" }}>

            {/* Modal header */}
            <div style={{ padding: "24px 32px", borderBottom: `1px solid ${C.border}`, display: "flex", justifyContent: "space-between", alignItems: "center", background: C.white, flexShrink: 0 }}>
              <div>
                <p style={{ fontSize: 12, color: C.muted, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.05em", margin: "0 0 4px" }}>{editing ? `Edit ${config.itemLabel}` : `${config.itemLabel} baru`}</p>
                <h3 style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 22, fontWeight: 800, color: C.text, margin: 0, letterSpacing: "-0.02em" }}>{editing ? form.name || config.itemLabel : config.addLabel}</h3>
              </div>
              <button onClick={() => setShowModal(false)} style={{ background: C.bg, border: `1px solid ${C.border}`, borderRadius: "50%", width: 40, height: 40, cursor: "pointer", color: C.muted, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, transition: "background 0.2s" }} onMouseEnter={e => e.currentTarget.style.background = C.border} onMouseLeave={e => e.currentTarget.style.background = C.bg}>
                <X size={20} />
              </button>
            </div>

            {/* Modal body */}
            <div style={{ padding: "32px", overflowY: "auto", flex: 1, display: "flex", flexDirection: "column", gap: 28 }}>

              {/* Photo */}
              <div>
                <FL><div style={{ display: "flex", gap: 6, alignItems: "center" }}><Camera size={16} /> Foto utama <span style={{ fontWeight: 500, textTransform: "none", letterSpacing: 0, fontSize: 12, color: C.muted }}>(opsional)</span></div></FL>
                <input ref={fileInputRef} type="file" accept="image/*" capture="environment" style={{ display: "none" }} onChange={handleImageFile} />
                {form.image_url ? (
                  <div style={{ position: "relative", borderRadius: 16, overflow: "hidden", height: 180, background: C.bg, border: `1px solid ${C.border}`, boxShadow: "0 4px 12px rgba(0,0,0,0.05)" }}>
                    <img src={form.image_url} alt="Pratinjau" style={{ width: "100%", height: "100%", objectFit: "cover", opacity: form.imageUploading ? 0.5 : 1 }} />
                    {form.imageUploading ? (
                      <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 12, background: "rgba(255,255,255,0.8)", backdropFilter: "blur(4px)" }}>
                        <Loader2 size={32} color={C.teal} className="animate-spin" />
                        <span style={{ fontSize: 13, color: C.text, fontWeight: 700 }}>Mengunggah gambar...</span>
                      </div>
                    ) : (
                      <button type="button" onClick={() => set("image_url", "")} style={{ position: "absolute", top: 12, right: 12, background: C.white, border: `1px solid ${C.border}`, borderRadius: "50%", width: 36, height: 36, color: C.muted, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 4px 12px rgba(0,0,0,0.1)" }}>
                        <X size={18} />
                      </button>
                    )}
                  </div>
                ) : (
                  <button type="button" onClick={() => fileInputRef.current?.click()} style={{ width: "100%", padding: "32px 20px", background: C.bg, border: `2px dashed ${C.border}`, borderRadius: 16, cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "center", gap: 10, boxSizing: "border-box", fontFamily: "inherit", transition: "all 0.2s" }} onMouseEnter={e => { e.currentTarget.style.borderColor = C.teal; e.currentTarget.style.background = C.tealLight; }} onMouseLeave={e => { e.currentTarget.style.borderColor = C.border; e.currentTarget.style.background = C.bg; }}>
                    <UploadCloud size={40} color={C.muted} strokeWidth={1.5} />
                    <span style={{ fontWeight: 800, color: C.text, fontSize: 15 }}>Unggah foto produk</span>
                    <span style={{ fontSize: 13, color: C.muted }}>Mendukung format JPG, PNG</span>
                  </button>
                )}
              </div>

              {/* Name */}
              <div>
                <FL>Nama {config.itemLabel} <span style={{ color: C.orange }}>*</span></FL>
                <input className="inp" required value={form.name} onChange={(e) => set("name", e.target.value)} placeholder={config.namePlaceholder} style={{ ...inp, borderColor: form.name ? C.tealBorder : C.border, fontSize: 15, padding: "14px 16px" }} />
              </div>

              {/* Category */}
              <div>
                <FL>Kategori <span style={{ color: C.orange }}>*</span></FL>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
                  {config.categories.map((cat) => {
                    const active = form.category === cat.value;
                    return (
                      <button key={cat.value} type="button"
                        onClick={() => { set("category", cat.value); if (!cat.unitMode || cat.unitMode === "single") { set("unit", cat.defaultUnit || cat.units?.[0] || "pax"); } else { set("unit", ""); } set("selectedSizes", []); set("stockPerSize", {}); }}
                        style={{ padding: "10px 18px", borderRadius: 100, fontSize: 14, fontFamily: "inherit", cursor: "pointer", transition: "all 0.2s ease", border: `1px solid ${active ? C.teal : C.border}`, background: active ? C.text : C.white, color: active ? C.white : C.text, fontWeight: active ? 700 : 600, display: "flex", alignItems: "center", gap: 8, boxShadow: active ? "0 4px 12px rgba(15,23,42,0.15)" : "none" }}>
                        {cat.icon} {cat.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Price */}
              {form.category && (
                <div style={{ animation: "fadeIn 0.2s ease" }}>
                  <FL>{config.priceLabel} <span style={{ color: C.orange }}>*</span></FL>
                  <div style={{ position: "relative" }}>
                    <input type="number" min="0" className="inp" required value={form.price} onChange={(e) => set("price", e.target.value)} placeholder="Contoh: 25000000"
                      style={{ ...inp, borderColor: form.price ? C.tealBorder : C.border, paddingRight: 90, fontSize: 18, fontWeight: 800, padding: "16px" }} />
                    <span style={{ position: "absolute", right: 16, top: "50%", transform: "translateY(-50%)", fontSize: 13, fontWeight: 800, color: C.muted }}>IDR/pax</span>
                  </div>
                  {form.price && !isNaN(parseFloat(form.price)) && (
                    <p style={{ fontSize: 13, color: C.teal, marginTop: 8, fontWeight: 700, display: "flex", gap: 6, alignItems: "center" }}><CheckCircle size={14} /> Rp {parseFloat(form.price).toLocaleString("id-ID")} {isTravel ? "per orang" : ""}</p>
                  )}
                </div>
              )}

              {/* Travel-specific fields */}
              {isTravel && form.category && (
                <div style={{ borderTop: `1px solid ${C.border}`, paddingTop: 24, animation: "fadeIn 0.2s ease" }}>
                  <TravelFieldsPanel travel={form.travel} onChange={setTravel} />
                </div>
              )}

              {/* Duration (service types) */}
              {config.hasDuration && !isTravel && form.category && (
                <div style={{ animation: "fadeIn 0.2s ease" }}>
                  <FL>Durasi <span style={{ fontWeight: 500, textTransform: "none", letterSpacing: 0, fontSize: 12, color: C.muted }}>(opsional)</span></FL>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginBottom: 20 }}>
                    {DURATIONS.map((d) => <Chip key={d} label={d} selected={form.duration === d} onClick={() => set("duration", form.duration === d ? "" : d)} />)}
                  </div>
                  <FL>Jenis harga</FL>
                  <div style={{ display: "flex", gap: 10 }}>
                    {PRICING_TYPES.map((pt) => {
                      const active = form.pricingType === pt.value;
                      return <button key={pt.value} type="button" onClick={() => set("pricingType", pt.value)} style={{ flex: 1, padding: "12px", borderRadius: 12, fontSize: 13, fontFamily: "inherit", cursor: "pointer", border: `1px solid ${active ? C.teal : C.border}`, background: active ? C.tealLight : C.white, color: active ? C.teal : C.muted, fontWeight: active ? 800 : 600, transition: "all 0.2s" }}>{pt.label}</button>;
                    })}
                  </div>
                </div>
              )}

              {/* Unit selector */}
              {config.hasUnit && !isTravel && selectedCat && !selectedCat.unitMode && selectedCat.units && (
                <div style={{ animation: "fadeIn 0.2s ease" }}>
                  <FL>Satuan <span style={{ color: C.orange }}>*</span></FL>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
                    {selectedCat.units.map((u) => <Chip key={u} label={u} selected={form.unit === u} onClick={() => set("unit", u)} />)}
                  </div>
                </div>
              )}

              {/* Sizes */}
              {config.hasSizes && !isTravel && selectedCat?.unitMode === "sizes" && !form.hasVariants && (
                <div style={{ animation: "fadeIn 0.2s ease" }}>
                  <FL>Ukuran tersedia <span style={{ color: C.orange }}>*</span></FL>
                  {selectedCat.sizeGroups!.map((group) => (
                    <div key={group.label} style={{ marginBottom: 16 }}>
                      <p style={{ fontSize: 13, color: C.muted, marginBottom: 8, fontWeight: 700 }}>{group.label}</p>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
                        {group.sizes.map((size) => <Chip key={size} label={size} selected={form.selectedSizes.includes(size)} onClick={() => toggleSize(size)} />)}
                      </div>
                    </div>
                  ))}
                  {form.selectedSizes.length > 0 && (
                    <div style={{ background: C.bg, border: `1px solid ${C.border}`, borderRadius: 16, padding: "16px 20px", marginTop: 8 }}>
                      <p style={{ fontSize: 13, color: C.text, marginBottom: 16, fontWeight: 800 }}>Atur stok per ukuran:</p>
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(100px, 1fr))", gap: 12 }}>
                        {form.selectedSizes.map((size) => (
                          <div key={size}>
                            <p style={{ fontSize: 12, color: C.muted, marginBottom: 6, fontWeight: 800, textAlign: "center" }}>Size {size}</p>
                            <input type="number" min="0" className="inp" value={form.stockPerSize[size] || ""} onChange={(e) => set("stockPerSize", { ...form.stockPerSize, [size]: e.target.value })} placeholder="0" style={{ ...inp, textAlign: "center", padding: "10px", fontSize: 15, fontWeight: 700 }} />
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
                  <FL>Jumlah stok <span style={{ color: C.orange }}>*</span></FL>
                  <input type="number" min="0" className="inp" required value={form.globalStock} onChange={(e) => set("globalStock", e.target.value)} placeholder="Contoh: 30" style={{ ...inp, borderColor: form.globalStock ? C.tealBorder : C.border, fontSize: 15, padding: "14px 16px" }} />
                </div>
              )}

              {/* Variants */}
              {!isTravel && form.category && bizType === "products_seller" && (
                <div style={{ borderTop: `1px solid ${C.border}`, paddingTop: 24 }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
                    <div>
                      <p style={{ fontSize: 15, fontWeight: 800, color: C.text, display: "flex", alignItems: "center", gap: 8 }}><ShoppingBag size={18} /> Variasi Produk</p>
                      <p style={{ fontSize: 13, color: C.muted, marginTop: 4 }}>Tambahkan warna, desain, atau model berbeda.</p>
                    </div>
                    {!form.hasVariants && <button type="button" onClick={() => { set("hasVariants", true); addVariant(); }} style={{ background: C.white, border: `1px solid ${C.border}`, borderRadius: 100, color: C.text, cursor: "pointer", padding: "10px 20px", fontSize: 13, fontWeight: 800, fontFamily: "inherit", whiteSpace: "nowrap", display: "flex", gap: 6, alignItems: "center", boxShadow: "0 2px 4px rgba(0,0,0,0.02)" }}><Plus size={16} /> Tambah Variasi</button>}
                  </div>
                  {form.hasVariants && (
                    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                      {form.variants.length > 0 && (
                        <div style={{ background: C.bg, border: `1px solid ${C.border}`, borderRadius: 12, padding: "12px 16px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                          <span style={{ fontSize: 14, color: C.text, fontWeight: 800 }}>{form.variants.length} varian — total stok: {variantTotalStock}</span>
                        </div>
                      )}
                      {form.variants.map((v, i) => <VariantRow key={v._key} variant={v} index={i} onChange={changeVariant} onDelete={deleteVariant} onUpload={uploadVariantImage} />)}
                      <button type="button" onClick={addVariant} style={{ width: "100%", padding: "16px", background: C.bg, border: `2px dashed ${C.border}`, borderRadius: 16, color: C.text, cursor: "pointer", fontSize: 14, fontWeight: 800, fontFamily: "inherit", display: "flex", alignItems: "center", justifyContent: "center", gap: 8, transition: "all 0.2s" }} onMouseEnter={e => { e.currentTarget.style.background = C.border; }} onMouseLeave={e => { e.currentTarget.style.background = C.bg; }}><Plus size={18} /> Tambah Varian Lain</button>
                      <button type="button" onClick={() => { set("variants", []); set("hasVariants", false); }} style={{ background: "none", border: "none", color: C.red, cursor: "pointer", fontSize: 13, fontWeight: 700, fontFamily: "inherit", padding: "8px", alignSelf: "center" }}>Hapus semua varian</button>
                    </div>
                  )}
                </div>
              )}

              {/* Description */}
              {form.category && (
                <div style={{ borderTop: `1px solid ${C.border}`, paddingTop: 24 }}>
                  <button type="button" onClick={() => setShowDesc(!showDesc)} style={{ background: "none", border: "none", color: C.text, cursor: "pointer", fontSize: 14, fontFamily: "inherit", padding: 0, display: "flex", alignItems: "center", gap: 8, fontWeight: 800 }}>
                    <div style={{ background: C.bg, border: `1px solid ${C.border}`, borderRadius: "50%", width: 28, height: 28, display: "flex", alignItems: "center", justifyContent: "center", transition: "transform 0.2s", transform: showDesc ? "rotate(180deg)" : "none" }}>
                      <Plus size={16} />
                    </div>
                    {showDesc ? "Sembunyikan detail" : isTravel ? "Tambah itinerary (opsional)" : "Tambah deskripsi lengkap (opsional)"}
                  </button>
                  {showDesc && (
                    <div style={{ marginTop: 16, animation: "fadeIn 0.2s ease" }}>
                      <textarea className="inp" value={form.description} onChange={(e) => set("description", e.target.value)} rows={5} placeholder={config.descPlaceholder} style={{ ...inp, resize: "vertical", padding: "16px" }} />
                      <p style={{ fontSize: 12, color: C.muted, marginTop: 8, display: "flex", gap: 6, alignItems: "center" }}>
                        <Info size={14} /> {isTravel ? "Bot akan membacakan itinerary ini kepada calon jamaah." : "Bot akan menggunakan teks ini untuk mendeskripsikan produk."}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Modal footer */}
            <div style={{ padding: "24px 32px", borderTop: `1px solid ${C.border}`, display: "flex", gap: 12, flexShrink: 0, background: C.white }}>
              <button type="button" onClick={() => setShowModal(false)} style={{ flex: 1, padding: "14px", borderRadius: 100, border: `1px solid ${C.border}`, background: C.white, fontSize: 15, fontWeight: 700, cursor: "pointer", color: C.text, fontFamily: "inherit", transition: "background 0.2s" }} onMouseEnter={e => e.currentTarget.style.background = C.bg} onMouseLeave={e => e.currentTarget.style.background = C.white}>Batal</button>
              <button type="button" onClick={handleSave} disabled={saving || !canSave}
                style={{ flex: 2, padding: "14px", borderRadius: 100, border: "none", background: !canSave ? C.bg : saving ? C.muted : C.text, color: !canSave ? C.muted : C.white, fontSize: 15, fontWeight: 800, cursor: saving || !canSave ? "not-allowed" : "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 10, boxShadow: (!canSave || saving) ? "none" : "0 8px 24px rgba(15,23,42,0.2)", transition: "all 0.2s", fontFamily: "inherit" }}>
                {saving || form.imageUploading || anyVariantUploading
                  ? <><Loader2 size={18} className="animate-spin" /> {form.imageUploading ? "Mengunggah gambar..." : "Menyimpan data..."}</>
                  : !canSave ? "Lengkapi form wajib"
                  : editing ? <><Save size={18} /> Simpan Perubahan</>
                  : <><Save size={18} /> Tambahkan Data</>}
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}