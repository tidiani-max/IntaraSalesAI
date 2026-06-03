"use client";
import { useState, useRef, useEffect } from "react";

// Intara colors: Navy #1B2A6B | Teal #2A9D8F

export default function Chatbot() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    { role: 'assistant', content: 'Halo! Saya asisten Intara Sales AI. Ada yang bisa saya bantu untuk mengubah WhatsApp Anda menjadi mesin penjualan otomatis?' }
  ]);
  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, isOpen]);

  const getAiResponse = (text: string) => {
    const query = text.toLowerCase().trim();

    if (query.includes("apa") && (query.includes("intara") || query.includes("aplikasi") || query.includes("ini"))) {
      return "Intara Sales AI adalah platform SaaS yang mengubah WhatsApp Anda menjadi toko otomatis. AI kami mengelola penjualan 24 jam sehari — menjawab pertanyaan, mengkonfirmasi pesanan, dan memverifikasi pembayaran.";
    }
    if (query === "halo" || query === "hai" || query === "hello" || query === "hi" || query === "apa kabar") {
      return "Halo! Saya siap membantu Anda. Ingin tahu cara mendaftar, menghubungkan WhatsApp, atau mengatur katalog produk?";
    }
    if (query.includes("terima kasih") || query === "ok" || query === "oke" || query === "siap") {
      return "Sama-sama! Saya selalu siap membantu jika ada pertanyaan lain seputar Intara Sales AI.";
    }
    if (query.includes("daftar") || query.includes("buat akun") || query.includes("registrasi")) {
      return "Klik tombol 'Mulai Gratis' di atas. Isi nama bisnis, kata sandi, dan nomor WhatsApp Anda. Anda akan menerima kode verifikasi via WhatsApp — masukkan, dan akun Anda siap!";
    }
    if (query.includes("harga") || query.includes("biaya") || query.includes("gratis") || query.includes("bayar")) {
      return "Intara Sales AI 100% gratis untuk memulai! Daftar sekarang tanpa biaya apapun dan mulai otomatisasi penjualan Anda.";
    }
    if (query.includes("whatsapp") || query.includes("hubungkan") || query.includes("qr") || query.includes("scan")) {
      return "Di dasbor, buka menu Pengaturan → Hubungkan WhatsApp. Scan kode QR dengan ponsel Anda menggunakan menu 'Perangkat Tertaut' di WhatsApp. Selesai!";
    }
    if (query.includes("produk") || query.includes("katalog") || query.includes("stok")) {
      return "Di dasbor, buka menu Produk. Tambahkan nama, harga, foto, dan stok produk Anda. AI akan otomatis mempresentasikan produk ini ke pelanggan via WhatsApp.";
    }
    if (query.includes("pesanan") || query.includes("order") || query.includes("beli")) {
      return "Semua pesanan pelanggan masuk ke menu Pesanan di dasbor Anda secara real-time. Anda bisa konfirmasi, pantau pembayaran, dan update status pengiriman dari satu tempat.";
    }
    if (query.includes("pembayaran") || query.includes("bayar") || query.includes("gopay") || query.includes("ovo") || query.includes("dana")) {
      return "Intara Sales AI mendukung GoPay, OVO, Dana, transfer bank, dan bayar di tempat (COD). Pelanggan tinggal kirim bukti transfer, dan AI memverifikasi otomatis!";
    }
    if (query.includes("promosi") || query.includes("diskon") || query.includes("broadcast")) {
      return "Di menu Promosi, buat pesan promosi dan pilih pelanggan yang ingin Anda kirimi. AI mengirim broadcast WhatsApp otomatis pada waktu yang Anda tentukan.";
    }

    return "Saya bisa membantu soal: cara daftar, menghubungkan WhatsApp, mengatur produk, atau fitur-fitur Intara Sales AI lainnya. Apa yang ingin Anda ketahui?";
  };

  const handleSend = () => {
    if (!input.trim()) return;
    const userMsg = { role: 'user', content: input };
    setMessages(prev => [...prev, userMsg]);
    setInput("");
    setTimeout(() => {
      const response = getAiResponse(userMsg.content);
      setMessages(prev => [...prev, { role: 'assistant', content: response }]);
    }, 500);
  };

  return (
    <div style={{ position: 'fixed', bottom: '20px', right: '20px', zIndex: 99999, fontFamily: 'inherit' }}>
      {isOpen && (
        <div style={{
          width: '340px', height: '480px', backgroundColor: 'white', borderRadius: '20px',
          display: 'flex', flexDirection: 'column', boxShadow: '0 20px 40px rgba(0,0,0,0.2)',
          overflow: 'hidden', border: '1px solid #eee', marginBottom: '15px'
        }}>
          {/* Header — Intara navy */}
          <div style={{ background: 'linear-gradient(135deg, #1B2A6B, #2A9D8F)', padding: '15px', color: 'white', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div style={{ width: '32px', height: '32px', background: 'rgba(255,255,255,0.2)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', color: 'white', fontSize: '14px' }}>I</div>
              <div>
                <span style={{ fontWeight: '700', fontSize: '14px', display: 'block' }}>Asisten Intara AI</span>
                <span style={{ fontSize: '11px', opacity: 0.8 }}>Selalu siap membantu</span>
              </div>
            </div>
            <button onClick={() => setIsOpen(false)} style={{ background: 'none', border: 'none', color: 'white', cursor: 'pointer', fontSize: '18px' }}>✕</button>
          </div>

          {/* Chat area */}
          <div ref={scrollRef} style={{ flex: 1, padding: '15px', overflowY: 'auto', backgroundColor: '#fdfdfd', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {messages.map((m, i) => (
              <div key={i} style={{ alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start', maxWidth: '85%' }}>
                <div style={{
                  padding: '10px 14px', fontSize: '13px', lineHeight: '1.5',
                  backgroundColor: m.role === 'user' ? '#1B2A6B' : '#f0f0f0',
                  color: m.role === 'user' ? 'white' : '#1B2A6B',
                  borderRadius: m.role === 'user' ? '15px 15px 0 15px' : '0 15px 15px 15px'
                }}>
                  {m.content}
                </div>
              </div>
            ))}
          </div>

          {/* Input */}
          <div style={{ padding: '12px', borderTop: '1px solid #eee', display: 'flex', gap: '8px' }}>
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              placeholder="Tanya sesuatu…"
              style={{ flex: 1, padding: '10px', borderRadius: '10px', border: '1px solid #ddd', outline: 'none', fontSize: '13px' }}
            />
            <button onClick={handleSend} style={{ background: 'linear-gradient(135deg, #1B2A6B, #2A9D8F)', color: 'white', border: 'none', padding: '0 15px', borderRadius: '10px', cursor: 'pointer', fontWeight: 'bold' }}>
              Kirim
            </button>
          </div>
        </div>
      )}

      {/* Toggle button — teal */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        style={{
          width: '60px', height: '60px', borderRadius: '50%',
          background: isOpen ? '#1B2A6B' : 'linear-gradient(135deg, #1B2A6B, #2A9D8F)',
          border: 'none', color: 'white', fontSize: '24px', cursor: 'pointer',
          boxShadow: '0 4px 15px rgba(27,42,107,0.35)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', transition: '0.3s'
        }}
      >
        {isOpen ? '✕' : '💬'}
      </button>
    </div>
  );
}