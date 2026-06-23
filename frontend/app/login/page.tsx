"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { authApi } from "@/lib/api";
import Cookies from "js-cookie";
import Link from "next/link";
import { AlertCircle, Eye, EyeOff, Loader2, ArrowRight, ArrowLeft } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [form, setForm] = useState({ phone_number: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    const handler = (e: CustomEvent) => {
      const { action, field, value, path } = e.detail;
      if (action === "fill_field" && field && value !== undefined)
        setForm((prev) => ({ ...prev, [field]: value }));
      if (action === "submit_form") document.getElementById("login-submit")?.click();
      if (action === "navigate" && path) router.push(path);
    };
    window.addEventListener("voiceagent:action", handler as EventListener);
    return () => window.removeEventListener("voiceagent:action", handler as EventListener);
  }, [router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setLoading(true);
    try {
      const res = await authApi.login(form);
      Cookies.set("access_token", res.data.access_token, { expires: 7 });
      toast.success("Selamat datang kembali!");
      router.push("/dashboard");
    } catch (err: any) {
      const status = err.response?.status;
      const detail = err.response?.data?.detail || "";
      if (status === 401) setErrorMsg("Nomor atau kata sandi salah.");
      else if (status === 403 && detail.includes("suspendu")) setErrorMsg("Akun Anda ditangguhkan. Hubungi dukungan.");
      else if (status === 429) setErrorMsg("Terlalu banyak percobaan. Tunggu 1 menit.");
      else if (status === 404 || detail.includes("introuvable")) setErrorMsg("Nomor tidak dikenali. Buat akun terlebih dahulu.");
      else setErrorMsg(detail || "Terjadi kesalahan. Coba lagi.");
      toast.error("Login gagal");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center font-sans bg-[#F8FAFC] relative overflow-hidden p-6">
      {/* Back Button */}
      <Link href="/" className="absolute top-6 left-6 sm:top-8 sm:left-8 flex items-center gap-2 text-gray-500 hover:text-teal font-bold transition-colors z-20">
        <ArrowLeft className="w-5 h-5" /> Kembali
      </Link>

      {/* Light Mode Cinematic Background */}
      <div className="absolute top-[-20%] left-[-10%] w-[800px] h-[800px] rounded-full bg-teal/10 blur-[150px] pointer-events-none animate-pulse" style={{ animationDuration: '10s' }} />
      <div className="absolute bottom-[-20%] right-[-10%] w-[800px] h-[800px] rounded-full bg-blue-500/10 blur-[150px] pointer-events-none animate-pulse" style={{ animationDuration: '12s' }} />
      <div className="absolute top-[30%] left-[40%] w-[500px] h-[500px] rounded-full bg-indigo-500/5 blur-[120px] pointer-events-none" />

      {/* The Hero Card (Light Mode) */}
      <div className="w-full max-w-[440px] bg-white/90 backdrop-blur-2xl border border-white rounded-[2rem] p-8 sm:p-10 shadow-[0_20px_80px_rgba(42,157,143,0.12)] relative z-10 animate-in fade-in slide-in-from-bottom-8 duration-700">
        
        {/* Brand Header */}
        <div className="flex flex-col items-center justify-center text-center mb-10">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-teal to-blue-500 flex items-center justify-center font-black text-2xl text-white shadow-[0_8px_20px_rgba(42,157,143,0.3)] mb-6">
            I
          </div>
          <h2 className="text-3xl font-black text-navy-dark tracking-tight mb-2">Selamat datang!</h2>
          <p className="text-gray-500 font-medium text-[15px]">Masuk untuk mengakses dasbor Intara.</p>
        </div>

        {errorMsg && (
          <div className="mb-8 p-4 rounded-2xl bg-red-50 border border-red-100 flex items-start gap-3 animate-in fade-in slide-in-from-top-2">
            <AlertCircle className="w-5 h-5 text-red-500 mt-0.5 shrink-0" />
            <p className="text-sm font-semibold text-red-700">{errorMsg}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-2">
            <label className="text-[13px] font-bold text-gray-700 block uppercase tracking-wider">Nomor WhatsApp</label>
            <input
              required
              type="tel"
              placeholder="+6281234567890"
              className="w-full px-5 py-4 bg-gray-50 border border-gray-100 rounded-xl text-navy-dark font-semibold text-[15px] placeholder:text-gray-400 focus:bg-white focus:border-teal focus:ring-4 focus:ring-teal/10 outline-none transition-all"
              value={form.phone_number}
              onChange={(e) => setForm({ ...form, phone_number: e.target.value })}
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-[13px] font-bold text-gray-700 block uppercase tracking-wider">Kata Sandi</label>
              <Link 
                href="/forgot-password" 
                className="text-[13px] font-bold text-teal hover:text-teal-600 transition-colors"
              >
                Lupa sandi?
              </Link>
            </div>
            <div className="relative">
              <input
                required
                type={showPass ? "text" : "password"}
                placeholder="Masukkan kata sandi"
                className="w-full px-5 py-4 bg-gray-50 border border-gray-100 rounded-xl text-navy-dark font-semibold text-[15px] placeholder:text-gray-400 focus:bg-white focus:border-teal focus:ring-4 focus:ring-teal/10 outline-none transition-all"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
              <button
                type="button"
                className="absolute right-5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                onClick={() => setShowPass(!showPass)}
              >
                {showPass ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
          </div>

          <button
            id="login-submit"
            type="submit"
            disabled={loading}
            className="group w-full mt-4 bg-gradient-to-r from-navy to-teal hover:from-navy-dark hover:to-teal-light text-white py-4 rounded-xl font-bold text-[15px] shadow-[0_8px_20px_rgba(42,157,143,0.25)] hover:shadow-[0_8px_30px_rgba(42,157,143,0.4)] transition-all disabled:opacity-50 disabled:cursor-not-allowed flex justify-center items-center gap-2"
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Membuka Dasbor...
              </>
            ) : (
              <>
                Masuk <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </>
            )}
          </button>
        </form>

        <p className="mt-10 text-center text-[14px] font-medium text-gray-500">
          Belum punya akun?{" "}
          <Link href="/register" className="font-bold text-teal hover:text-teal-600 transition-colors">
            Daftar sekarang
          </Link>
        </p>
      </div>
    </div>
  );
}