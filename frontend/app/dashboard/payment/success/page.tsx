"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { subscriptionApi } from "@/lib/api";

type Status = "checking" | "active" | "pending" | "failed";

export default function PaymentSuccessPage() {
  const [status, setStatus] = useState<Status>("checking");

  useEffect(() => {
    let attempts = 0;
    const maxAttempts = 10; // ~30s total
    let timer: ReturnType<typeof setTimeout>;
    let cancelled = false;

    const poll = async () => {
      attempts++;
      try {
        const r = await subscriptionApi.status();
        if (r.data.subscription_status === "active" && !r.data.is_expired) {
          if (!cancelled) setStatus("active");
          return;
        }
      } catch {
        // ignore, keep trying
      }

      if (attempts >= maxAttempts) {
        if (!cancelled) setStatus("pending");
        return;
      }
      timer = setTimeout(poll, 3000);
    };

    poll();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, []);

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Nunito:wght@400;600;700;800&family=Baloo+2:wght@700;800&display=swap');
        .success-page * { box-sizing: border-box; }
        .success-page { font-family: 'Nunito', sans-serif; }
        .shimmer-btn:hover { opacity: 0.88; transform: translateY(-1px); box-shadow: 0 12px 32px rgba(27,42,107,0.3); }
        .shimmer-btn { transition: transform 0.2s, box-shadow 0.2s, opacity 0.2s; }
        .outline-btn:hover { background: #F3F4F6 !important; transform: translateY(-1px); box-shadow: 0 8px 20px rgba(0,0,0,0.07); }
        .outline-btn { transition: background 0.2s, transform 0.2s, box-shadow 0.2s; }
        @keyframes spin { to { transform: rotate(360deg); } }
        .spinner { animation: spin 0.9s linear infinite; }
      `}</style>

      <div className="success-page" style={{
        display: "flex", alignItems: "center", justifyContent: "center",
        minHeight: "80vh", padding: "32px 16px",
        background: "#F3F4F6",
      }}>
        <div style={{
          background: "white",
          borderRadius: 24,
          padding: "52px 44px",
          maxWidth: 500,
          width: "100%",
          textAlign: "center",
          boxShadow: "0 4px 6px rgba(0,0,0,0.04), 0 16px 48px rgba(27,42,107,0.09)",
          border: "1px solid #E5E7EB",
          position: "relative",
          overflow: "hidden",
        }}>
          <div style={{
            position: "absolute", top: 0, left: 0, right: 0, height: 5,
            background: status === "failed"
              ? "linear-gradient(90deg, #991B1B, #DC2626)"
              : status === "pending"
              ? "linear-gradient(90deg, #C5A034, #D97706)"
              : "linear-gradient(90deg, #1B2A6B, #2A9D8F)",
          }} />

          {status === "checking" && (
            <>
              <div style={{
                display: "inline-flex", alignItems: "center", justifyContent: "center",
                width: 88, height: 88,
                background: "linear-gradient(135deg, #1B2A6B 0%, #2A9D8F 100%)",
                borderRadius: "50%", marginBottom: 28,
                boxShadow: "0 8px 32px rgba(42,157,143,0.28)",
              }}>
                <svg className="spinner" width="40" height="40" viewBox="0 0 24 24" fill="none">
                  <circle cx="12" cy="12" r="9" stroke="white" strokeWidth="3" strokeLinecap="round" strokeDasharray="42 100" />
                </svg>
              </div>
              <h1 style={{
                fontFamily: "'Baloo 2', sans-serif", fontSize: 30, fontWeight: 800,
                color: "#111827", marginBottom: 12, lineHeight: 1.2,
              }}>
                Memverifikasi Pembayaran…
              </h1>
              <p style={{ color: "#6B7280", fontSize: 15, lineHeight: 1.75, marginBottom: 28 }}>
                Mohon tunggu sebentar, kami sedang mengonfirmasi pembayaran Anda dengan Payment Bridge.
              </p>
            </>
          )}

          {status === "active" && (
            <>
              <div style={{
                display: "inline-flex", alignItems: "center", justifyContent: "center",
                width: 88, height: 88,
                background: "linear-gradient(135deg, #1B2A6B 0%, #2A9D8F 100%)",
                borderRadius: "50%", marginBottom: 28,
                boxShadow: "0 8px 32px rgba(42,157,143,0.28)",
              }}>
                <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
                  <path d="M12 25L20 33L36 15" stroke="white" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
              <h1 style={{
                fontFamily: "'Baloo 2', sans-serif", fontSize: 34, fontWeight: 800,
                color: "#111827", marginBottom: 12, lineHeight: 1.2,
              }}>
                Pembayaran{" "}
                <span style={{
                  background: "linear-gradient(135deg, #1B2A6B, #2A9D8F)",
                  WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
                }}>
                  Berhasil!
                </span>
              </h1>
              <p style={{ color: "#6B7280", fontSize: 15, lineHeight: 1.75, marginBottom: 28 }}>
                Terima kasih telah berlangganan. Semua fitur{" "}
                <strong style={{ color: "#1B2A6B", fontWeight: 700 }}>Intara Sales AI</strong>{" "}
                kini aktif dan siap memaksimalkan penjualan Anda!
              </p>
              <div style={{
                background: "linear-gradient(135deg, rgba(42,157,143,0.08), rgba(27,42,107,0.06))",
                border: "1px solid rgba(42,157,143,0.22)", borderRadius: 14,
                padding: "14px 18px", marginBottom: 28,
                display: "flex", alignItems: "center", gap: 12, textAlign: "left",
              }}>
                <span style={{ fontSize: 24, flexShrink: 0 }}>✅</span>
                <div>
                  <p style={{ fontWeight: 700, color: "#111827", fontSize: 14, marginBottom: 2 }}>
                    Langganan Bulanan Aktif
                  </p>
                  <p style={{ color: "#6B7280", fontSize: 13 }}>
                    WhatsApp AI Anda kini berjalan penuh selama 30 hari ke depan.
                  </p>
                </div>
              </div>
            </>
          )}

          {status === "pending" && (
            <>
              <div style={{
                display: "inline-flex", alignItems: "center", justifyContent: "center",
                width: 88, height: 88,
                background: "linear-gradient(135deg, #C5A034 0%, #D97706 100%)",
                borderRadius: "50%", marginBottom: 28,
                boxShadow: "0 8px 32px rgba(197,160,52,0.28)",
              }}>
                <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5">
                  <circle cx="12" cy="12" r="9" />
                  <path strokeLinecap="round" d="M12 7v5l3 3" />
                </svg>
              </div>
              <h1 style={{
                fontFamily: "'Baloo 2', sans-serif", fontSize: 30, fontWeight: 800,
                color: "#111827", marginBottom: 12, lineHeight: 1.2,
              }}>
                Pembayaran Sedang Diproses
              </h1>
              <p style={{ color: "#6B7280", fontSize: 15, lineHeight: 1.75, marginBottom: 28 }}>
                Kami belum menerima konfirmasi final dari Payment Bridge. Ini bisa memakan waktu beberapa menit.
                Langganan Anda akan aktif otomatis begitu pembayaran dikonfirmasi — tidak perlu membayar ulang.
              </p>
            </>
          )}

          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {status === "active" && (
              <Link href="/dashboard/settings" className="shimmer-btn" style={{
                display: "flex", alignItems: "center", justifyContent: "center", gap: 10,
                background: "linear-gradient(90deg, #1B2A6B, #2A9D8F)", color: "white",
                fontFamily: "'Nunito', sans-serif", fontWeight: 800, fontSize: 15,
                padding: "14px 24px", borderRadius: 12, textDecoration: "none",
              }}>
                Lihat Pengaturan
              </Link>
            )}
            <Link href="/dashboard" className="outline-btn" style={{
              display: "flex", alignItems: "center", justifyContent: "center", gap: 10,
              color: "#374151", fontFamily: "'Nunito', sans-serif", fontWeight: 700, fontSize: 15,
              padding: "13px 24px", borderRadius: 12, textDecoration: "none",
              border: "1.5px solid #E5E7EB", background: "white",
            }}>
              Ke Dasbor
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}