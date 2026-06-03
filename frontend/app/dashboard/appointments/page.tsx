"use client";
import { useEffect, useState } from "react";
import { appointmentsApi } from "@/lib/api";
import { Appointment, AppointmentStatus } from "@/types";
import toast from "react-hot-toast";

const G    = "#1B4332";
const GOLD = "#D4AF37";
const C = { border:"#E5E7EB", bg:"#F9FAFB", muted:"#6B7280", text:"#111827", white:"#FFFFFF" };

const STATUS: Record<AppointmentStatus, { label: string; color: string; bg: string; border: string }> = {
  pending:   { label: "⏳ Menunggu",     color: "#92400E", bg: "#FFFBEB", border: "#FDE68A" },
  confirmed: { label: "✅ Dikonfirmasi", color: "#065F46", bg: "#ECFDF5", border: "#6EE7B7" },
  done:      { label: "🏁 Selesai",      color: "#1E40AF", bg: "#EFF6FF", border: "#BFDBFE" },
  cancelled: { label: "❌ Dibatalkan",   color: "#991B1B", bg: "#FEF2F2", border: "#FECACA" },
};

const TABS = [
  { key:"all",       label:"Semua" },
  { key:"pending",   label:"⏳ Menunggu" },
  { key:"confirmed", label:"✅ Dikonfirmasi" },
  { key:"done",      label:"🏁 Selesai" },
];

function timeAgo(d: string): string {
  const diff = Date.now() - new Date(d).getTime();
  const m = Math.floor(diff/60000), h = Math.floor(diff/3600000), day = Math.floor(diff/86400000);
  if (m < 1) return "Baru saja";
  if (m < 60) return `${m} menit lalu`;
  if (h < 24) return `${h} jam lalu`;
  if (day === 1) return "Kemarin";
  return new Date(d).toLocaleDateString("id-ID",{ day:"2-digit", month:"short" });
}
function formatScheduled(d?: string | null): string {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("id-ID",{ weekday:"short", day:"2-digit", month:"long", hour:"2-digit", minute:"2-digit" });
}

function EmptyState() {
  return (
    <div style={{ background:C.white, borderRadius:20, border:`1px solid ${C.border}`, padding:"80px 40px", textAlign:"center" }}>
      <div style={{ fontSize:64, marginBottom:16 }}>📅</div>
      <h2 style={{ fontSize:20, fontWeight:800, color:G, marginBottom:8 }}>Siap untuk janji temu pertama Anda?</h2>
      <p style={{ color:C.muted, maxWidth:380, margin:"0 auto", lineHeight:1.6 }}>
        Saat pelanggan meminta janji temu melalui WhatsApp, akan otomatis muncul di sini.
      </p>
    </div>
  );
}

function DetailPanel({ appt, onClose, onConfirm, onDone, onCancel, acting }: {
  appt: Appointment; onClose: () => void;
  onConfirm: (id: string) => Promise<void>;
  onDone: (id: string) => Promise<void>;
  onCancel: (id: string) => Promise<void>;
  acting: string | null;
}) {
  const st = STATUS[appt.status];
  const canConfirm = appt.status === "pending";
  const canDone    = appt.status === "confirmed";
  const canCancel  = appt.status === "pending" || appt.status === "confirmed";
  const isActing   = acting === appt.id;

  return (
    <div style={{ width:370, flexShrink:0, background:C.white, border:`1px solid ${C.border}`, borderRadius:20, boxShadow:"0 8px 32px rgba(0,0,0,0.08)", position:"sticky", top:20, maxHeight:"calc(100vh - 40px)", display:"flex", flexDirection:"column", overflow:"hidden" }}>
      {/* Header */}
      <div style={{ padding:"18px 22px", borderBottom:`1px solid ${C.border}`, background:"#FFFCF5", flexShrink:0, display:"flex", justifyContent:"space-between", alignItems:"center" }}>
        <div>
          <p style={{ fontSize:11, color:C.muted, fontWeight:700, textTransform:"uppercase", letterSpacing:1 }}>Janji Temu</p>
          <h3 style={{ fontSize:17, fontWeight:900, color:G, marginTop:2 }}>{appt.service_name}</h3>
        </div>
        <button onClick={onClose} style={{ background:C.border, border:"none", borderRadius:"50%", width:30, height:30, cursor:"pointer", fontSize:14, display:"flex", alignItems:"center", justifyContent:"center", color:C.muted }}>✕</button>
      </div>

      <div style={{ padding:22, overflowY:"auto", flex:1, display:"flex", flexDirection:"column", gap:18 }}>
        {/* Status badge */}
        <span style={{ display:"inline-block", padding:"6px 16px", borderRadius:100, fontSize:13, fontWeight:700, color:st.color, background:st.bg, border:`1px solid ${st.border}`, alignSelf:"flex-start" }}>
          {st.label}
        </span>

        {/* Customer */}
        <div style={{ background:C.bg, borderRadius:14, padding:16 }}>
          <p style={{ fontSize:11, fontWeight:700, color:C.muted, textTransform:"uppercase", letterSpacing:1, marginBottom:10 }}>Pelanggan</p>
          <div style={{ display:"flex", flexDirection:"column", gap:7 }}>
            {appt.customer_name && (
              <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                <span>👤</span>
                <span style={{ fontSize:14, fontWeight:700, color:G }}>{appt.customer_name}</span>
              </div>
            )}
            {appt.customer_phone && (
              <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                <span>📞</span>
                <a href={`https://wa.me/${appt.customer_phone.replace(/[^0-9]/g,"")}`} target="_blank" rel="noopener noreferrer"
                  style={{ fontSize:14, color:GOLD, fontWeight:700, textDecoration:"none" }}>
                  {appt.customer_phone}
                </a>
              </div>
            )}
            {!appt.customer_name && !appt.customer_phone && (
              <p style={{ fontSize:13, color:C.muted, fontStyle:"italic" }}>Data tidak tersedia</p>
            )}
          </div>
        </div>

        {/* Details */}
        <div style={{ background:C.bg, borderRadius:14, padding:16 }}>
          <p style={{ fontSize:11, fontWeight:700, color:C.muted, textTransform:"uppercase", letterSpacing:1, marginBottom:10 }}>Detail</p>
          <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
            <div style={{ display:"flex", gap:8 }}>
              <span>🛠️</span>
              <span style={{ fontSize:14, fontWeight:700, color:G }}>{appt.service_name}</span>
            </div>
            <div style={{ display:"flex", gap:8 }}>
              <span>📅</span>
              <span style={{ fontSize:14, color:C.text }}>{formatScheduled(appt.scheduled_at)}</span>
            </div>
            {appt.duration_minutes && (
              <div style={{ display:"flex", gap:8 }}>
                <span>⏱️</span>
                <span style={{ fontSize:14, color:C.text }}>{appt.duration_minutes} menit</span>
              </div>
            )}
            {appt.price && (
              <div style={{ display:"flex", gap:8 }}>
                <span>💰</span>
                <span style={{ fontSize:14, fontWeight:700, color:G }}>{appt.price}</span>
              </div>
            )}
            {appt.notes && (
              <div style={{ display:"flex", gap:8, alignItems:"flex-start" }}>
                <span>📝</span>
                <span style={{ fontSize:13, color:C.muted, lineHeight:1.5 }}>{appt.notes}</span>
              </div>
            )}
          </div>
        </div>

        {/* Confirm button */}
        {canConfirm && (
          <div style={{ background:"#F0FDF4", border:"1px solid #BBF7D0", borderRadius:14, padding:16 }}>
            <p style={{ fontSize:13, color:"#065F46", marginBottom:12, fontWeight:600, lineHeight:1.5 }}>
              📲 Pelanggan akan menerima pesan konfirmasi WhatsApp.
            </p>
            <button onClick={() => onConfirm(appt.id)} disabled={isActing}
              style={{ width:"100%", padding:14, borderRadius:12, background:isActing?"#9CA3AF":G, color:"white", border:"none", fontWeight:900, fontSize:15, cursor:isActing?"not-allowed":"pointer", boxShadow:isActing?"none":"0 4px 14px rgba(27,67,50,.25)", transition:"all 0.2s" }}>
              {isActing ? "Memproses…" : "✅ Konfirmasi Janji Temu"}
            </button>
          </div>
        )}

        {canDone && (
          <button onClick={() => onDone(appt.id)} disabled={isActing}
            style={{ width:"100%", padding:14, borderRadius:12, background:isActing?"#9CA3AF":"#1E40AF", color:"white", border:"none", fontWeight:900, fontSize:14, cursor:isActing?"not-allowed":"pointer" }}>
            {isActing ? "Memproses…" : "🏁 Tandai Selesai"}
          </button>
        )}

        {canCancel && (
          <button onClick={() => onCancel(appt.id)} disabled={isActing}
            style={{ width:"100%", padding:12, borderRadius:12, background:C.white, color:"#991B1B", border:"2px solid #FECACA", fontWeight:700, fontSize:14, cursor:isActing?"not-allowed":"pointer" }}>
            {isActing ? "Memproses…" : "❌ Batalkan"}
          </button>
        )}

        <p style={{ fontSize:12, color:C.muted, textAlign:"center" }}>
          Diterima {new Date(appt.created_at).toLocaleDateString("id-ID",{ day:"2-digit", month:"long", hour:"2-digit", minute:"2-digit" })}
        </p>
      </div>
    </div>
  );
}

export default function AppointmentsPage() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading]   = useState(true);
  const [selected, setSelected] = useState<Appointment | null>(null);
  const [filter, setFilter]     = useState("all");
  const [acting, setActing]     = useState<string | null>(null);
  const [search, setSearch]     = useState("");

  useEffect(() => {
    appointmentsApi.list()
      .then(res => setAppointments(res.data))
      .catch(() => toast.error("Tidak dapat memuat janji temu."))
      .finally(() => setLoading(false));
  }, []);

  const handleConfirm = async (id: string) => {
    setActing(id);
    try {
      const res = await appointmentsApi.confirm(id);
      toast.success("✅ Dikonfirmasi! WhatsApp dikirim.");
      setAppointments(prev => prev.map(a => a.id===id?res.data:a));
      setSelected(res.data);
    } catch { toast.error("Gagal mengkonfirmasi."); }
    finally { setActing(null); }
  };

  const handleDone = async (id: string) => {
    setActing(id);
    try {
      const res = await appointmentsApi.markDone(id);
      toast.success("🏁 Selesai!");
      setAppointments(prev => prev.map(a => a.id===id?res.data:a));
      setSelected(res.data);
    } catch { toast.error("Terjadi kesalahan."); }
    finally { setActing(null); }
  };

  const handleCancel = async (id: string) => {
    if (!confirm("Batalkan janji temu ini?")) return;
    setActing(id);
    try {
      const res = await appointmentsApi.cancel(id);
      toast.success("❌ Dibatalkan.");
      setAppointments(prev => prev.map(a => a.id===id?res.data:a));
      setSelected(res.data);
    } catch { toast.error("Terjadi kesalahan."); }
    finally { setActing(null); }
  };

  const pendingCount = appointments.filter(a => a.status==="pending").length;
  const q = search.trim().toLowerCase();
  const searched = appointments.filter(a =>
    !q || (a.customer_name||"").toLowerCase().includes(q) ||
    (a.customer_phone||"").toLowerCase().includes(q) ||
    a.service_name.toLowerCase().includes(q)
  );
  const filtered = filter==="all" ? searched : searched.filter(a => a.status===filter);

  const tabCounts: Record<string,number> = {
    all:       searched.length,
    pending:   appointments.filter(a=>a.status==="pending").length,
    confirmed: appointments.filter(a=>a.status==="confirmed").length,
    done:      appointments.filter(a=>a.status==="done").length,
  };

  return (
    <div style={{ maxWidth:1280, margin:"0 auto", padding:"24px 20px" }}>
      <style>{`
        .appt-row{transition:background 0.15s;cursor:pointer;}
        .appt-row:hover{background:#FFFCF5!important;}
        .appt-row.sel{background:#FFFCF5!important;}
        .ftab{padding:8px 16px;border-radius:100px;border:1px solid #E5E7EB;background:white;cursor:pointer;font-size:13px;font-weight:600;color:#6B7280;transition:all 0.2s;}
        .ftab:hover{border-color:${GOLD};color:${GOLD};}
        .ftab.on{background:${G};color:white;border-color:${G};}
      `}</style>

      {/* Header */}
      <div style={{ marginBottom:24 }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-end", flexWrap:"wrap", gap:12 }}>
          <div>
            <h1 style={{ fontSize:28, fontWeight:900, color:G, marginBottom:4 }}>📅 Janji Temu</h1>
            <p style={{ color:C.muted, fontSize:14 }}>Kelola permintaan dari pelanggan Anda.</p>
          </div>
          <div style={{ display:"flex", gap:10, flexWrap:"wrap", alignItems:"center" }}>
            {/* Search */}
            <div style={{ display:"flex", alignItems:"center", gap:8, background:C.white, border:`1px solid ${C.border}`, borderRadius:10, padding:"8px 14px" }}>
              <span style={{ fontSize:14 }}>🔍</span>
              <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Cari nama, telepon..."
                style={{ border:"none", outline:"none", fontSize:13, background:"transparent", width:160 }} />
            </div>
            {pendingCount > 0 && (
              <div style={{ background:"#FFFBEB", border:"1px solid #FDE68A", borderRadius:12, padding:"10px 16px" }}>
                <span style={{ fontSize:13, color:"#92400E", fontWeight:700 }}>⏳ {pendingCount} perlu dikonfirmasi</span>
              </div>
            )}
          </div>
        </div>

        <div style={{ display:"flex", gap:8, marginTop:18, flexWrap:"wrap" }}>
          {TABS.map(tab => (
            <button key={tab.key} className={`ftab${filter===tab.key?" on":""}`} onClick={() => setFilter(tab.key)}>
              {tab.label}
              {tabCounts[tab.key] > 0 && (
                <span style={{ marginLeft:6, borderRadius:100, padding:"1px 7px", fontSize:11, fontWeight:800, background:filter===tab.key?"rgba(255,255,255,0.25)":"#F3F4F6", color:filter===tab.key?"white":"#6B7280" }}>
                  {tabCounts[tab.key]}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div style={{ textAlign:"center", padding:"100px 0", color:C.muted }}><div style={{ fontSize:32, marginBottom:12 }}>⏳</div>Memuat...</div>
      ) : appointments.length === 0 ? <EmptyState /> : (
        <div style={{ display:"flex", gap:24, alignItems:"flex-start" }}>
          {/* Table */}
          <div style={{ flex:1, minWidth:0 }}>
            <div style={{ background:C.white, borderRadius:20, border:`1px solid ${C.border}`, overflow:"hidden" }}>
              {filtered.length === 0 ? (
                <div style={{ padding:"60px 40px", textAlign:"center", color:C.muted }}>Tidak ada janji temu dalam kategori ini.</div>
              ) : (
                <table style={{ width:"100%", borderCollapse:"collapse" }}>
                  <thead>
                    <tr style={{ background:C.bg, borderBottom:`1px solid ${C.border}` }}>
                      {["Layanan","Pelanggan","Tanggal Diminta","Harga","Status","Diterima"].map(h => (
                        <th key={h} style={{ padding:"13px 18px", textAlign:"left", fontSize:11, color:C.muted, fontWeight:700, textTransform:"uppercase", letterSpacing:0.5 }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map(a => {
                      const st = STATUS[a.status];
                      const isSel = selected?.id === a.id;
                      return (
                        <tr key={a.id} className={`appt-row${isSel?" sel":""}`} onClick={() => setSelected(isSel?null:a)} style={{ borderBottom:`1px solid ${C.border}` }}>
                          <td style={{ padding:"15px 18px" }}>
                            <p style={{ fontWeight:800, color:G, fontSize:14 }}>{a.service_name}</p>
                          </td>
                          <td style={{ padding:"15px 18px" }}>
                            {a.customer_name ? (
                              <div>
                                <p style={{ fontWeight:700, color:C.text, fontSize:14 }}>{a.customer_name}</p>
                                {a.customer_phone && <p style={{ color:GOLD, fontSize:12, marginTop:2, fontWeight:600 }}>{a.customer_phone}</p>}
                              </div>
                            ) : <span style={{ color:C.muted, fontStyle:"italic", fontSize:13 }}>—</span>}
                          </td>
                          <td style={{ padding:"15px 18px" }}>
                            <p style={{ fontSize:13, color:C.text }}>{formatScheduled(a.scheduled_at)}</p>
                          </td>
                          <td style={{ padding:"15px 18px" }}>
                            <p style={{ fontWeight:700, color:a.price?G:C.muted, fontSize:14 }}>{a.price||"—"}</p>
                          </td>
                          <td style={{ padding:"15px 18px" }}>
                            <span style={{ display:"inline-block", padding:"4px 12px", borderRadius:100, fontSize:11, fontWeight:700, color:st.color, background:st.bg, border:`1px solid ${st.border}` }}>
                              {st.label}
                            </span>
                          </td>
                          <td style={{ padding:"15px 18px", color:C.muted, fontSize:13 }}>{timeAgo(a.created_at)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>

          {selected && (
            <DetailPanel appt={selected} onClose={() => setSelected(null)}
              onConfirm={handleConfirm} onDone={handleDone} onCancel={handleCancel} acting={acting} />
          )}
        </div>
      )}
    </div>
  );
}