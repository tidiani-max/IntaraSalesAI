"use client";
import React from "react";
import Chatbot from "@/components/Chatbot";

export default function Page() {
  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@600;700;800&family=DM+Sans:wght@400;500;600;700&display=swap');

        :root {
          --navy:        #1B2A6B;
          --navy-dark:   #111C4E;
          --navy-mid:    #243580;
          --teal:        #2A9D8F;
          --teal-light:  #3AB5A6;
          --teal-pale:   #E0F5F3;
          --white:       #ffffff;
          --off-white:   #f9f7f2;
          --cream:       #f3f0f8;
          --text-dark:   #111827;
          --text-muted:  #556B7E;
          --border:      #ddd8cb;
        }

        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: 'DM Sans', sans-serif; background: var(--white); color: var(--text-dark); overflow-x: hidden; }

        /* ─── NAV ─── */
        nav {
          display: flex; align-items: center; justify-content: space-between;
          padding: 16px 64px; background: var(--white);
          border-bottom: 1px solid var(--border);
          position: sticky; top: 0; z-index: 100;
        }
        .logo-area { display: flex; align-items: center; gap: 10px; }
        .logo-text { font-family: 'Cormorant Garamond', serif; font-size: 1.7rem; font-weight: 800; color: var(--navy); letter-spacing: -0.5px; }
        .logo-text span { color: var(--teal); }
        nav ul { list-style: none; display: flex; gap: 36px; align-items: center; }
        nav ul li a { text-decoration: none; color: var(--text-muted); font-weight: 500; font-size: 0.92rem; transition: color 0.2s; }
        nav ul li a:hover { color: var(--navy); }
        .nav-cta { background: var(--navy) !important; color: var(--white) !important; padding: 10px 24px; border-radius: 8px; font-weight: 700 !important; transition: background 0.2s !important; }
        .nav-cta:hover { background: var(--teal) !important; color: var(--white) !important; }

        /* ─── HERO ─── */
        .hero-section { background: var(--off-white); padding: 72px 64px 64px; }
        .hero-inner { max-width: 1280px; margin: 0 auto; display: grid; grid-template-columns: 1fr 1fr; gap: 64px; align-items: center; }
        .hero-badge { display: inline-flex; align-items: center; gap: 8px; background: var(--teal-pale); color: var(--navy-dark); font-size: 0.72rem; font-weight: 700; padding: 5px 14px; border-radius: 20px; margin-bottom: 20px; letter-spacing: 0.06em; text-transform: uppercase; border: 1px solid var(--teal); }
        .hero h1 { font-family: 'Cormorant Garamond', serif; font-size: 3.4rem; font-weight: 700; color: var(--navy-dark); line-height: 1.1; margin-bottom: 20px; letter-spacing: -0.5px; }
        .hero h1 em { font-style: italic; color: var(--teal); }
        .hero-desc { font-size: 1.05rem; color: var(--text-muted); line-height: 1.75; margin-bottom: 32px; max-width: 480px; }
        .hero-actions { display: flex; align-items: center; gap: 16px; margin-bottom: 40px; flex-wrap: wrap; }
        .btn-primary { display: inline-block; background: var(--navy); color: var(--white); font-weight: 700; font-size: 0.95rem; padding: 15px 32px; border-radius: 10px; text-decoration: none; box-shadow: 0 4px 16px rgba(27,42,107,0.25); transition: transform 0.2s, box-shadow 0.2s; }
        .btn-primary:hover { transform: translateY(-2px); box-shadow: 0 8px 24px rgba(27,42,107,0.3); }
        .btn-secondary { display: inline-flex; align-items: center; gap: 8px; color: var(--navy); font-weight: 600; font-size: 0.92rem; text-decoration: none; border-bottom: 2px solid var(--teal); padding-bottom: 2px; transition: color 0.2s; }
        .btn-secondary:hover { color: var(--teal); }
        .hero-stats { display: flex; gap: 32px; flex-wrap: wrap; }
        .stat-item { display: flex; flex-direction: column; gap: 2px; }
        .stat-number { font-family: 'Cormorant Garamond', serif; font-size: 2rem; font-weight: 700; color: var(--navy-dark); line-height: 1; }
        .stat-label { font-size: 0.78rem; color: var(--text-muted); font-weight: 500; text-transform: uppercase; letter-spacing: 0.05em; }

        .hero-visual { position: relative; }
        .hero-img-wrap { position: relative; border-radius: 20px; overflow: hidden; box-shadow: 0 24px 64px rgba(17,28,78,0.18); }
        .hero-main-img { width: 100%; display: block; border-radius: 20px; object-fit: cover; max-height: 580px; }
        .hero-bubble { position: absolute; bottom: -18px; left: -24px; background: var(--white); border-radius: 14px; padding: 14px 18px; box-shadow: 0 8px 32px rgba(0,0,0,0.12); display: flex; align-items: center; gap: 12px; max-width: 280px; border-left: 4px solid var(--teal); }
        .bubble-avatar { width: 42px; height: 42px; border-radius: 50%; background: var(--navy); display: flex; align-items: center; justify-content: center; font-weight: 800; font-size: 1.1rem; color: white; flex-shrink: 0; border: 2px solid var(--teal); }
        .bubble-text { font-size: 0.78rem; color: var(--text-muted); line-height: 1.45; }
        .bubble-name { font-weight: 700; font-size: 0.8rem; color: var(--navy-dark); margin-top: 4px; }

        /* ─── SECTIONS ─── */
        .section-label { display: inline-block; font-size: 0.7rem; font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase; color: var(--teal); margin-bottom: 10px; }
        .section-title { font-family: 'Cormorant Garamond', serif; font-size: 2.4rem; font-weight: 700; color: var(--navy-dark); line-height: 1.15; margin-bottom: 16px; }
        .section-sub { font-size: 1rem; color: var(--text-muted); line-height: 1.7; max-width: 560px; margin-bottom: 56px; }

        /* ─── INCLUSION ─── */
        .inclusion-section { padding: 88px 64px; background: var(--navy-dark); color: var(--white); }
        .inclusion-inner { max-width: 860px; margin: 0 auto; text-align: center; }
        .inclusion-section .section-label { color: var(--teal); display: block; margin-bottom: 12px; }
        .inclusion-section .section-title { color: var(--white); margin-bottom: 20px; }
        .inclusion-desc { font-size: 1.05rem; color: rgba(255,255,255,0.72); line-height: 1.8; margin-bottom: 40px; max-width: 640px; margin-left: auto; margin-right: auto; }
        .lang-row { display: flex; justify-content: center; gap: 20px; flex-wrap: wrap; }
        .lang-card { background: rgba(255,255,255,0.07); border: 1px solid rgba(255,255,255,0.15); border-radius: 14px; padding: 24px 32px; min-width: 200px; text-align: center; }
        .lang-card-flag { font-size: 2rem; margin-bottom: 8px; display: block; }
        .lang-card-name { font-weight: 700; font-size: 1rem; color: var(--teal); margin-bottom: 6px; }
        .lang-card-phonetic { font-size: 0.82rem; color: rgba(255,255,255,0.55); font-style: italic; line-height: 1.5; }

        /* ─── HOW IT WORKS ─── */
        .how-section { padding: 88px 64px; background: var(--cream); }
        .how-inner { max-width: 1000px; margin: 0 auto; text-align: center; }
        .how-inner .section-sub { margin: 0 auto 56px; }
        .steps { display: grid; grid-template-columns: repeat(3, 1fr); gap: 0; position: relative; }
        .steps::before { content: ''; position: absolute; top: 44px; left: calc(16.6% + 20px); right: calc(16.6% + 20px); height: 2px; background: var(--teal); z-index: 0; }
        .step { display: flex; flex-direction: column; align-items: center; gap: 18px; padding: 0 24px; position: relative; z-index: 1; }
        .step-num { width: 88px; height: 88px; border-radius: 50%; background: var(--white); border: 2px solid var(--teal); display: flex; align-items: center; justify-content: center; font-family: 'Cormorant Garamond', serif; font-size: 1.8rem; font-weight: 700; color: var(--navy-dark); box-shadow: 0 4px 16px rgba(0,0,0,0.08); }
        .step-title { font-weight: 700; font-size: 1rem; color: var(--navy-dark); line-height: 1.35; }
        .step-desc { font-size: 0.86rem; color: var(--text-muted); line-height: 1.6; }

        /* ─── FEATURES ─── */
        .features-section { padding: 88px 64px; background: var(--white); }
        .features-inner { max-width: 1200px; margin: 0 auto; }
        .features-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 24px; }
        .feature-card { border: 1.5px solid var(--border); border-radius: 16px; padding: 32px 26px; background: var(--white); transition: box-shadow 0.25s, transform 0.25s, border-color 0.25s; position: relative; overflow: hidden; }
        .feature-card::before { content: ''; position: absolute; top: 0; left: 0; right: 0; height: 3px; background: var(--teal); transform: scaleX(0); transition: transform 0.25s; }
        .feature-card:hover { box-shadow: 0 12px 36px rgba(0,0,0,0.09); transform: translateY(-4px); border-color: var(--teal); }
        .feature-card:hover::before { transform: scaleX(1); }
        .feature-icon { font-size: 2.2rem; margin-bottom: 16px; display: block; }
        .feature-card h3 { font-weight: 700; font-size: 1rem; color: var(--navy-dark); margin-bottom: 10px; line-height: 1.35; }
        .feature-card p { font-size: 0.86rem; color: var(--text-muted); line-height: 1.65; }

        /* ─── TESTIMONIALS ─── */
        .testimonials-section { padding: 88px 64px; background: var(--off-white); }
        .testimonials-inner { max-width: 1100px; margin: 0 auto; }
        .testimonials-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 24px; }
        .tcard { background: var(--white); border-radius: 16px; padding: 30px 26px; border-top: 3px solid var(--teal); box-shadow: 0 2px 16px rgba(0,0,0,0.06); transition: transform 0.2s; }
        .tcard:hover { transform: translateY(-4px); }
        .tcard-stars { color: var(--teal); font-size: 0.9rem; margin-bottom: 14px; letter-spacing: 2px; }
        .tcard-quote { font-size: 0.9rem; color: var(--text-dark); line-height: 1.75; margin-bottom: 20px; font-style: italic; }
        .tcard-author { display: flex; align-items: center; gap: 12px; }
        .tcard-avatar { width: 44px; height: 44px; border-radius: 50%; background: var(--navy); display: flex; align-items: center; justify-content: center; font-weight: 800; font-size: 1rem; color: var(--white); flex-shrink: 0; border: 2px solid var(--teal); }
        .tcard-name { font-weight: 700; font-size: 0.88rem; color: var(--navy-dark); }
        .tcard-role { font-size: 0.76rem; color: var(--text-muted); margin-top: 2px; }

        /* ─── TECH ─── */
        .tech-strip { background: var(--cream); padding: 48px 64px; border-top: 1px solid var(--border); border-bottom: 1px solid var(--border); }
        .tech-strip-inner { max-width: 1000px; margin: 0 auto; text-align: center; }
        .tech-strip p { font-size: 0.82rem; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.1em; font-weight: 600; margin-bottom: 24px; }
        .tech-logos { display: flex; justify-content: center; gap: 32px; flex-wrap: wrap; align-items: center; }
        .tech-pill { background: var(--white); border: 1.5px solid var(--border); border-radius: 50px; padding: 8px 20px; font-size: 0.82rem; font-weight: 700; color: var(--navy-dark); display: flex; align-items: center; gap: 6px; }

        /* ─── CTA ─── */
        .cta-section { background: linear-gradient(135deg, var(--navy-dark) 0%, var(--navy-mid) 60%, var(--navy-dark) 100%); padding: 96px 64px; text-align: center; color: var(--white); position: relative; overflow: hidden; }
        .cta-section::before { content: ''; position: absolute; top: -120px; right: -120px; width: 400px; height: 400px; border-radius: 50%; background: rgba(42,157,143,0.08); }
        .cta-section::after  { content: ''; position: absolute; bottom: -80px; left: -80px; width: 320px; height: 320px; border-radius: 50%; background: rgba(42,157,143,0.06); }
        .cta-section .section-label { color: var(--teal); display: block; margin-bottom: 12px; }
        .cta-section h2 { font-family: 'Cormorant Garamond', serif; font-size: 3rem; font-weight: 700; margin-bottom: 18px; line-height: 1.15; }
        .cta-section p { font-size: 1.05rem; opacity: 0.75; max-width: 520px; margin: 0 auto 40px; line-height: 1.75; }
        .cta-actions { display: flex; gap: 16px; justify-content: center; flex-wrap: wrap; }
        .btn-teal { display: inline-block; background: var(--teal); color: var(--white); font-weight: 700; font-size: 1rem; padding: 16px 40px; border-radius: 10px; text-decoration: none; box-shadow: 0 6px 24px rgba(42,157,143,0.35); transition: transform 0.2s, box-shadow 0.2s; }
        .btn-teal:hover { transform: translateY(-3px); box-shadow: 0 12px 36px rgba(42,157,143,0.45); }
        .btn-outline-white { display: inline-block; background: transparent; color: var(--white); font-weight: 600; font-size: 1rem; padding: 15px 36px; border-radius: 10px; text-decoration: none; border: 2px solid rgba(255,255,255,0.4); transition: border-color 0.2s, background 0.2s; }
        .btn-outline-white:hover { border-color: rgba(255,255,255,0.7); background: rgba(255,255,255,0.07); }

        /* ─── FOOTER ─── */
        footer { background: var(--navy-dark); color: rgba(255,255,255,0.55); padding: 40px 64px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 16px; }
        .footer-logo { font-family: 'Cormorant Garamond', serif; font-size: 1.3rem; font-weight: 700; color: white; }
        .footer-logo span { color: var(--teal); }
        footer p { font-size: 0.82rem; }
        .footer-links { display: flex; gap: 24px; }
        .footer-links a { color: rgba(255,255,255,0.55); text-decoration: none; font-size: 0.82rem; transition: color 0.2s; }
        .footer-links a:hover { color: var(--teal); }

        html { scroll-behavior: smooth; }

        @media (max-width: 960px) {
          nav { padding: 16px 24px; }
          nav ul { display: none; }
          .hero-inner { grid-template-columns: 1fr; gap: 40px; padding: 0; }
          .hero-section, .inclusion-section, .how-section, .features-section, .testimonials-section, .tech-strip, .cta-section { padding: 56px 24px; }
          .steps { grid-template-columns: 1fr; }
          .steps::before { display: none; }
          .features-grid, .testimonials-grid { grid-template-columns: 1fr; }
          footer { flex-direction: column; text-align: center; padding: 32px 24px; }
          .hero h1 { font-size: 2.4rem; }
          .cta-section h2 { font-size: 2.2rem; }
          .hero-bubble { position: relative; bottom: auto; left: auto; margin-top: 20px; }
        }
      `}</style>

      {/* NAV */}
      <nav>
        <div className="logo-area">
          <div style={{ width: 42, height: 42, borderRadius: 10, background: "linear-gradient(135deg, #1B2A6B, #2A9D8F)", display: "flex", alignItems: "center", justifyContent: "center", color: "white", fontWeight: 900, fontSize: 18 }}>I</div>
          <span className="logo-text">Intara Sales<span> AI</span></span>
        </div>
        <ul>
          <li><a href="#beranda">Beranda</a></li>
          <li><a href="#fitur">Fitur</a></li>
          <li><a href="#cara-kerja">Cara Kerja</a></li>
          <li><a href="#testimoni">Tentang</a></li>
          <li><a href="/login" className="nav-cta">Mulai Gratis</a></li>
        </ul>
      </nav>

      {/* HERO */}
      <section id="beranda" className="hero-section">
        <div className="hero-inner">
          <div className="hero">
            <div className="hero-badge">🇮🇩 Dirancang untuk pebisnis Indonesia</div>
            <h1>Bisnis Anda buka <em>24 jam</em>,<br/>tanpa usaha ekstra</h1>
            <p className="hero-desc">
              Intara Sales AI mengubah WhatsApp Anda menjadi asisten penjualan cerdas.
              Balas pelanggan, konfirmasi pesanan, kelola pembayaran, dan kirim promosi —
              bahkan saat Anda tidur.
            </p>
            <div className="hero-actions">
              <a href="/login" className="btn-primary">Buat Asisten AI Saya →</a>
              <a href="#" className="btn-secondary">📹 Lihat Demo</a>
            </div>
            <div className="hero-stats">
              <div className="stat-item"><div className="stat-number">24/7</div><div className="stat-label">Tersedia</div></div>
              <div className="stat-item"><div className="stat-number">-70%</div><div className="stat-label">Pesan Terlewat</div></div>
              <div className="stat-item"><div className="stat-number">+3×</div><div className="stat-label">Pesanan Terkonfirmasi</div></div>
            </div>
          </div>
          <div className="hero-visual">
            <div className="hero-img-wrap">
              <img className="hero-main-img" src="/hero.png" alt="Pebisnis menggunakan Intara Sales AI via WhatsApp" />
            </div>
            <div className="hero-bubble">
              <div className="bubble-avatar">A</div>
              <div>
                <div className="bubble-text">«Setiap pagi saya bangun sudah ada pesanan yang terkonfirmasi. Intara AI tidak pernah tidur.»</div>
                <div className="bubble-name">Andi S., Jakarta</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* LANGUAGE INCLUSION */}
      <section className="inclusion-section">
        <div className="inclusion-inner">
          <span className="section-label">Inklusif & Mudah Digunakan</span>
          <h2 className="section-title">Intara Sales AI bicara bahasa Anda</h2>
          <p className="inclusion-desc">
            Intara Sales AI dirancang untuk memahami dan merespons dalam <strong style={{color:"white"}}>Bahasa Indonesia</strong> sehari-hari —
            santai, formal, atau campuran bahasa daerah — tanpa hambatan.
          </p>
          <div className="lang-row">
            <div className="lang-card">
              <span className="lang-card-flag">🇮🇩</span>
              <div className="lang-card-name">Bahasa Indonesia</div>
              <div className="lang-card-phonetic">«Berapa harganya?» · «Masih ada stok?»<br/>«Saya mau pesan»</div>
            </div>
            <div className="lang-card">
              <span className="lang-card-flag">🗣️</span>
              <div className="lang-card-name">Bahasa Santai</div>
              <div className="lang-card-phonetic">«Kak, ada diskon gak?» · «Gan, ready?»<br/>«Bisa COD?»</div>
            </div>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="cara-kerja" className="how-section">
        <div className="how-inner">
          <div className="section-label">Cepat & Mudah</div>
          <h2 className="section-title">Aktif dalam 3 langkah</h2>
          <p className="section-sub">Tidak perlu aplikasi baru, tidak perlu pelatihan teknis. Intara Sales AI langsung terhubung ke WhatsApp Anda yang sudah ada.</p>
          <div className="steps">
            <div className="step">
              <div className="step-num">01</div>
              <div className="step-title">Hubungkan WhatsApp Anda</div>
              <div className="step-desc">Scan QR code dari ponsel Anda. Nomor Anda tetap sama, tidak ada yang berubah bagi pelanggan Anda.</div>
            </div>
            <div className="step">
              <div className="step-num">02</div>
              <div className="step-title">Deskripsikan bisnis Anda</div>
              <div className="step-desc">Masukkan produk, harga, dan jam operasional Anda. Cukup ketik atau kirim pesan suara.</div>
            </div>
            <div className="step">
              <div className="step-num">03</div>
              <div className="step-title">AI mulai bekerja</div>
              <div className="step-desc">Sejak detik pertama, Intara AI merespons pelanggan, mengkonfirmasi pesanan, dan mengirim pengingat pembayaran.</div>
            </div>
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section id="fitur" className="features-section">
        <div className="features-inner">
          <div className="section-label">Yang Intara Sales AI lakukan untuk Anda</div>
          <h2 className="section-title">Asisten lengkap,<br/>bukan sekadar chatbot</h2>
          <p className="section-sub">Intara Sales AI menangani seluruh hubungan pelanggan Anda, dari pertanyaan pertama hingga pengiriman terakhir.</p>
          <div className="features-grid">
            {[
              { icon: "🛒", title: "Alur penjualan otomatis", desc: "Intara AI menyambut pelanggan, menampilkan produk, menjawab pertanyaan harga & stok, dan membimbing pembeli hingga checkout — tanpa Anda perlu terlibat." },
              { icon: "💸", title: "Pembayaran GoPay, OVO, Dana & COD", desc: "Verifikasi transaksi otomatis dan kelola pembayaran di tempat (COD). Mendukung GoPay, OVO, Dana, transfer bank, dan tunai." },
              { icon: "📋", title: "Konfirmasi pesanan instan", desc: "Setiap pesanan menghasilkan konfirmasi otomatis dengan ringkasan, nomor referensi, dan instruksi pengiriman langsung ke pelanggan." },
              { icon: "📦", title: "Pelacakan pengiriman real-time", desc: "Informasikan pelanggan di setiap tahap: persiapan, pengiriman, tiba. Kurangi panggilan masuk hingga 70% dengan notifikasi proaktif." },
              { icon: "📣", title: "Kampanye promosi otomatis", desc: "Jadwalkan obral, produk baru, dan penawaran spesial. Intara AI mengirimnya ke seluruh daftar pelanggan WhatsApp Anda pada waktu yang tepat." },
              { icon: "📊", title: "Dasbor & Laporan", desc: "Pantau penjualan, volume pesan, pesanan aktif, dan kinerja AI Anda secara real-time dari dasbor yang sederhana dan intuitif." },
            ].map((f, i) => (
              <div className="feature-card" key={i}>
                <span className="feature-icon">{f.icon}</span>
                <h3>{f.title}</h3>
                <p>{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* TECH STRIP */}
      <div className="tech-strip">
        <div className="tech-strip-inner">
          <p>Teknologi terdepan di balik Intara Sales AI</p>
          <div className="tech-logos">
            {[
              { icon: "🧠", label: "Claude (Anthropic)" },
              { icon: "⚡", label: "FastAPI" },
              { icon: "💬", label: "WhatsApp Business API" },
              { icon: "🔒", label: "Enkripsi End-to-End" },
              { icon: "☁️", label: "Cloud Scalable" },
            ].map((t, i) => <div className="tech-pill" key={i}>{t.icon} {t.label}</div>)}
          </div>
        </div>
      </div>

      {/* TESTIMONIALS */}
      <section id="testimoni" className="testimonials-section">
        <div className="testimonials-inner">
          <div className="section-label">Testimoni</div>
          <h2 className="section-title">Pebisnis Indonesia yang<br/>sudah merasakan manfaatnya</h2>
          <p className="section-sub" style={{marginBottom: "48px"}}>Mereka mempercayai Intara Sales AI. Ini kata mereka.</p>
          <div className="testimonials-grid">
            {[
              { initial: "S", name: "Sari Wulandari", role: "Pemilik toko online, Surabaya", stars: "★★★★★", quote: "Dulu saya sering kelewatan pesan pelanggan malam hari. Sekarang AI saya balas otomatis jam 2 pagi, dan pagi-pagi sudah ada pesanan baru. Luar biasa!" },
              { initial: "B", name: "Budi Santoso", role: "Pedagang makanan, Bandung", stars: "★★★★★", quote: "Saya tidak terlalu paham teknologi, tapi setup Intara AI sangat mudah. Dalam 2 hari omzet saya sudah naik signifikan." },
              { initial: "R", name: "Rina Handayani", role: "Toko fashion online, Yogyakarta", stars: "★★★★★", quote: "Fitur konfirmasi otomatis dan notifikasi pengiriman membuat pelanggan saya lebih puas. Tidak ada lagi yang tanya 'pesanan saya sudah dikirim belum?'" },
            ].map((t, i) => (
              <div className="tcard" key={i}>
                <div className="tcard-stars">{t.stars}</div>
                <div className="tcard-quote">«{t.quote}»</div>
                <div className="tcard-author">
                  <div className="tcard-avatar">{t.initial}</div>
                  <div><div className="tcard-name">{t.name}</div><div className="tcard-role">{t.role}</div></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="cta-section">
        <span className="section-label">Bergabunglah sekarang</span>
        <h2>Bisnis Anda layak tidak<br/>pernah tutup</h2>
        <p>Ribuan pebisnis Indonesia sudah menggunakan Intara Sales AI untuk berjualan lebih banyak, lebih baik, tanpa stres. Bergabunglah sekarang.</p>
        <div className="cta-actions">
          <a href="/login" className="btn-teal">Buat asisten saya gratis →</a>
          <a href="#" className="btn-outline-white">Lihat demo langsung</a>
        </div>
      </section>

      {/* FOOTER */}
      <footer>
        <div>
          <div className="footer-logo">Intara Sales<span> AI</span></div>
          <p style={{marginTop: "6px"}}>Asisten penjualan WhatsApp berbasis AI</p>
        </div>
        <p>© 2026 Intara Sales AI. Semua hak dilindungi.</p>
        <div className="footer-links">
          <a href="#">Privasi</a>
          <a href="#">Syarat & Ketentuan</a>
          <a href="#">Hubungi Kami</a>
        </div>
      </footer>

      {/* Chatbot */}
      <div style={{ position: "fixed", bottom: 28, right: 28, zIndex: 999 }}>
        <Chatbot />
      </div>
    </>
  );
}