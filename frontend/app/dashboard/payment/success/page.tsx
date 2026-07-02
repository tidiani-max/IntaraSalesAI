"use client";

import Link from "next/link";

export default function PaymentSuccessPage() {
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
          {/* Top accent bar */}
          <div style={{
            position: "absolute", top: 0, left: 0, right: 0, height: 5,
            background: "linear-gradient(90deg, #1B2A6B, #2A9D8F)",
          }} />

          {/* Icon */}
          <div style={{
            display: "inline-flex", alignItems: "center", justifyContent: "center",
            width: 88, height: 88,
            background: "linear-gradient(135deg, #1B2A6B 0%, #2A9D8F 100%)",
            borderRadius: "50%",
            marginBottom: 28,
            boxShadow: "0 8px 32px rgba(42,157,143,0.28)",
          }}>
            <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
              <path d="M12 25L20 33L36 15" stroke="white" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>

          {/* Heading */}
          <h1 style={{
            fontFamily: "'Baloo 2', sans-serif",
            fontSize: 34,
            fontWeight: 800,
            color: "#111827",
            marginBottom: 12,
            lineHeight: 1.2,
          }}>
            Pembayaran{" "}
            <span style={{
              background: "linear-gradient(135deg, #1B2A6B, #2A9D8F)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
            }}>
              Berhasil!
            </span>
          </h1>

          {/* Description */}
          <p style={{ color: "#6B7280", fontSize: 15, lineHeight: 1.75, marginBottom: 28 }}>
            Terima kasih telah berlangganan. Semua fitur{" "}
            <strong style={{ color: "#1B2A6B", fontWeight: 700 }}>Intara Sales AI</strong>{" "}
            kini aktif dan siap memaksimalkan penjualan Anda!
          </p>

          {/* Info pill */}
          <div style={{
            background: "linear-gradient(135deg, rgba(42,157,143,0.08), rgba(27,42,107,0.06))",
            border: "1px solid rgba(42,157,143,0.22)",
            borderRadius: 14,
            padding: "14px 18px",
            marginBottom: 28,
            display: "flex",
            alignItems: "center",
            gap: 12,
            textAlign: "left",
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

          {/* Buttons */}
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <Link href="/dashboard/settings" className="shimmer-btn" style={{
              display: "flex", alignItems: "center", justifyContent: "center", gap: 10,
              background: "linear-gradient(90deg, #1B2A6B, #2A9D8F)",
              color: "white",
              fontFamily: "'Nunito', sans-serif",
              fontWeight: 800,
              fontSize: 15,
              padding: "14px 24px",
              borderRadius: 12,
              textDecoration: "none",
            }}>
              <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              Lihat Pengaturan
            </Link>

            <Link href="/dashboard" className="outline-btn" style={{
              display: "flex", alignItems: "center", justifyContent: "center", gap: 10,
              color: "#374151",
              fontFamily: "'Nunito', sans-serif",
              fontWeight: 700,
              fontSize: 15,
              padding: "13px 24px",
              borderRadius: 12,
              textDecoration: "none",
              border: "1.5px solid #E5E7EB",
              background: "white",
            }}>
              <svg width="17" height="17" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
              </svg>
              Ke Dasbor
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}
