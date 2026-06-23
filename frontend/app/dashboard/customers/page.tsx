"use client";
import { useEffect, useState } from "react";
import { couponsApi, authApi } from "@/lib/api";
import { Business } from "@/types";
import Link from "next/link";

const NAVY = "#1B2A6B";
const TEAL = "#2A9D8F";

function formatPhone(raw: string): string {
  return raw.replace("@s.whatsapp.net", "").replace("@g.us", "");
}

export default function CustomersPage() {
  const [customers, setCustomers] = useState
    { id: string; name: string | null; phone: string; order_count: number }[]
  >([]);
  const [business, setBusiness] = useState<Business | null>(null);
  const [loading, setLoading]   = useState(true);

  useEffect(() => {
    Promise.all([couponsApi.loyalCustomers(), authApi.me()])
      .then(([custRes, bizRes]) => {
        setCustomers(custRes.data);
        setBusiness(bizRes.data);
      })
      .finally(() => setLoading(false));
  }, []);

  const isSell    = ["products_seller", "fnb"].includes(business?.business_type ?? "");
  const isTravel  = business?.business_type === "travel_packages";
  const pageLabel = isTravel ? "Pendaftar Setia" : "Pelanggan Setia";
  const pageIcon  = isTravel ? "🕌" : "👑";
  const countLabel = isTravel ? "kali daftar" : "kali beli";

  const medals = ["🥇", "🥈", "🥉"];

  return (
    <div style={{ maxWidth: 800, margin: "0 auto" }}>
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontFamily: "'Baloo 2'", fontSize: 26, fontWeight: 800, color: NAVY, margin: 0 }}>
          {pageIcon} {pageLabel}
        </h1>
        <p style={{ color: "#9CA3AF", fontSize: 14, margin: "4px 0 0" }}>
          Pelanggan yang paling sering bertransaksi dengan bisnis Anda
        </p>
      </div>

      {loading ? (
        <div style={{ textAlign: "center", padding: "80px 0", color: "#9CA3AF" }}>
          <div style={{ fontSize: 32, marginBottom: 12 }}>⏳</div>
          <p>Memuat data...</p>
        </div>
      ) : customers.length === 0 ? (
        <div style={{ background: "#fff", border: "2px dashed #E5E7EB", borderRadius: 20,
          padding: "80px 40px", textAlign: "center" }}>
          <div style={{ fontSize: 56, marginBottom: 16 }}>👥</div>
          <h2 style={{ fontSize: 20, fontWeight: 800, color: NAVY, marginBottom: 8 }}>
            Belum ada data pelanggan setia
          </h2>
          <p style={{ color: "#9CA3AF", maxWidth: 380, margin: "0 auto 24px", lineHeight: 1.6 }}>
            Pelanggan yang sudah melakukan transaksi terkonfirmasi akan muncul di sini secara otomatis.
          </p>
          <Link href="/dashboard/promotions"
            style={{ background: NAVY, color: "#fff", padding: "12px 24px", borderRadius: 12,
              textDecoration: "none", fontWeight: 800, fontSize: 14 }}>
            📢 Kirim Promosi ke Pelanggan →
          </Link>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {/* Top 3 podium */}
          {customers.length >= 3 && (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12, marginBottom: 8 }}>
              {customers.slice(0, 3).map((c, i) => {
                const bgColors = [`linear-gradient(135deg, #FFD700, #FFA500)`,
                                  `linear-gradient(135deg, #C0C0C0, #A0A0A0)`,
                                  `linear-gradient(135deg, #CD7F32, #A0522D)`];
                const displayName = c.name ?? `+${formatPhone(c.phone)}`;
                return (
                  <div key={c.id} style={{ background: bgColors[i], borderRadius: 16,
                    padding: "20px 16px", textAlign: "center", color: "white",
                    boxShadow: i === 0 ? "0 8px 24px rgba(255,215,0,0.4)" : "none" }}>
                    <div style={{ fontSize: 32, marginBottom: 8 }}>{medals[i]}</div>
                    <p style={{ margin: "0 0 4px", fontWeight: 800, fontSize: 15,
                      textShadow: "0 1px 2px rgba(0,0,0,0.2)" }}>{displayName}</p>
                    <p style={{ margin: 0, fontSize: 13, opacity: 0.85 }}>
                      {c.order_count} {countLabel}
                    </p>
                  </div>
                );
              })}
            </div>
          )}

          {/* Full list */}
          <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 20, overflow: "hidden" }}>
            <div style={{ padding: "16px 24px", borderBottom: "1px solid #E5E7EB",
              background: "#F9FAFB", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: 13, fontWeight: 700, color: "#6B7280", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                Top {customers.length} Pelanggan
              </span>
              <Link href="/dashboard/promotions"
                style={{ fontSize: 13, fontWeight: 700, color: TEAL, textDecoration: "none" }}>
                Kirim Promosi ke Mereka →
              </Link>
            </div>
            {customers.map((c, i) => {
              const displayName = c.name ?? `+${formatPhone(c.phone)}`;
              const waPhone     = formatPhone(c.phone);
              const maxCount    = customers[0]?.order_count || 1;
              const pct         = Math.round((c.order_count / maxCount) * 100);
              return (
                <div key={c.id} style={{ padding: "16px 24px",
                  borderBottom: i < customers.length - 1 ? "1px solid #F3F4F6" : "none",
                  display: "flex", alignItems: "center", gap: 16 }}>
                  <div style={{ width: 36, height: 36, borderRadius: "50%",
                    background: i < 3 ? [TEAL, NAVY, "#6B7280"][i] : "#E5E7EB",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    fontSize: i < 3 ? 16 : 14, fontWeight: 800, color: i < 3 ? "white" : "#6B7280",
                    flexShrink: 0 }}>
                    {i < 3 ? medals[i] : `${i + 1}`}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
                      <span style={{ fontWeight: 700, color: NAVY, fontSize: 14 }}>{displayName}</span>
                      <span style={{ fontSize: 13, fontWeight: 800, color: NAVY }}>
                        {c.order_count} {countLabel}
                      </span>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <div style={{ flex: 1, height: 6, background: "#F3F4F6", borderRadius: 100, overflow: "hidden" }}>
                        <div style={{ width: `${pct}%`, height: "100%",
                          background: i === 0 ? TEAL : i === 1 ? NAVY : "#9CA3AF",
                          borderRadius: 100 }} />
                      </div>
                      <a href={`https://wa.me/${waPhone}`} target="_blank" rel="noopener noreferrer"
                        style={{ fontSize: 12, color: TEAL, fontWeight: 700, textDecoration: "none",
                          whiteSpace: "nowrap", flexShrink: 0 }}>
                        💬 WA
                      </a>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* CTA */}
          <div style={{ background: `linear-gradient(135deg, ${NAVY}, ${TEAL})`, borderRadius: 20,
            padding: "24px 28px", display: "flex", alignItems: "center",
            justifyContent: "space-between", flexWrap: "wrap", gap: 16 }}>
            <div>
              <p style={{ margin: "0 0 4px", fontWeight: 800, fontSize: 16, color: "white" }}>
                🎟️ Hadiahi pelanggan setia Anda
              </p>
              <p style={{ margin: 0, fontSize: 13, color: "rgba(255,255,255,0.75)" }}>
                Kirim kupon loyalitas atau promosi eksklusif ke mereka via WhatsApp
              </p>
            </div>
            <div style={{ display: "flex", gap: 10 }}>
              <Link href="/dashboard/coupons"
                style={{ background: "white", color: NAVY, padding: "10px 18px", borderRadius: 10,
                  textDecoration: "none", fontWeight: 800, fontSize: 13 }}>
                🎟️ Buat Kupon
              </Link>
              <Link href="/dashboard/promotions"
                style={{ background: "rgba(255,255,255,0.15)", color: "white",
                  border: "2px solid rgba(255,255,255,0.3)", padding: "10px 18px",
                  borderRadius: 10, textDecoration: "none", fontWeight: 800, fontSize: 13 }}>
                📢 Kirim Promosi
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}