"use client";
import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { authApi } from "@/lib/api";
import Cookies from "js-cookie";
import Link from "next/link";
import { 
  ShoppingCart, Coffee, Bus, Plane, HeartPulse, GraduationCap, 
  Home, PartyPopper, Scissors, Bot, ChevronDown, Eye, EyeOff, 
  Check, ShieldCheck, MessageCircle, Sparkles, ArrowRight, ArrowLeft, Loader2, Info
} from "lucide-react";

type Step = "form" | "otp" | "creating";

const COUNTRIES = [
  { code: "ID", dial: "62",  name: "Indonesia" },
  { code: "MY", dial: "60",  name: "Malaysia" },
  { code: "SG", dial: "65",  name: "Singapura" },
  { code: "PH", dial: "63",  name: "Filipina" },
  { code: "TH", dial: "66",  name: "Thailand" },
  { code: "VN", dial: "84",  name: "Vietnam" },
  { code: "AU", dial: "61",  name: "Australia" },
  { code: "US", dial: "1",   name: "Amerika Serikat" },
  { code: "GB", dial: "44",  name: "Inggris" },
  { code: "NL", dial: "31",  name: "Belanda" },
];

const BUSINESS_TYPES = [
  { value: "products_seller",     icon: ShoppingCart, label: "Jual Produk",           sub: "Pakaian, HP, makanan",        color: "#2DD4BF" }, // Teal-400
  { value: "fnb",                 icon: Coffee,       label: "Restoran / Kafe",       sub: "Makanan, minuman",            color: "#FBBF24" }, // Amber-400
  { value: "transport",           icon: Bus,          label: "Transportasi",           sub: "Bus, travel, rental",         color: "#60A5FA" }, // Blue-400
  { value: "travel_packages",     icon: Plane,        label: "Travel Haji/Umrah",     sub: "Paket wisata religi",         color: "#34D399" }, // Emerald-400
  { value: "health",              icon: HeartPulse,   label: "Kesehatan",             sub: "Dokter, apotek, klinik",      color: "#F87171" }, // Red-400
  { value: "education",           icon: GraduationCap,label: "Pendidikan",            sub: "Les, pelatihan",              color: "#A78BFA" }, // Violet-400
  { value: "real_estate",         icon: Home,         label: "Properti",              sub: "Rumah, kos, ruko",            color: "#FCD34D" }, // Yellow-300
  { value: "events",              icon: PartyPopper,  label: "Event Organizer",       sub: "WO, dekorasi",                color: "#E879F9" }, // Fuchsia-400
  { value: "service_information", icon: Scissors,     label: "Jasa / Layanan",        sub: "Salon, servis",               color: "#38BDF8" }, // Sky-400
  { value: "custom",              icon: Bot,          label: "Lainnya",               sub: "Hanya bot penjawab",          color: "#9CA3AF" }, // Gray-400
];

export default function RegisterPage() {
  const router = useRouter();
  const [step, setStep]             = useState<Step>("form");
  const [country, setCountry]       = useState(COUNTRIES[0]);
  const [showDial, setShowDial]     = useState(false);
  const [localPhone, setLocalPhone] = useState("");
  const [form, setForm] = useState({ name: "", password: "", business_type: "products_seller" });
  const [otp, setOtp]               = useState(["","","","","",""]);
  const [loading, setLoading]       = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [showPass, setShowPass]     = useState(false);
  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const t = setTimeout(() => setResendCooldown(c => c - 1), 1000);
    return () => clearTimeout(t);
  }, [resendCooldown]);

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading || !localPhone) return;
    setLoading(true);
    try {
      const phone = `${country.dial}${localPhone.replace(/\D/g, "")}`;
      await authApi.sendOtp(phone);
      setStep("otp");
      setResendCooldown(60);
      toast.success("Kode dikirim via WhatsApp!");
      setTimeout(() => otpRefs.current[0]?.focus(), 300);
    } catch (err: any) {
      const status = err.response?.status;
      const detail = err.response?.data?.detail || "";
      if (status === 400 && detail.includes("déjà enregistré")) {
        toast.error("Nomor ini sudah terdaftar. Silakan masuk.");
        setTimeout(() => router.push("/login"), 2000);
      } else if (status === 503) {
        toast.error("Nomor ini tidak ada di WhatsApp atau tidak dapat dijangkau.", { duration: 5000 });
      } else if (status === 429) {
        toast.error("Terlalu banyak percobaan. Tunggu beberapa menit.");
      } else {
        toast.error(detail || "Terjadi kesalahan. Periksa nomor Anda dan coba lagi.");
      }
    } finally { setLoading(false); }
  };

  const handleOtpChange = (i: number, val: string) => {
    if (!/^\d*$/.test(val)) return;
    const next = [...otp]; next[i] = val.slice(-1); setOtp(next);
    if (val && i < 5) otpRefs.current[i + 1]?.focus();
    if (val && i === 5 && next.every(d => d) && !loading) handleVerifyOtp(next.join(""));
  };

  const handleVerifyOtp = async (code?: string) => {
    if (loading) return;
    const finalCode = code || otp.join("");
    if (finalCode.length < 6) { toast.error("Masukkan 6 digit kode."); return; }
    setLoading(true);
    try {
      const phone = `${country.dial}${localPhone.replace(/\D/g, "")}`;
      await authApi.verifyOtp(phone, finalCode);
      setStep("creating");
      const res = await authApi.register({ ...form, phone_number: phone });
      if (res.data?.access_token) {
        Cookies.set("access_token", res.data.access_token, { expires: 7 });
        toast.success("Selamat datang di Intara Sales AI!");
        router.push("/dashboard");
      }
    } catch (err: any) {
      const status = err.response?.status;
      const detail = err.response?.data?.detail || "";
      if (status === 400 && detail.includes("invalide")) {
        toast.error("Kode salah. Periksa dan coba lagi.");
        setOtp(["","","","","",""]); setTimeout(() => otpRefs.current[0]?.focus(), 100);
      } else if (status === 400 && detail.includes("expiré")) {
        toast.error("Kode kedaluwarsa. Minta kode baru.");
        setStep("otp"); setOtp(["","","","","",""]);
      } else if (status === 403) {
        toast.error("Nomor belum diverifikasi. Mulai dari awal."); setStep("form");
      } else { toast.error(detail || "Gagal verifikasi."); }
      setStep("otp");
    } finally { setLoading(false); }
  };

  const currentStep = step === "form" ? 1 : step === "otp" ? 2 : 3;

  return (
    <div className="min-h-screen flex items-center justify-center font-sans bg-[#F8FAFC] relative overflow-y-auto overflow-x-hidden p-6 py-12">
      {/* Light Mode Cinematic Background */}
      <div className="fixed top-[-20%] left-[-10%] w-[800px] h-[800px] rounded-full bg-teal/10 blur-[150px] pointer-events-none animate-pulse" style={{ animationDuration: '10s' }} />
      <div className="fixed bottom-[-20%] right-[-10%] w-[800px] h-[800px] rounded-full bg-blue-600/10 blur-[150px] pointer-events-none animate-pulse" style={{ animationDuration: '12s' }} />
      <div className="fixed top-[30%] left-[40%] w-[500px] h-[500px] rounded-full bg-indigo-500/5 blur-[120px] pointer-events-none" />

      {/* Abstract Noise/Pattern Overlay */}
      <div className="fixed inset-0 opacity-[0.02] pointer-events-none" style={{ backgroundImage: "url('data:image/svg+xml,%3Csvg width=\\'60\\' height=\\'60\\' viewBox=\\'0 0 60 60\\' xmlns=\\'http://www.w3.org/2000/svg\\'%3E%3Cg fill=\\'none\\' fill-rule=\\'evenodd\\'%3E%3Cg fill=\\'%23ffffff\\' fill-opacity=\\'1\\'%3E%3Cpath d=\\'M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z\\'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E')" }} />

      {/* The Hero Card */}
      <div className="w-full max-w-[640px] m-auto bg-white/90 backdrop-blur-2xl border border-white rounded-[2rem] p-8 sm:p-12 shadow-[0_20px_80px_rgba(42,157,143,0.12)] relative z-10 animate-in fade-in slide-in-from-bottom-8 duration-700">
        
        {/* Brand Header */}
        <div className="flex flex-col items-center justify-center text-center mb-10">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-teal to-blue-500 flex items-center justify-center font-black text-2xl text-white shadow-[0_8px_20px_rgba(42,157,143,0.3)] mb-6">
            I
          </div>
          <h2 className="text-3xl font-black text-navy-dark tracking-tight mb-2">
            {step === "form" ? "Buat akun Anda" : step === "otp" ? "Verifikasi WhatsApp" : "Menyiapkan akun..."}
          </h2>
          <p className="text-gray-500 font-medium text-[15px]">
            {step === "form" ? "Cepat — hanya butuh 1 menit!" : step === "otp" ? `Masukkan kode yang dikirim ke +${country.dial}${localPhone}` : "Hampir selesai!"}
          </p>
        </div>

        {/* STEP 1: FORM */}
        {step === "form" && (
          <form onSubmit={handleSendOtp} className="space-y-8 animate-in fade-in zoom-in-95 duration-500">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-[13px] font-bold text-gray-700 block uppercase tracking-wider">Nama Bisnis Anda</label>
                <input 
                  required 
                  className="w-full px-5 py-4 bg-gray-50 border border-gray-100 rounded-xl text-navy-dark font-semibold text-[15px] placeholder:text-gray-400 focus:bg-white focus:border-teal focus:ring-4 focus:ring-teal/10 outline-none transition-all" 
                  placeholder="Contoh: Toko Baju Anisa" 
                  value={form.name} 
                  onChange={e => setForm({ ...form, name: e.target.value })} 
                />
              </div>
              <div className="space-y-2">
                <label className="text-[13px] font-bold text-gray-700 block uppercase tracking-wider">Kata Sandi</label>
                <div className="relative">
                  <input 
                    required 
                    type={showPass ? "text" : "password"} 
                    className="w-full px-5 py-4 bg-gray-50 border border-gray-100 rounded-xl text-navy-dark font-semibold text-[15px] placeholder:text-gray-400 focus:bg-white focus:border-teal focus:ring-4 focus:ring-teal/10 outline-none transition-all" 
                    placeholder="Minimal 6 karakter" 
                    value={form.password} 
                    onChange={e => setForm({ ...form, password: e.target.value })} 
                    minLength={6} 
                  />
                  <button type="button" className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors" onClick={() => setShowPass(p => !p)}>
                    {showPass ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>
            </div>

            {/* Business type */}
            <div className="space-y-4">
              <label className="text-[13px] font-bold text-gray-700 flex items-center gap-2 uppercase tracking-wider">
                Pilih Jenis Bisnis
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {BUSINESS_TYPES.map(bt => {
                  const Icon = bt.icon;
                  const isSelected = form.business_type === bt.value;
                  return (
                    <div
                      key={bt.value}
                      className={`group relative cursor-pointer transition-all duration-300 border rounded-xl p-4 text-center overflow-hidden ${
                        isSelected 
                          ? 'border-teal bg-teal/5 shadow-[0_8px_20px_rgba(42,157,143,0.15)] -translate-y-1' 
                          : 'border-gray-100 bg-white hover:bg-gray-50 hover:border-gray-200'
                      }`}
                      onClick={() => setForm({ ...form, business_type: bt.value })}
                    >
                      {/* Inner glow on selected */}
                      {isSelected && <div className="absolute inset-0 bg-teal/5 animate-pulse" />}
                      
                      {isSelected && (
                        <div className="absolute top-2 right-2 w-5 h-5 rounded-full flex items-center justify-center bg-teal text-white shadow-lg animate-in zoom-in">
                          <Check className="w-3 h-3 font-bold" />
                        </div>
                      )}
                      <Icon className={`w-7 h-7 mx-auto mb-3 transition-colors ${isSelected ? 'text-teal' : 'text-gray-400 group-hover:text-gray-600'}`} />
                      <h4 className={`text-[13px] font-bold mb-1 leading-tight transition-colors ${isSelected ? 'text-teal-700' : 'text-navy-dark'}`}>{bt.label}</h4>
                      <p className="text-[11px] text-gray-500 leading-tight line-clamp-2">{bt.sub}</p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Phone */}
            <div className="space-y-2">
              <label className="text-[13px] font-bold text-gray-700 block uppercase tracking-wider">Nomor WhatsApp</label>
              <div className="flex gap-3 relative">
                <div className="relative">
                  <button 
                    type="button" 
                    className="flex items-center gap-2 px-4 py-4 bg-gray-50 border border-gray-100 rounded-xl text-navy-dark font-bold text-[15px] hover:border-teal focus:ring-4 focus:ring-teal/10 transition-all outline-none" 
                    onClick={() => setShowDial(p => !p)}
                  >
                    <span className="text-gray-500 text-sm">{country.code}</span>
                    <span>+{country.dial}</span>
                    <ChevronDown className="w-4 h-4 text-gray-400" />
                  </button>
                  {showDial && (
                    <div className="absolute z-50 top-full left-0 mt-2 w-[280px] bg-white border border-gray-100 rounded-xl shadow-2xl max-h-[300px] overflow-y-auto animate-in fade-in slide-in-from-top-2">
                      {COUNTRIES.map(c => (
                        <div key={c.code} className="flex items-center gap-3 px-4 py-3 cursor-pointer hover:bg-gray-50 transition-colors" onClick={() => { setCountry(c); setShowDial(false); }}>
                          <span className="font-bold text-sm text-gray-400 w-8">{c.code}</span>
                          <span className="font-semibold text-navy-dark text-[14px]">{c.name}</span>
                          <span className="text-teal-600 text-[13px] ml-auto font-medium">+{c.dial}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <input 
                  required 
                  type="tel" 
                  className="flex-1 px-5 py-4 bg-gray-50 border border-gray-100 rounded-xl text-navy-dark font-semibold text-[15px] placeholder:text-gray-400 focus:bg-white focus:border-teal focus:ring-4 focus:ring-teal/10 outline-none transition-all" 
                  placeholder="81234567890" 
                  value={localPhone} 
                  onChange={e => setLocalPhone(e.target.value)} 
                />
              </div>
            </div>

            <div className="flex items-start gap-3 p-4 bg-teal-50/50 border border-teal-100 rounded-xl">
              <Info className="w-5 h-5 text-teal-600 mt-0.5 shrink-0" />
              <p className="text-[13px] font-medium text-teal-900/80 leading-relaxed">Masukkan nomor WhatsApp aktif Anda. Kami akan mengirimkan kode konfirmasi 6-digit.</p>
            </div>

            <button 
              type="submit" 
              disabled={loading || !localPhone || !form.name || !form.password}
              className="group w-full bg-gradient-to-r from-navy to-teal hover:from-navy-dark hover:to-teal-light text-white py-4 rounded-xl font-bold text-[15px] shadow-[0_8px_20px_rgba(42,157,143,0.25)] hover:shadow-[0_8px_30px_rgba(42,157,143,0.4)] transition-all disabled:opacity-50 disabled:cursor-not-allowed flex justify-center items-center gap-2"
            >
              {loading ? <><Loader2 className="w-5 h-5 animate-spin" /> Mengirim kode…</> : <>Terima kode WhatsApp <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" /></>}
            </button>
            
            <p className="mt-8 text-center text-[14px] font-medium text-gray-500">
              Sudah punya akun? <Link href="/login" className="font-bold text-teal hover:text-teal-600 transition-colors">Masuk di sini</Link>
            </p>
          </form>
        )}

        {/* STEP 2: OTP */}
        {step === "otp" && (
          <div className="max-w-md mx-auto text-center animate-in fade-in zoom-in-95 duration-500">
            <div className="flex justify-center gap-3 mb-10">
              {otp.map((d, i) => (
                <input 
                  key={i} 
                  ref={el => { otpRefs.current[i] = el; }} 
                  type="text" 
                  inputMode="numeric" 
                  maxLength={1} 
                  value={d}
                  className="w-12 h-14 sm:w-14 sm:h-16 bg-white border-2 border-gray-200 rounded-xl text-center text-2xl font-black text-navy focus:border-teal focus:ring-4 focus:ring-teal/10 outline-none transition-all"
                  onChange={e => handleOtpChange(i, e.target.value)}
                  onKeyDown={e => { if (e.key === "Backspace" && !d && i > 0) otpRefs.current[i - 1]?.focus(); }}
                />
              ))}
            </div>

            <button 
              className="w-full mb-8 bg-gradient-to-r from-navy to-teal hover:from-navy-dark hover:to-teal-light text-white py-4 rounded-xl font-bold text-[15px] shadow-[0_8px_20px_rgba(42,157,143,0.25)] hover:shadow-[0_8px_30px_rgba(42,157,143,0.4)] transition-all disabled:opacity-50 disabled:cursor-not-allowed flex justify-center items-center gap-2"
              disabled={loading || otp.some(d => !d)} 
              onClick={() => handleVerifyOtp()}
            >
              {loading ? <><Loader2 className="w-5 h-5 animate-spin" /> Memverifikasi…</> : "Konfirmasi Kode"}
            </button>

            <div className="text-[14px] text-gray-500 font-medium mb-8">
              {resendCooldown > 0
                ? <span>Kirim ulang tersedia dalam <strong className="text-navy">{resendCooldown}s</strong></span>
                : <>Tidak menerima? <button onClick={handleSendOtp as any} className="text-teal font-bold hover:text-teal-600">Kirim ulang kode</button></>
              }
            </div>

            <button className="flex items-center justify-center gap-2 text-[14px] font-bold text-gray-400 hover:text-navy transition-colors mx-auto" onClick={() => setStep("form")}>
              <ArrowLeft className="w-4 h-4" /> Perbaiki nomor telepon
            </button>
          </div>
        )}

        {/* STEP 3: CREATING */}
        {step === "creating" && (
          <div className="text-center py-10 animate-in fade-in zoom-in duration-500">
            <div className="w-24 h-24 bg-gradient-to-br from-teal to-blue-500 rounded-full flex items-center justify-center mx-auto mb-8 shadow-[0_8px_30px_rgba(42,157,143,0.4)] animate-pulse" style={{ animationDuration: '2s' }}>
              {BUSINESS_TYPES.find(t => t.value === form.business_type)?.icon ? (
                (() => {
                  const Icon = BUSINESS_TYPES.find(t => t.value === form.business_type)!.icon;
                  return <Icon className="w-10 h-10 text-white" />;
                })()
              ) : (
                <Sparkles className="w-10 h-10 text-white" />
              )}
            </div>
            <h3 className="text-2xl font-black text-navy-dark tracking-tight mb-2">Membuat Workspace Anda</h3>
            <p className="text-gray-500 font-medium">Mohon tunggu sebentar...</p>
          </div>
        )}

      </div>
    </div>
  );
}