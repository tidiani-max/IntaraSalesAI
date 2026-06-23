"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { authApi } from "@/lib/api";
import Cookies from "js-cookie";
import Link from "next/link";

// ── Intara Sales AI brand colors ─────────────────────────────────────────────
// Navy: #1B2A6B  |  Teal: #2A9D8F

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
    let phone = form.phone_number.trim().replace(/\s+/g, "");
    if (phone.startsWith("0")) phone = "+62" + phone.slice(1);
    else if (phone.startsWith("62") && !phone.startsWith("+")) phone = "+" + phone;
    else if (!phone.startsWith("+")) phone = "+" + phone;
    try {
      const res = await authApi.login({ ...form, phone_number: phone });
      Cookies.set("access_token", res.data.access_token, { expires: 7 });
const check = Cookies.get("access_token");
if (check) {
  toast.success("Selamat datang kembali! 🎉");
  router.replace("/dashboard");
}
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
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Nunito:wght@400;600;700;800;900&family=Baloo+2:wght@400;600;700;800&display=swap');

        .reg-root {
          min-height: 100vh;
          background: linear-gradient(135deg, #111C4E 0%, #1B2A6B 40%, #2A3F8F 100%);
          display: flex; align-items: center; justify-content: center;
          padding: 24px 16px; font-family: 'Nunito', sans-serif;
          position: relative; overflow: hidden;
        }

        .reg-card {
          width: 100%; max-width: 850px;
          background: #fff; border-radius: 28px;
          box-shadow: 0 32px 80px rgba(0,0,0,0.35);
          overflow: hidden; z-index: 1;
          animation: slideUp .5s cubic-bezier(.22,1,.36,1) both;
        }

        @keyframes slideUp { from { opacity:0; transform:translateY(40px); } to { opacity:1; transform:translateY(0); } }

        .reg-layout { display: grid; grid-template-columns: 300px 1fr; min-height: 500px; }

        .reg-left {
          background: linear-gradient(180deg, #1B2A6B 0%, #111C4E 100%);
          padding: 48px 36px; display: flex; flex-direction: column; justify-content: space-between;
        }

        .reg-left-brand { display: flex; align-items: center; gap: 14px; }
        .reg-left-brand h2 {
          font-family: 'Baloo 2', sans-serif; font-size: 22px;
          font-weight: 800; color: #2A9D8F;
        }

        .reg-right { padding: 48px 40px; display: flex; flex-direction: column; justify-content: center; }
        .reg-right-title { font-family: 'Baloo 2', sans-serif; font-size: 28px; font-weight: 800; color: #1B2A6B; margin-bottom: 4px; }
        .reg-right-sub { font-size: 15px; color: #6B7280; margin-bottom: 32px; }

        .reg-field { margin-bottom: 20px; }
        .reg-field label { display: block; font-size: 13px; font-weight: 700; color: #374151; margin-bottom: 7px; }

        .reg-input {
          width: 100%; padding: 14px 16px;
          background: #F9FAFB; border: 2px solid #E5E7EB;
          border-radius: 12px; color: #1B2A6B; font-size: 15px; font-weight: 600; outline: none;
          transition: all .2s; box-sizing: border-box;
        }
        .reg-input:focus { border-color: #2A9D8F; box-shadow: 0 0 0 4px rgba(42,157,143,.12); }

        .reg-pass-wrap { position: relative; }
        .reg-pass-toggle {
          position: absolute; right: 14px; top: 50%; transform: translateY(-50%);
          background: none; border: none; cursor: pointer; font-size: 18px;
        }

        .reg-btn {
          width: 100%; padding: 16px; margin-top: 10px;
          background: linear-gradient(135deg, #1B2A6B, #2A9D8F);
          border: none; border-radius: 14px; color: #fff;
          font-family: 'Baloo 2', sans-serif; font-size: 17px; font-weight: 800;
          cursor: pointer; transition: transform .15s;
          box-shadow: 0 6px 20px rgba(27,42,107,.35);
        }
        .reg-btn:hover:not(:disabled) { transform: translateY(-2px); }
        .reg-btn:disabled { opacity: .7; cursor: not-allowed; }

        .reg-login-link { text-align: center; margin-top: 24px; font-size: 14px; color: #6B7280; }
        .reg-login-link a { color: #1B2A6B; font-weight: 700; text-decoration: none; }

        @media (max-width: 700px) {
          .reg-layout { grid-template-columns: 1fr; }
          .reg-left { display: none; }
          .reg-right { padding: 32px 24px; }
        }
      `}</style>

      <div className="reg-root">
        <div className="reg-card">
          <div className="reg-layout">

            {/* Left Panel */}
            <div className="reg-left">
              <div className="reg-left-brand">
                <div style={{
                  width: 50, height: 50, borderRadius: 12,
                  background: "linear-gradient(135deg, #1B2A6B, #2A9D8F)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: 24, color: "white", fontWeight: 900,
                }}>I</div>
                <div>
                  <h2>Intara Sales AI</h2>
                  <p style={{ color: "rgba(255,255,255,0.6)", fontSize: "12px" }}>Kelola bisnis Anda dengan mudah</p>
                </div>
              </div>

              <div style={{ marginBottom: "20px" }}>
                <div style={{ background: "rgba(42,157,143,0.12)", padding: "20px", borderRadius: "16px", border: "1px solid rgba(42,157,143,0.25)" }}>
                  <p style={{ color: "#2A9D8F", fontWeight: 800, fontSize: "14px", marginBottom: "8px" }}>💡 Tahukah Anda?</p>
                  <p style={{ color: "#fff", fontSize: "13px", lineHeight: "1.5", opacity: 0.9 }}>
                    WhatsApp Anda membalas pesan dan mencatat pesanan secara otomatis. Anda hanya perlu mengkonfirmasinya di dasbor Intara Sales AI.
                  </p>
                </div>
              </div>
            </div>

            {/* Right Panel */}
            <div className="reg-right">
              <div className="reg-right-title">Selamat datang kembali!</div>
              <p className="reg-right-sub">Masuk untuk mengakses dasbor bisnis Anda.</p>

              {errorMsg && (
                <div style={{
                  background: "#FEF2F2", color: "#B91C1C", padding: "14px 16px",
                  borderRadius: 12, fontSize: 14, fontWeight: 600,
                  marginBottom: 20, border: "1px solid #FEE2E2",
                  display: "flex", alignItems: "center", gap: 10,
                }}>
                  <span style={{ fontSize: 18, flexShrink: 0 }}>⚠️</span>
                  <span>{errorMsg}</span>
                </div>
              )}

              <form onSubmit={handleSubmit}>
                <div className="reg-field">
                  <label>Nomor WhatsApp</label>
                  <input
                    required type="tel" className="reg-input"
                    placeholder="Contoh: +6281234567890"
                    value={form.phone_number}
                    onChange={(e) => setForm({ ...form, phone_number: e.target.value })}
                  />
                </div>

                <div className="reg-field">
                  <label>Kata Sandi</label>
                  <div className="reg-pass-wrap">
                    <input
                      required type={showPass ? "text" : "password"}
                      className="reg-input"
                      placeholder="Kata sandi rahasia Anda"
                      value={form.password}
                      onChange={(e) => setForm({ ...form, password: e.target.value })}
                    />
                    <button type="button" className="reg-pass-toggle" onClick={() => setShowPass(!showPass)}>
                      {showPass ? "🙈" : "👁️"}
                    </button>
                  </div>
                </div>
                <div style={{ textAlign: "right", marginBottom: 20 }}>
                  <Link 
                    href="/forgot-password" 
                    style={{ 
                      color: "#2A9D8F", 
                      fontSize: "13px", 
                      fontWeight: 600, 
                      textDecoration: "none",
                      transition: "opacity 0.2s"
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.opacity = "0.7"}
                    onMouseLeave={(e) => e.currentTarget.style.opacity = "1"}
                  >
                    Lupa kata sandi?
                  </Link>
                </div>

                <button id="login-submit" type="submit" className="reg-btn" disabled={loading}>
                  {loading ? "Sedang masuk..." : "Masuk →"}
                </button>
              </form>

              <div className="reg-login-link">
                Belum punya akun? <Link href="/register">Daftar dalam 2 menit</Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}