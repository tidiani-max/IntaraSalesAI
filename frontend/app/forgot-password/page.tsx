"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { authApi } from "@/lib/api";
import Link from "next/link";
import { 
  ArrowLeft, AlertCircle, CheckCircle2, Eye, EyeOff, 
  Loader2, ArrowRight, MessageCircle, KeyRound, Smartphone 
} from "lucide-react";

type Step = "phone" | "otp" | "password";

export default function ForgotPasswordPage() {
  const router = useRouter();
  
  const [step, setStep] = useState<Step>("phone");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newPasswordConfirm, setNewPasswordConfirm] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [showPassConfirm, setShowPassConfirm] = useState(false);
  
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [countdown, setCountdown] = useState(0);

  // Countdown timer for OTP resend limits
  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [countdown]);

  // ── Step 1: Request OTP ────────────────────────────────────────────────────
  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");
    setLoading(true);

    try {
      await authApi.forgotPassword({ phone_number: phone });
      
      // If number exists (Backend returns 200), proceed to OTP step and show success toast
      setSuccessMsg("Kode verifikasi telah dikirim!");
      setCountdown(60);
      setStep("otp");
      toast.success("Kode dikirim ke WhatsApp!");
    } catch (err: any) {
      const status = err.response?.status;
      const detail = err.response?.data?.detail || "";
      
      if (status === 404) {
        setErrorMsg("Nomor telepon ini belum terdaftar. Silakan daftar terlebih dahulu.");
      } else {
        if (status === 429) {
          setErrorMsg("Terlalu banyak permintaan. Coba lagi dalam satu jam.");
        } else if (status === 503) {
          setErrorMsg("Layanan tidak tersedia. Coba lagi nanti.");
        } else {
          setErrorMsg(detail || "Terjadi kesalahan saat mengirim kode.");
        }
        toast.error("Terjadi kesalahan");
      }
    } finally {
      setLoading(false);
    }
  };

  // ── Step 2: Verify OTP ─────────────────────────────────────────────────────
  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");
    setLoading(true);

    try {
      await authApi.verifyResetOtp({
        phone_number: phone,
        code: otp,
      });
      setSuccessMsg("Kode diverifikasi! Sekarang buat kata sandi baru.");
      setStep("password");
      toast.success("Kode diverifikasi");
    } catch (err: any) {
      const status = err.response?.status;
      const detail = err.response?.data?.detail || "";
      
      if (status === 400) {
        setErrorMsg("Kode OTP salah atau kedaluwarsa. Coba lagi.");
      } else if (status === 404) {
        setErrorMsg("Akun tidak ditemukan.");
      } else if (status === 429) {
        setErrorMsg("Terlalu banyak percobaan. Tunggu 10 menit.");
      } else {
        setErrorMsg(detail || "Verifikasi gagal.");
      }
      toast.error("Verifikasi gagal");
    } finally {
      setLoading(false);
    }
  };

  // ── Step 3: Reset Password ─────────────────────────────────────────────────
  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    if (newPassword !== newPasswordConfirm) {
      setErrorMsg("Kata sandi tidak cocok.");
      return;
    }

    if (newPassword.length < 8) {
      setErrorMsg("Kata sandi minimal 8 karakter.");
      return;
    }

    setLoading(true);

    try {
      await authApi.resetPassword({
        phone_number: phone,
        otp_code: otp,
        new_password: newPassword,
        new_password_confirm: newPasswordConfirm,
      });

      setSuccessMsg("Kata sandi berhasil direset!");
      toast.success("Sukses! Mengarahkan ke halaman masuk...");
      
      setTimeout(() => {
        router.push("/login");
      }, 1500);
    } catch (err: any) {
      const status = err.response?.status;
      const detail = err.response?.data?.detail || "";
      
      if (status === 403) {
        setErrorMsg("OTP belum diverifikasi. Mulai ulang proses.");
      } else if (status === 404) {
        setErrorMsg("Akun tidak ditemukan.");
      } else if (status === 429) {
        setErrorMsg("Terlalu banyak percobaan. Coba lagi dalam 1 menit.");
      } else {
        setErrorMsg(detail || "Gagal mereset kata sandi.");
      }
      toast.error("Gagal mereset kata sandi");
    } finally {
      setLoading(false);
    }
  };

  // ── Resend OTP Flow ────────────────────────────────────────────────────────
  const handleResendOtp = async () => {
    setErrorMsg("");
    setLoading(true);

    try {
      await authApi.forgotPassword({ phone_number: phone });
      setSuccessMsg("Kode OTP berhasil dikirim ulang!");
      setCountdown(60);
      toast.success("Kode dikirim ulang!");
    } catch (err: any) {
      toast.error("Gagal mengirim ulang kode");
    } finally {
      setLoading(false);
    }
  };

  const handleBack = () => {
    if (step === "otp") {
      setStep("phone");
      setOtp("");
      setErrorMsg("");
      setSuccessMsg("");
    } else if (step === "password") {
      setStep("otp");
      setNewPassword("");
      setNewPasswordConfirm("");
      setErrorMsg("");
      setSuccessMsg("");
    }
  };

  const stepNumber = step === "phone" ? 1 : step === "otp" ? 2 : 3;

  return (
    <div className="min-h-screen flex items-center justify-center font-sans bg-[#F8FAFC] relative overflow-hidden p-6">
      {/* Light Mode Cinematic Background */}
      <div className="absolute top-[-20%] left-[-10%] w-[800px] h-[800px] rounded-full bg-teal/10 blur-[150px] pointer-events-none animate-pulse" style={{ animationDuration: '10s' }} />
      <div className="absolute bottom-[-20%] right-[-10%] w-[800px] h-[800px] rounded-full bg-blue-500/10 blur-[150px] pointer-events-none animate-pulse" style={{ animationDuration: '12s' }} />
      <div className="absolute top-[30%] left-[40%] w-[500px] h-[500px] rounded-full bg-indigo-500/5 blur-[120px] pointer-events-none" />

      {/* Abstract Noise/Pattern Overlay */}
      <div className="absolute inset-0 opacity-[0.02]" style={{ backgroundImage: "url('data:image/svg+xml,%3Csvg width=\\'60\\' height=\\'60\\' viewBox=\\'0 0 60 60\\' xmlns=\\'http://www.w3.org/2000/svg\\'%3E%3Cg fill=\\'none\\' fill-rule=\\'evenodd\\'%3E%3Cg fill=\\'%23ffffff\\' fill-opacity=\\'1\\'%3E%3Cpath d=\\'M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z\\'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E')" }} />

      {/* The Hero Card */}
      <div className="w-full max-w-[480px] bg-white/90 backdrop-blur-2xl border border-white rounded-[2rem] p-8 sm:p-10 shadow-[0_20px_80px_rgba(42,157,143,0.12)] relative z-10 animate-in fade-in slide-in-from-bottom-8 duration-700">
        
        {/* Header Back Button */}
        <div className="mb-6">
          <Link href="/login" className="inline-flex items-center gap-2 text-gray-400 hover:text-navy-dark transition-colors">
            <ArrowLeft className="w-5 h-5" />
            <span className="font-medium text-sm">Kembali</span>
          </Link>
        </div>

        {/* Brand Header */}
        <div className="flex flex-col items-center justify-center text-center mb-8">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-teal to-blue-500 flex items-center justify-center font-black text-2xl text-white shadow-[0_8px_20px_rgba(42,157,143,0.3)] mb-6">
            <KeyRound className="w-7 h-7 text-white" />
          </div>
          <h2 className="text-3xl font-black text-navy-dark tracking-tight mb-2">Reset Kata Sandi</h2>
          <p className="text-gray-500 font-medium text-[15px]">
            {step === "phone" && "Langkah 1: Masukkan nomor WhatsApp"}
            {step === "otp" && "Langkah 2: Verifikasi kode keamanan"}
            {step === "password" && "Langkah 3: Buat kata sandi baru"}
          </p>
        </div>

        {/* Step Indicators */}
        <div className="flex justify-center items-center gap-4 mb-8">
          <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm transition-all duration-300 ${step === "phone" ? "bg-gradient-to-br from-teal to-blue-500 text-white shadow-[0_8px_20px_rgba(42,157,143,0.4)] scale-110" : "bg-teal/10 border border-teal/20 text-teal"}`}>
            {step === "phone" ? "1" : <CheckCircle2 className="w-5 h-5" />}
          </div>
          <div className={`h-1 w-8 rounded-full ${stepNumber > 1 ? "bg-teal/30" : "bg-gray-100"}`} />
          <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm transition-all duration-300 ${step === "otp" ? "bg-gradient-to-br from-teal to-blue-500 text-white shadow-[0_8px_20px_rgba(42,157,143,0.4)] scale-110" : step === "password" ? "bg-teal/10 border border-teal/20 text-teal" : "bg-gray-50 text-gray-400 border border-gray-100"}`}>
            {step === "password" ? <CheckCircle2 className="w-5 h-5" /> : "2"}
          </div>
          <div className={`h-1 w-8 rounded-full ${stepNumber > 2 ? "bg-teal/30" : "bg-gray-100"}`} />
          <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm transition-all duration-300 ${step === "password" ? "bg-gradient-to-br from-teal to-blue-500 text-white shadow-[0_8px_20px_rgba(42,157,143,0.4)] scale-110" : "bg-gray-50 text-gray-400 border border-gray-100"}`}>
            3
          </div>
        </div>

        {/* Error Message */}
        {errorMsg && (
          <div className="mb-6 p-4 rounded-2xl bg-red-50 border border-red-100 flex items-start gap-3 animate-in fade-in slide-in-from-top-2">
            <AlertCircle className="w-5 h-5 text-red-500 mt-0.5 shrink-0" />
            <p className="text-sm font-semibold text-red-700">{errorMsg}</p>
          </div>
        )}

        {/* Success Message */}
        {successMsg && (
          <div className="mb-6 p-4 rounded-2xl bg-teal/10 border border-teal/20 flex items-start gap-3 animate-in fade-in slide-in-from-top-2">
            <CheckCircle2 className="w-5 h-5 text-teal mt-0.5 shrink-0" />
            <p className="text-sm font-semibold text-teal-700">{successMsg}</p>
          </div>
        )}

        {/* STEP 1: Phone */}
        {step === "phone" && (
          <form onSubmit={handleSendOtp} className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-500">
            <div className="space-y-2">
              <label className="text-[13px] font-bold text-gray-700 flex items-center gap-2 uppercase tracking-wider">
                <Smartphone className="w-4 h-4 text-gray-400" /> Nomor WhatsApp
              </label>
              <input
                required
                type="tel"
                placeholder="Contoh: 081234567890"
                className="w-full px-5 py-4 bg-gray-50 border border-gray-100 rounded-xl text-navy-dark font-semibold text-[15px] placeholder:text-gray-400 focus:border-teal focus:bg-white focus:ring-4 focus:ring-teal/10 outline-none transition-all"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
              <p className="text-xs text-gray-500 font-medium mt-2">Masukkan nomor yang terdaftar di akun Anda.</p>
            </div>

            <button
              type="submit"
              disabled={loading || !phone.trim()}
              className="group w-full bg-gradient-to-r from-navy to-teal hover:from-navy-dark hover:to-teal-light text-white py-4 rounded-xl font-bold text-[15px] shadow-[0_8px_20px_rgba(42,157,143,0.25)] hover:shadow-[0_8px_30px_rgba(42,157,143,0.4)] transition-all disabled:opacity-50 disabled:cursor-not-allowed flex justify-center items-center gap-2"
            >
              {loading ? <><Loader2 className="w-5 h-5 animate-spin" /> Memproses...</> : <>Kirim Kode Verifikasi <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" /></>}
            </button>
          </form>
        )}

        {/* STEP 2: OTP */}
        {step === "otp" && (
          <form onSubmit={handleVerifyOtp} className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-500">
            <div className="space-y-2">
              <label className="text-[13px] font-bold text-gray-700 flex items-center gap-2 uppercase tracking-wider">
                <MessageCircle className="w-4 h-4 text-gray-400" /> Kode Verifikasi
              </label>
              <input
                required
                type="text"
                placeholder="000000"
                maxLength={6}
                className="w-full px-5 py-4 bg-gray-50 border border-gray-100 rounded-xl text-navy-dark font-black text-2xl tracking-[0.5em] text-center focus:border-teal focus:bg-white focus:ring-4 focus:ring-teal/10 outline-none transition-all"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
              />
              <p className="text-xs text-gray-500 font-medium text-center mt-2">Cek pesan WhatsApp Anda untuk kode 6-digit.</p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={handleBack}
                disabled={loading}
                className="w-full bg-gray-50 hover:bg-gray-100 text-gray-600 border border-gray-100 py-4 rounded-xl font-bold text-[15px] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Kembali
              </button>
              <button
                type="submit"
                disabled={loading || otp.length !== 6}
                className="group w-full bg-gradient-to-r from-navy to-teal hover:from-navy-dark hover:to-teal-light text-white py-4 rounded-xl font-bold text-[15px] shadow-[0_8px_20px_rgba(42,157,143,0.25)] hover:shadow-[0_8px_30px_rgba(42,157,143,0.4)] transition-all disabled:opacity-50 disabled:cursor-not-allowed flex justify-center items-center gap-2"
              >
                {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : "Verifikasi"}
              </button>
            </div>

            <div className="text-center mt-4">
              {countdown > 0 ? (
                <p className="text-sm text-gray-500 font-medium">Kirim ulang dalam <span className="text-navy font-bold">{countdown}s</span></p>
              ) : (
                <button
                  type="button"
                  onClick={handleResendOtp}
                  disabled={loading}
                  className="text-sm text-teal font-bold hover:text-teal-600 transition-colors"
                >
                  Kirim ulang kode
                </button>
              )}
            </div>
          </form>
        )}

        {/* STEP 3: Change Password */}
        {step === "password" && (
          <form onSubmit={handleResetPassword} className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-500">
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-[13px] font-bold text-gray-700 flex items-center gap-2 uppercase tracking-wider">
                  <KeyRound className="w-4 h-4 text-gray-400" /> Kata Sandi Baru
                </label>
                <div className="relative">
                  <input
                    required
                    type={showPass ? "text" : "password"}
                    placeholder="Minimal 8 karakter"
                    className="w-full px-5 py-4 bg-gray-50 border border-gray-100 rounded-xl text-navy-dark font-semibold text-[15px] placeholder:text-gray-400 focus:border-teal focus:bg-white focus:ring-4 focus:ring-teal/10 outline-none transition-all"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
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

              <div className="space-y-2">
                <label className="text-[13px] font-bold text-gray-700 uppercase tracking-wider">Konfirmasi Kata Sandi Baru</label>
                <div className="relative">
                  <input
                    required
                    type={showPassConfirm ? "text" : "password"}
                    placeholder="Ulangi kata sandi Anda"
                    className="w-full px-5 py-4 bg-gray-50 border border-gray-100 rounded-xl text-navy-dark font-semibold text-[15px] placeholder:text-gray-400 focus:border-teal focus:bg-white focus:ring-4 focus:ring-teal/10 outline-none transition-all"
                    value={newPasswordConfirm}
                    onChange={(e) => setNewPasswordConfirm(e.target.value)}
                  />
                  <button
                    type="button"
                    className="absolute right-5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                    onClick={() => setShowPassConfirm(!showPassConfirm)}
                  >
                    {showPassConfirm ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={handleBack}
                disabled={loading}
                className="w-full bg-gray-50 hover:bg-gray-100 text-gray-600 border border-gray-100 py-4 rounded-xl font-bold text-[15px] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Kembali
              </button>
              <button
                type="submit"
                disabled={loading || newPassword.length < 8}
                className="group w-full bg-gradient-to-r from-navy to-teal hover:from-navy-dark hover:to-teal-light text-white py-4 rounded-xl font-bold text-[15px] shadow-[0_8px_20px_rgba(42,157,143,0.25)] hover:shadow-[0_8px_30px_rgba(42,157,143,0.4)] transition-all disabled:opacity-50 disabled:cursor-not-allowed flex justify-center items-center gap-2"
              >
                {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : "Simpan Sandi"}
              </button>
            </div>
          </form>
        )}

      </div>
    </div>
  );
}