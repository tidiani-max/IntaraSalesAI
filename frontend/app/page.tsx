"use client";
import React, { useEffect, useRef } from "react";

export default function Page() {
  const revealRefs = useRef<NodeListOf<Element> | null>(null);

  useEffect(() => {
    revealRefs.current = document.querySelectorAll(".reveal");
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) e.target.classList.add("revealed");
        });
      },
      { threshold: 0.12 }
    );
    revealRefs.current.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const features = [
    {
      icon: "🛒",
      title: "Alur penjualan otomatis",
      highlight: true,
      desc: "Intara AI menyambut pelanggan, menampilkan produk, menjawab harga & stok, dan membimbing pembeli hingga checkout — tanpa Anda perlu terlibat.",
    },
    {
      icon: "💸",
      title: "GoPay, OVO, Dana & COD",
      desc: "Verifikasi transaksi otomatis. Mendukung semua metode pembayaran populer Indonesia.",
      payments: true,
    },
    {
      icon: "📋",
      title: "Konfirmasi pesanan instan",
      desc: "Setiap pesanan menghasilkan konfirmasi otomatis dengan ringkasan, nomor referensi, dan instruksi pengiriman langsung ke pelanggan.",
    },
    {
      icon: "📦",
      title: "Pelacakan pengiriman real-time",
      desc: "Informasikan pelanggan di setiap tahap: persiapan, pengiriman, tiba. Kurangi panggilan masuk hingga 70% dengan notifikasi proaktif.",
    },
    {
      icon: "📣",
      title: "Kampanye promosi otomatis",
      desc: "Jadwalkan obral, produk baru, dan penawaran spesial hari raya. Intara AI mengirim ke seluruh daftar pelanggan pada waktu yang tepat.",
    },
    {
      icon: "📊",
      title: "Dasbor & Laporan",
      desc: "Pantau penjualan, volume pesan, pesanan aktif, dan kinerja AI secara real-time dari dasbor yang sederhana dan intuitif.",
    },
  ];

  const testimonials = [
    {
      initial: "S",
      name: "Sari Wulandari",
      role: "Pemilik toko online fashion",
      city: "Surabaya",
      quote:
        "Dulu sering kelewatan pesan pelanggan malam hari. Sekarang AI saya balas otomatis jam 2 pagi, pagi-pagi sudah ada pesanan baru. Luar biasa!",
    },
    {
      initial: "B",
      name: "Budi Santoso",
      role: "Pedagang makanan & kuliner",
      city: "Bandung",
      quote:
        "Saya gaptek tapi setup Intara AI sangat mudah. Dalam 2 hari omzet saya naik signifikan, pelanggan puas karena dibalas cepat.",
    },
    {
      initial: "R",
      name: "Rina Handayani",
      role: "Toko batik & fashion lokal",
      city: "Yogyakarta",
      quote:
        "Konfirmasi otomatis dan notifikasi pengiriman bikin pelanggan lebih puas. Tidak ada lagi yang tanya 'pesanan saya sudah dikirim belum?'",
    },
  ];

  const pricingPlans = [
    {
      name: "Gratis",
      price: "Rp 0",
      period: "Selamanya gratis",
      popular: false,
      features: [
        { text: "500 pesan/bulan", included: true },
        { text: "1 nomor WhatsApp", included: true },
        { text: "Balasan otomatis dasar", included: true },
        { text: "Konfirmasi pesanan", included: true },
        { text: "Kampanye promosi", included: false },
        { text: "Laporan lanjutan", included: false },
      ],
      cta: "Mulai Gratis",
      ctaStyle: "outline",
    },
    {
      name: "Profesional",
      price: "Rp 149K",
      period: "Hemat 40% vs kompetitor",
      popular: true,
      features: [
        { text: "10.000 pesan/bulan", included: true },
        { text: "3 nomor WhatsApp", included: true },
        { text: "AI penjualan lengkap", included: true },
        { text: "GoPay, OVO, Dana, COD", included: true },
        { text: "Kampanye promosi", included: true },
        { text: "Laporan & Dasbor", included: true },
      ],
      cta: "Mulai Sekarang →",
      ctaStyle: "teal",
    },
    {
      name: "Bisnis",
      price: "Rp 399K",
      period: "Untuk toko berkembang pesat",
      popular: false,
      features: [
        { text: "Pesan tidak terbatas", included: true },
        { text: "10 nomor WhatsApp", included: true },
        { text: "Multi-agen & tim", included: true },
        { text: "Semua metode pembayaran", included: true },
        { text: "API & integrasi custom", included: true },
        { text: "Dukungan prioritas 24/7", included: true },
      ],
      cta: "Hubungi Kami",
      ctaStyle: "outline",
    },
  ];

  return (
    <>
      <style>{`
        

        :root {
          --navy: #1B2A6B;
          --navy-d: #0D1840;
          --navy-m: #243580;
          --teal: #2A9D8F;
          --teal-l: #3AB5A6;
          --teal-p: #E0F5F3;
          --red: #CE1126;
          --gold: #F4A300;
          --white: #fff;
          --off: #f8f6f0;
          --cream: #f2f0f8;
          --dark: #0f172a;
          --muted: #5A6B7E;
          --border: #e2ddd4;
        }

        * { margin: 0; padding: 0; box-sizing: border-box; }
        html { scroll-behavior: smooth; }
        body {
          font-family: 'Times New Roman', Times, serif;
          background: var(--white);
          color: var(--dark);
          overflow-x: hidden;
        }

        /* ─── NAV ─── */
        .nav {
          display: flex; align-items: center; justify-content: space-between;
          padding: 14px 64px;
          background: rgba(255,255,255,0.97);
          backdrop-filter: blur(12px);
          border-bottom: 1px solid var(--border);
          position: sticky; top: 0; z-index: 200;
        }
        .logo-wrap { display: flex; align-items: center; gap: 10px; }
        .logo-icon {
          width: 42px; height: 42px; border-radius: 10px;
          background: linear-gradient(135deg, #1B2A6B, #2A9D8F);
          display: flex; align-items: center; justify-content: center;
          font-family: 'Times New Roman', Times, serif;
          font-size: 20px; font-weight: 800; color: #fff;
          flex-shrink: 0;
          box-shadow: 0 2px 12px rgba(27,42,107,0.3);
        }
        .logo-name {
          font-family: 'Times New Roman', Times, serif;
          font-size: 1.45rem; font-weight: 700;
          color: var(--navy); letter-spacing: -0.3px;
        }
        .logo-name span { color: var(--teal); }
        .nav-links { list-style: none; display: flex; gap: 28px; align-items: center; }
        .nav-links a {
          text-decoration: none; color: var(--muted);
          font-size: 0.88rem; font-weight: 600; transition: color 0.2s;
        }
        .nav-links a:hover { color: var(--navy); }
        .nav-cta {
          background: var(--navy) !important; color: #fff !important;
          padding: 9px 22px; border-radius: 8px;
          font-weight: 700 !important; font-size: 0.88rem !important;
          transition: background 0.2s !important;
        }
        .nav-cta:hover { background: var(--teal) !important; }

        /* ─── MERAH PUTIH ─── */

        /* ─── HERO ─── */
        .hero-section {
          background: var(--off); padding: 80px 64px 72px;
          position: relative; overflow: hidden;
        }
        .hero-section::before {
          content: ''; position: absolute; top: 0; right: 0;
          width: 50%; height: 100%;
          background: linear-gradient(135deg, rgba(42,157,143,0.06) 0%, rgba(27,42,107,0.08) 100%);
          pointer-events: none;
        }
        .hero-inner {
          max-width: 1180px; margin: 0 auto;
          display: grid; grid-template-columns: 1fr 1fr;
          gap: 64px; align-items: center; position: relative;
        }
        .hero-badge {
          display: inline-flex; align-items: center; gap: 6px;
          background: var(--teal-p); border: 1.5px solid var(--teal);
          color: var(--navy-d); font-size: 0.7rem; font-weight: 700;
          padding: 5px 14px; border-radius: 20px; margin-bottom: 20px;
          letter-spacing: 0.08em; text-transform: uppercase;
        }
        .hero h1 {
          font-family: 'Times New Roman', Times, serif;
          font-size: 3.3rem; font-weight: 800; color: var(--navy-d);
          line-height: 1.1; margin-bottom: 18px; letter-spacing: -0.5px;
        }
        .hero h1 em { font-style: italic; color: var(--teal); }
        .hero-desc {
          font-size: 1rem; color: var(--muted); line-height: 1.8;
          margin-bottom: 32px; max-width: 440px;
        }
        .hero-btns { display: flex; gap: 14px; align-items: center; margin-bottom: 40px; flex-wrap: wrap; }
        .btn-main {
          background: var(--navy); color: #fff;
          padding: 14px 28px; border-radius: 10px;
          text-decoration: none; font-weight: 700; font-size: 0.92rem;
          box-shadow: 0 4px 16px rgba(27,42,107,0.25);
          transition: transform 0.2s, box-shadow 0.2s, background 0.2s;
        }
        .btn-main:hover { transform: translateY(-2px); box-shadow: 0 8px 24px rgba(27,42,107,.35); background: var(--teal); }
        .btn-ghost {
          color: var(--navy); font-weight: 600; font-size: 0.88rem;
          text-decoration: none; border-bottom: 2px solid var(--teal);
          padding-bottom: 1px; transition: color 0.2s;
        }
        .btn-ghost:hover { color: var(--teal); }
        .hero-stats { display: flex; gap: 0; flex-wrap: wrap; }
        .stat-item { display: flex; flex-direction: column; gap: 2px; padding-right: 28px; }
        .stat-item:not(:last-child) {
          margin-right: 28px;
          border-right: 1px solid var(--border);
        }
        .stat-number {
          font-family: 'Times New Roman', Times, serif; font-size: 2rem;
          font-weight: 700; color: var(--navy-d); line-height: 1;
        }
        .stat-label { font-size: 0.72rem; color: var(--muted); font-weight: 600; text-transform: uppercase; letter-spacing: 0.06em; margin-top: 3px; }

        /* ─── WA MOCK ─── */
        .wa-mock {
          background: #e5ddd5; border-radius: 20px; overflow: hidden;
          box-shadow: 0 24px 64px rgba(13,24,64,0.18);
          border: 1px solid rgba(0,0,0,0.08);
        }
        .wa-header {
          background: #075E54; color: #fff;
          padding: 14px 18px; display: flex; align-items: center; gap: 12px;
        }
        .wa-avatar {
          width: 36px; height: 36px; background: #128C7E; border-radius: 50%;
          display: flex; align-items: center; justify-content: center;
          font-weight: 800; font-size: 14px; color: #fff; flex-shrink: 0;
        }
        .wa-name { font-weight: 700; font-size: 0.88rem; }
        .wa-status { font-size: 0.72rem; opacity: 0.8; margin-top: 1px; }
        .wa-body {
          padding: 16px; display: flex; flex-direction: column;
          gap: 10px; min-height: 320px; background: #e5ddd5;
        }
        .msg {
          max-width: 80%; border-radius: 10px;
          padding: 9px 13px; font-size: 0.82rem; line-height: 1.55;
        }
        .msg-in {
          background: #fff; align-self: flex-start;
          border-radius: 0 10px 10px 10px; color: #111;
        }
        .msg-out {
          background: #d9fdd3; align-self: flex-end;
          border-radius: 10px 0 10px 10px; color: #111;
        }
        .msg-time { font-size: 0.65rem; color: rgba(0,0,0,0.45); margin-top: 3px; text-align: right; }
        .msg-badge {
          display: inline-block; background: #25D366; color: #fff;
          font-size: 0.6rem; font-weight: 700; padding: 2px 8px;
          border-radius: 10px; margin-bottom: 4px;
          text-transform: uppercase; letter-spacing: 0.05em;
        }
        .typing {
          display: flex; gap: 4px; align-items: center;
          padding: 8px 13px; background: #fff;
          border-radius: 0 10px 10px 10px; width: fit-content;
        }
        .dot {
          width: 6px; height: 6px; background: #aaa; border-radius: 50%;
          animation: bounce 1.2s infinite;
        }
        .dot:nth-child(2) { animation-delay: 0.2s; }
        .dot:nth-child(3) { animation-delay: 0.4s; }
        @keyframes bounce {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-5px); }
        }

        /* ─── TRUST STRIP ─── */
        .trust {
          padding: 18px 64px; background: var(--white);
          border-bottom: 1px solid var(--border);
          display: flex; align-items: center; gap: 48px;
          flex-wrap: wrap; justify-content: center;
        }
        .trust-label {
          font-size: 0.7rem; font-weight: 700; text-transform: uppercase;
          letter-spacing: 0.1em; color: var(--muted); white-space: nowrap;
        }
        .trust-pills { display: flex; gap: 10px; flex-wrap: wrap; }
        .trust-pill {
          background: var(--off); border: 1.5px solid var(--border);
          border-radius: 50px; padding: 5px 14px;
          font-size: 0.78rem; font-weight: 700; color: var(--navy-d);
          display: flex; align-items: center; gap: 6px;
        }

        /* ─── SECTION COMMONS ─── */
        .slabel {
          display: inline-block; font-size: 0.68rem; font-weight: 700;
          letter-spacing: 0.14em; text-transform: uppercase;
          color: var(--teal); margin-bottom: 10px;
        }
        .stitle {
          font-family: 'Times New Roman', Times, serif;
          font-size: 2.3rem; font-weight: 700;
          color: var(--navy-d); line-height: 1.2; margin-bottom: 14px;
        }
        .stitle-w { color: #fff !important; }
        .sdesc {
          font-size: 0.97rem; color: var(--muted); line-height: 1.78;
          max-width: 540px; margin-bottom: 52px;
        }
        .sdesc-center { margin-left: auto; margin-right: auto; text-align: center; }

        /* ─── LANGUAGE SECTION ─── */
        .lang-sec {
          padding: 84px 64px; background: var(--navy-d);
          color: #fff; position: relative; overflow: hidden;
        }
        .lang-sec::after { display: none; }
        .lang-inner { max-width: 900px; margin: 0 auto; text-align: center; }
        .lang-sec .slabel { color: var(--teal); }
        .lang-sec .sdesc { color: rgba(255,255,255,0.7); margin: 0 auto 40px; }
        .lang-cards { display: flex; gap: 20px; justify-content: center; flex-wrap: wrap; }
        .lang-card {
          background: rgba(255,255,255,0.07);
          border: 1px solid rgba(255,255,255,0.14);
          border-radius: 16px; padding: 28px 32px;
          min-width: 220px; text-align: left;
          transition: background 0.2s, border-color 0.2s;
        }
        .lang-card:hover { background: rgba(255,255,255,0.11); border-color: rgba(42,157,143,0.5); }
        .lc-flag { font-size: 2rem; margin-bottom: 10px; display: block; }
        .lc-name { font-weight: 700; font-size: 1rem; color: var(--teal); margin-bottom: 8px; }
        .lc-ex { font-size: 0.8rem; color: rgba(255,255,255,0.5); line-height: 1.7; font-style: italic; }
        .lc-ex strong { color: rgba(255,255,255,0.8); font-style: normal; }

        /* ─── HOW IT WORKS ─── */
        .how-section { padding: 88px 64px; background: var(--cream); }
        .how-inner { max-width: 1000px; margin: 0 auto; text-align: center; }
        .steps {
          display: grid; grid-template-columns: repeat(3, 1fr);
          gap: 0; position: relative;
        }
        .steps::before {
          content: ''; position: absolute;
          top: 44px; left: calc(16.6% + 20px); right: calc(16.6% + 20px);
          height: 2px;
          background: linear-gradient(90deg, var(--teal), var(--navy));
          z-index: 0;
        }
        .step { display: flex; flex-direction: column; align-items: center; gap: 18px; padding: 0 20px; z-index: 1; position: relative; }
        .step-num {
          width: 88px; height: 88px; border-radius: 50%;
          background: var(--white); border: 2.5px solid var(--teal);
          display: flex; align-items: center; justify-content: center;
          font-family: 'Times New Roman', Times, serif;
          font-size: 1.8rem; font-weight: 700; color: var(--navy-d);
          box-shadow: 0 4px 20px rgba(0,0,0,0.08);
        }
        .step-title { font-weight: 700; font-size: 0.97rem; color: var(--navy-d); line-height: 1.4; }
        .step-desc { font-size: 0.84rem; color: var(--muted); line-height: 1.65; }

        /* ─── FEATURES ─── */
        .features-section { padding: 88px 64px; background: var(--white); }
        .features-inner { max-width: 1160px; margin: 0 auto; }
        .features-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; }
        .fcard {
          border: 1.5px solid var(--border); border-radius: 16px;
          padding: 32px 24px; background: var(--white);
          transition: box-shadow 0.25s, transform 0.25s, border-color 0.25s;
          position: relative; overflow: hidden;
        }
        .fcard::before {
          content: ''; position: absolute; top: 0; left: 0; right: 0; height: 3px;
          background: linear-gradient(90deg, var(--navy), var(--teal));
          transform: scaleX(0); transform-origin: left; transition: transform 0.3s;
        }
        .fcard:hover { box-shadow: 0 16px 40px rgba(0,0,0,0.09); transform: translateY(-5px); border-color: var(--teal); }
        .fcard:hover::before { transform: scaleX(1); }
        .fcard-hl {
          border-color: var(--teal);
          background: linear-gradient(135deg, rgba(42,157,143,0.04), rgba(27,42,107,0.04));
        }
        .fcard-hl::before { transform: scaleX(1); }
        .ficon { font-size: 2rem; margin-bottom: 14px; display: block; }
        .fcard h3 { font-weight: 700; font-size: 0.97rem; color: var(--navy-d); margin-bottom: 10px; line-height: 1.4; }
        .fcard p { font-size: 0.84rem; color: var(--muted); line-height: 1.65; }
        .pay-badges { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 14px; }
        .pbadge {
          background: var(--off); border: 1px solid var(--border);
          border-radius: 6px; padding: 3px 10px;
          font-size: 0.7rem; font-weight: 700; color: var(--navy-d);
        }
        .pbadge-green { background: #d4edda; border-color: #28a745; color: #155724; }

        /* ─── PRICING ─── */
        .pricing-section { padding: 88px 64px; background: var(--off); }
        .pricing-inner { max-width: 1000px; margin: 0 auto; text-align: center; }
        .price-cards { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; margin-top: 48px; text-align: left; }
        .pcard {
          background: var(--white); border: 1.5px solid var(--border);
          border-radius: 18px; padding: 32px 28px;
          transition: transform 0.2s, box-shadow 0.2s;
          position: relative;
        }
        .pcard:hover { transform: translateY(-4px); box-shadow: 0 16px 40px rgba(0,0,0,0.09); }
        .pcard-pop { border: 2.5px solid var(--teal); }
        .pop-badge {
          position: absolute; top: -13px; left: 50%; transform: translateX(-50%);
          background: var(--teal); color: #fff;
          font-size: 0.68rem; font-weight: 800;
          padding: 4px 16px; border-radius: 20px;
          letter-spacing: 0.07em; white-space: nowrap;
        }
        .plan-name {
          font-weight: 800; font-size: 0.78rem;
          text-transform: uppercase; letter-spacing: 0.1em;
          color: var(--teal); margin-bottom: 12px;
        }
        .plan-price {
          font-family: 'Times New Roman', Times, serif;
          font-size: 2.4rem; font-weight: 700;
          color: var(--navy-d); line-height: 1;
        }
        .plan-price sub { font-size: 0.9rem; font-family: 'Times New Roman', Times, serif; font-weight: 600; color: var(--muted); }
        .plan-period { font-size: 0.78rem; color: var(--muted); margin-top: 4px; margin-bottom: 20px; }
        .plan-feats { list-style: none; display: flex; flex-direction: column; gap: 10px; margin-bottom: 24px; }
        .plan-feats li { font-size: 0.84rem; color: var(--dark); display: flex; align-items: flex-start; gap: 8px; }
        .plan-feats li::before { content: '✓'; color: var(--teal); font-weight: 700; flex-shrink: 0; }
        .plan-feats li.no::before { content: '×'; color: #ccc; }
        .plan-feats li.no { color: var(--muted); }
        .btn-plan { display: block; text-align: center; padding: 12px; border-radius: 10px; font-weight: 700; font-size: 0.88rem; text-decoration: none; transition: all 0.2s; }
        .btn-plan-teal { background: var(--teal); color: #fff; box-shadow: 0 4px 16px rgba(42,157,143,0.3); }
        .btn-plan-teal:hover { background: var(--navy); box-shadow: 0 8px 24px rgba(27,42,107,0.3); }
        .btn-plan-out { border: 2px solid var(--border); color: var(--navy); }
        .btn-plan-out:hover { border-color: var(--teal); color: var(--teal); }

        /* ─── TESTIMONIALS ─── */
        .testi-section { padding: 88px 64px; background: var(--white); }
        .testi-inner { max-width: 1100px; margin: 0 auto; }
        .tgrid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; }
        .tcard {
          background: var(--off); border-radius: 16px;
          padding: 28px 24px; border-top: 3px solid var(--teal);
          transition: transform 0.2s;
        }
        .tcard:hover { transform: translateY(-4px); }
        .tcard-stars { color: var(--gold); font-size: 0.9rem; letter-spacing: 2px; margin-bottom: 12px; }
        .tcard-quote { font-size: 0.88rem; color: var(--dark); line-height: 1.75; margin-bottom: 18px; font-style: italic; }
        .tcard-author { display: flex; align-items: center; gap: 10px; }
        .tcard-av {
          width: 42px; height: 42px; border-radius: 50%;
          background: var(--navy); display: flex; align-items: center;
          justify-content: center; font-weight: 800; font-size: 0.95rem;
          color: #fff; flex-shrink: 0; border: 2px solid var(--teal);
        }
        .tcard-name { font-weight: 700; font-size: 0.86rem; color: var(--navy-d); }
        .tcard-role { font-size: 0.73rem; color: var(--muted); margin-top: 2px; }
        .tcard-city { font-size: 0.68rem; color: var(--teal); font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; margin-top: 2px; }

        /* ─── TECH STRIP ─── */
        .tech-strip {
          padding: 44px 64px; background: var(--cream);
          border-top: 1px solid var(--border); border-bottom: 1px solid var(--border);
        }
        .tech-strip-inner { max-width: 960px; margin: 0 auto; text-align: center; }
        .tech-strip-label {
          font-size: 0.72rem; font-weight: 700; text-transform: uppercase;
          letter-spacing: 0.12em; color: var(--muted); margin-bottom: 22px;
        }
        .tech-pills { display: flex; gap: 10px; flex-wrap: wrap; justify-content: center; }
        .tpill {
          background: var(--white); border: 1.5px solid var(--border);
          border-radius: 50px; padding: 7px 18px;
          font-size: 0.78rem; font-weight: 700; color: var(--navy-d);
          display: flex; align-items: center; gap: 6px;
          transition: border-color 0.2s, color 0.2s;
        }
        .tpill:hover { border-color: var(--teal); color: var(--teal); }

        /* ─── CTA ─── */
        .cta-section {
          background: linear-gradient(135deg, var(--navy-d) 0%, var(--navy-m) 55%, var(--navy-d) 100%);
          padding: 96px 64px; text-align: center; color: #fff;
          position: relative; overflow: hidden;
        }
        .cta-section::before { display: none; }
        .cta-section::after {
          content: ''; position: absolute;
          bottom: -100px; right: -100px;
          width: 350px; height: 350px; border-radius: 50%;
          background: rgba(42,157,143,0.07);
        }
        .cta-section .slabel { color: var(--teal); }
        .cta-section h2 {
          font-family: 'Times New Roman', Times, serif;
          font-size: 2.9rem; font-weight: 700;
          margin-bottom: 16px; line-height: 1.15;
        }
        .cta-section p { font-size: 1rem; opacity: 0.75; max-width: 500px; margin: 0 auto 38px; line-height: 1.8; }
        .cta-btns { display: flex; gap: 14px; justify-content: center; flex-wrap: wrap; }
        .btn-teal {
          background: var(--teal); color: #fff;
          padding: 15px 36px; border-radius: 10px;
          text-decoration: none; font-weight: 700; font-size: 0.96rem;
          box-shadow: 0 6px 24px rgba(42,157,143,0.35);
          transition: transform 0.2s, box-shadow 0.2s, background 0.2s;
        }
        .btn-teal:hover { transform: translateY(-3px); box-shadow: 0 12px 36px rgba(42,157,143,0.45); background: var(--teal-l); }
        .btn-wht {
          background: transparent; color: #fff;
          padding: 14px 32px; border-radius: 10px;
          text-decoration: none; font-weight: 600; font-size: 0.96rem;
          border: 2px solid rgba(255,255,255,0.35);
          transition: all 0.2s;
        }
        .btn-wht:hover { border-color: rgba(255,255,255,0.7); background: rgba(255,255,255,0.07); }

        /* ─── FOOTER ─── */
        footer {
          background: var(--navy-d);
          color: rgba(255,255,255,0.55);
          padding: 44px 64px;
        }
        .foot-top {
          display: flex; justify-content: space-between;
          align-items: flex-start; gap: 32px; flex-wrap: wrap;
          margin-bottom: 32px; padding-bottom: 32px;
          border-bottom: 1px solid rgba(255,255,255,0.1);
        }
        .foot-logo-name {
          font-family: 'Times New Roman', Times, serif;
          font-size: 1.25rem; font-weight: 700; color: #fff;
        }
        .foot-logo-name span { color: var(--teal); }
        .foot-tagline { font-size: 0.78rem; margin-top: 6px; color: rgba(255,255,255,0.45); }
        .foot-cols { display: flex; gap: 48px; flex-wrap: wrap; }
        .foot-col h4 {
          font-size: 0.72rem; font-weight: 700;
          text-transform: uppercase; letter-spacing: 0.1em;
          color: rgba(255,255,255,0.35); margin-bottom: 12px;
        }
        .foot-col a {
          display: block; color: rgba(255,255,255,0.55);
          text-decoration: none; font-size: 0.82rem;
          margin-bottom: 7px; transition: color 0.2s;
        }
        .foot-col a:hover { color: var(--teal); }
        .foot-bot {
          display: flex; justify-content: space-between;
          align-items: center; flex-wrap: wrap; gap: 12px;
        }
        .foot-bot p { font-size: 0.78rem; }
        .foot-flag { display: flex; align-items: center; gap: 6px; font-size: 0.78rem; color: rgba(255,255,255,0.4); }

        /* ─── REVEAL ANIMATION ─── */
        .reveal { opacity: 0; transform: translateY(24px); transition: opacity 0.6s, transform 0.6s; }
        .revealed { opacity: 1; transform: translateY(0); }
        .delay-1 { transition-delay: 0.1s; }
        .delay-2 { transition-delay: 0.2s; }
        .delay-3 { transition-delay: 0.15s; }
        .delay-4 { transition-delay: 0.25s; }

        /* ─── RESPONSIVE ─── */
        @media (max-width: 960px) {
          .nav { padding: 14px 20px; }
          .nav-links { display: none; }
          .hero-section, .lang-sec, .how-section, .features-section,
          .pricing-section, .testi-section, .tech-strip, .cta-section, .trust { padding: 56px 20px; }
          .hero-inner { grid-template-columns: 1fr; gap: 36px; }
          .hero h1 { font-size: 2.2rem; }
          .features-grid, .tgrid, .price-cards { grid-template-columns: 1fr; }
          .steps { grid-template-columns: 1fr; }
          .steps::before { display: none; }
          footer { padding: 36px 20px; }
          .foot-top { flex-direction: column; }
          .foot-bot { flex-direction: column; text-align: center; }
          .cta-section h2 { font-size: 2.1rem; }
          .stitle { font-size: 1.9rem; }
        }
      `}</style>

      {/* ─── NAV ─── */}
      <nav className="nav">
        <div className="logo-wrap">
          <div className="logo-icon">I</div>
          <div className="logo-name">
            Intara<span>Sales.AI</span>
          </div>
        </div>
        <ul className="nav-links">
          <li><a href="#beranda">Beranda</a></li>
          <li><a href="#fitur">Fitur</a></li>
          <li><a href="#cara-kerja">Cara Kerja</a></li>
          <li><a href="#harga">Harga</a></li>
          <li><a href="#testimoni">Testimoni</a></li>
          <li><a href="/login" className="nav-cta">Mulai Gratis →</a></li>
        </ul>
      </nav>

      {/* ─── HERO ─── */}
      <section id="beranda" className="hero-section">
        <div className="hero-inner">
          {/* Left column */}
          <div className="reveal">
            <div className="hero-badge"> Dibuat untuk pebisnis Indonesia
            </div>
            <div className="hero">
              <h1>
                Bisnis Anda buka <em>24 jam</em>,<br />tanpa usaha ekstra
              </h1>
            </div>
            <p className="hero-desc">
              Intara Sales AI mengubah WhatsApp Anda menjadi asisten penjualan
              cerdas. Balas pelanggan, konfirmasi pesanan, kelola pembayaran
              GoPay/OVO/Dana, dan kirim promosi — bahkan saat Anda tidur.
            </p>
            <div className="hero-btns">
              <a href="/login" className="btn-main">🚀 Buat Asisten AI Saya</a>
              <a href="#cara-kerja" className="btn-ghost">📹 Lihat Cara Kerjanya</a>
            </div>
            <div className="hero-stats">
              <div className="stat-item">
                <div className="stat-number">24/7</div>
                <div className="stat-label">Selalu Aktif</div>
              </div>
              <div className="stat-item">
                <div className="stat-number">−70%</div>
                <div className="stat-label">Pesan Terlewat</div>
              </div>
              <div className="stat-item">
                <div className="stat-number">+3×</div>
                <div className="stat-label">Pesanan Terkonfirmasi</div>
              </div>
            </div>
          </div>

          {/* Right column — WhatsApp mock */}
          <div className="reveal delay-1">
            <div className="wa-mock">
              <div className="wa-header">
                <div className="wa-avatar">I</div>
                <div>
                  <div className="wa-name">Intara Sales AI ✓</div>
                  <div className="wa-status">🟢 Online sekarang</div>
                </div>
              </div>
              <div className="wa-body">
                <div className="msg msg-in">
                  <div className="msg-badge">Pelanggan Baru</div>
                  <br />
                  Kak, masih ada tas kulit warna cokelat ukuran medium? Berapa
                  harganya?
                  <div className="msg-time">19:42</div>
                </div>
                <div className="msg msg-out">
                  Halo Kak! 👋 Masih ada stok ya, tersedia dalam 3 warna. Tas
                  Kulit Medium harganya <strong>Rp 285.000</strong>. Mau langsung
                  pesan? 🛍️
                  <div className="msg-time">19:42 ✓✓</div>
                </div>
                <div className="msg msg-in">
                  Boleh dong, 2 pcs. Bayar GoPay bisa?
                  <div className="msg-time">19:43</div>
                </div>
                <div className="msg msg-out">
                  Siap Kak! Total <strong>Rp 570.000</strong> untuk 2 pcs 🎉
                  <br />
                  <br />
                  GoPay: 0812-XXXX-XXXX (a.n. Toko Intara)
                  <br />
                  Kirim bukti transfer ya, pesanan langsung diproses!
                  <div className="msg-time">19:43 ✓✓</div>
                </div>
                <div className="typing">
                  <div className="dot" />
                  <div className="dot" />
                  <div className="dot" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>


      {/* ─── TRUST STRIP ─── */}
      <div className="trust">
        <span className="trust-label">Didukung oleh</span>
        <div className="trust-pills">
          {[
            { icon: "🧠", label: "Claude AI (Anthropic)" },
            { icon: "💬", label: "WhatsApp Business API" },
            { icon: "🔒", label: "Enkripsi End-to-End" },
            { icon: "⚡", label: "FastAPI" },
            { icon: "☁️", label: "Cloud Scalable" },
          ].map((t, i) => (
            <span className="trust-pill" key={i}>
              {t.icon} {t.label}
            </span>
          ))}
        </div>
      </div>

      {/* ─── LANGUAGE SECTION ─── */}
      <section className="lang-sec reveal">
        <div className="lang-inner">
          <span className="slabel">Inklusif & Ngerti Bahasa Lokal</span>
          <h2 className="stitle stitle-w">
            Intara Sales AI ngerti<br />cara ngomong orang Indonesia
          </h2>
          <p className="sdesc sdesc-center">
            Dilatih khusus untuk memahami bahasa Indonesia sehari-hari — formal,
            gaul, hingga campur bahasa daerah — tanpa hambatan komunikasi.
          </p>
          <div className="lang-cards">
            <div className="lang-card">
              <span className="lc-flag">🇮🇩</span>
              <div className="lc-name">Bahasa Formal</div>
              <div className="lc-ex">
                <strong>«Berapa harga produk ini?»</strong>
                <br />«Apakah masih tersedia stok?»
                <br />«Saya ingin memesan 2 unit»
              </div>
            </div>
            <div className="lang-card">
              <span className="lc-flag">🗣️</span>
              <div className="lc-name">Bahasa Santai / Gaul</div>
              <div className="lc-ex">
                <strong>«Kak, ada diskon gak?»</strong>
                <br />«Gan, ready stok gak nih?»
                <br />«Min, bisa COD nggak?»
              </div>
            </div>
            <div className="lang-card">
              <span className="lc-flag">🏝️</span>
              <div className="lc-name">Bahasa Campur Daerah</div>
              <div className="lc-ex">
                <strong>«Mbak, iki regane piro?»</strong>
                <br />«Akang, aya diskon teu?»
                <br />«Uda, barang alah ado?»
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── HOW IT WORKS ─── */}
      <section id="cara-kerja" className="how-section">
        <div className="how-inner reveal">
          <span className="slabel">Cepat &amp; Mudah</span>
          <h2 className="stitle">Aktif dalam 3 langkah</h2>
          <p className="sdesc sdesc-center">
            Tidak perlu aplikasi baru, tidak perlu pelatihan teknis. Intara Sales
            AI langsung terhubung ke WhatsApp Anda yang sudah ada.
          </p>
          <div className="steps">
            {[
              {
                num: "01",
                title: "Hubungkan WhatsApp Anda",
                desc: "Scan QR code dari ponsel. Nomor tetap sama, tidak ada yang berubah bagi pelanggan Anda.",
              },
              {
                num: "02",
                title: "Ceritakan bisnis Anda",
                desc: "Masukkan produk, harga, jam operasional. Cukup ketik atau kirim pesan suara.",
              },
              {
                num: "03",
                title: "AI langsung bekerja",
                desc: "Sejak detik pertama, Intara AI merespons pelanggan, konfirmasi pesanan, dan kirim pengingat pembayaran.",
              },
            ].map((s, i) => (
              <div className="step" key={i}>
                <div className="step-num">{s.num}</div>
                <div className="step-title">{s.title}</div>
                <div className="step-desc">{s.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── FEATURES ─── */}
      <section id="fitur" className="features-section">
        <div className="features-inner">
          <div className="reveal" style={{ marginBottom: "48px" }}>
            <span className="slabel">Fitur Unggulan</span>
            <h2 className="stitle">
              Asisten lengkap,<br />bukan sekadar chatbot
            </h2>
            <p className="sdesc">
              Intara Sales AI menangani seluruh hubungan pelanggan dari pertanyaan
              pertama hingga pengiriman terakhir.
            </p>
          </div>
          <div className="features-grid">
            {features.map((f, i) => (
              <div
                className={`fcard reveal${f.highlight ? " fcard-hl" : ""}`}
                style={{ transitionDelay: `${(i % 3) * 0.1}s` }}
                key={i}
              >
                <span className="ficon">{f.icon}</span>
                <h3>{f.title}</h3>
                <p>{f.desc}</p>
                {f.payments && (
                  <div className="pay-badges">
                    {["✓ GoPay", "✓ OVO", "✓ Dana", "Transfer Bank", "COD"].map(
                      (p, j) => (
                        <span
                          key={j}
                          className={`pbadge${j < 3 ? " pbadge-green" : ""}`}
                        >
                          {p}
                        </span>
                      )
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── PRICING ───
      <section id="harga" className="pricing-section">
        <div className="pricing-inner reveal">
          <span className="slabel">Harga Terjangkau</span>
          <h2 className="stitle">Mulai gratis, tumbuh bersama bisnis Anda</h2>
          <p className="sdesc sdesc-center">
            Tidak ada biaya tersembunyi. Tidak ada kontrak. Bayar bulanan,
            batalkan kapan saja.
          </p>
          <div className="price-cards">
            {pricingPlans.map((plan, i) => (
              <div
                key={i}
                className={`pcard${plan.popular ? " pcard-pop" : ""}`}
              >
                {plan.popular && <div className="pop-badge">🔥 TERPOPULER</div>}
                <div className="plan-name">{plan.name}</div>
                <div className="plan-price">
                  {plan.price}
                  <sub>/bln</sub>
                </div>
                <div className="plan-period">{plan.period}</div>
                <ul className="plan-feats">
                  {plan.features.map((f, j) => (
                    <li key={j} className={!f.included ? "no" : ""}>
                      {f.text}
                    </li>
                  ))}
                </ul>
                <a
                  href="/login"
                  className={`btn-plan ${
                    plan.ctaStyle === "teal"
                      ? "btn-plan-teal"
                      : "btn-plan-out"
                  }`}
                >
                  {plan.cta}
                </a>
              </div>
            ))}
          </div>
        </div>
      </section> */}

      {/* ─── TESTIMONIALS ─── */}
      <section id="testimoni" className="testi-section">
        <div className="testi-inner">
          <div className="reveal" style={{ marginBottom: "48px" }}>
            <span className="slabel">Testimoni Nyata</span>
            <h2 className="stitle">
              Pebisnis Indonesia yang<br />sudah merasakan manfaatnya
            </h2>
            <p className="sdesc">Mereka mempercayai Intara Sales AI. Ini kata mereka.</p>
          </div>
          <div className="tgrid">
            {testimonials.map((t, i) => (
              <div
                className="tcard reveal"
                style={{ transitionDelay: `${i * 0.1}s` }}
                key={i}
              >
                <div className="tcard-stars">★★★★★</div>
                <div className="tcard-quote">«{t.quote}»</div>
                <div className="tcard-author">
                  <div className="tcard-av">{t.initial}</div>
                  <div>
                    <div className="tcard-name">{t.name}</div>
                    <div className="tcard-role">{t.role}</div>
                    <div className="tcard-city">📍 {t.city}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── TECH STRIP ─── */}
      <div className="tech-strip">
        <div className="tech-strip-inner">
          <div className="tech-strip-label">
            Teknologi terdepan di balik Intara Sales AI
          </div>
          <div className="tech-pills">
            {[
              { icon: "🧠", label: "Claude (Anthropic)" },
              { icon: "⚡", label: "FastAPI" },
              { icon: "💬", label: "WhatsApp Business API" },
              { icon: "🔒", label: "Enkripsi End-to-End" },
              { icon: "☁️", label: "Cloud Scalable" },
              { icon: "🇮🇩", label: "Made in Indonesia" },
            ].map((t, i) => (
              <span className="tpill" key={i}>
                {t.icon} {t.label}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* ─── CTA ─── */}
      <section className="cta-section reveal">
        <span className="slabel">Bergabunglah Sekarang</span>
        <h2>Bisnis Anda layak<br />tidak pernah tutup</h2>
        <p>
          Ribuan pebisnis Indonesia sudah mempercayai Intara Sales AI untuk
          berjualan lebih banyak, lebih baik, tanpa stres. Bergabunglah sekarang.
        </p>
        <div className="cta-btns">
          <a href="/login" className="btn-teal">
            🚀 Buat asisten saya gratis
          </a>
          <a href="#cara-kerja" className="btn-wht">
            Lihat demo langsung
          </a>
        </div>
      </section>

      {/* ─── FOOTER ─── */}
      <footer>
        <div className="foot-top">
          <div>
            <div className="logo-wrap">
              <div className="logo-icon">I</div>
              <div className="foot-logo-name">
                Intara<span>Sales.AI</span>
              </div>
            </div>
            <div className="foot-tagline">
              Asisten penjualan WhatsApp berbasis AI untuk pebisnis Indonesia
            </div>
          </div>
          <div className="foot-cols">
            <div className="foot-col">
              <h4>Produk</h4>
              <a href="#fitur">Fitur</a>
              <a href="#harga">Harga</a>
              <a href="#cara-kerja">Cara Kerja</a>
              <a href="#">Demo Langsung</a>
            </div>
            <div className="foot-col">
              <h4>Dukungan</h4>
              <a href="#">Pusat Bantuan</a>
              <a href="#">Dokumentasi API</a>
              <a href="#">Status Sistem</a>
              <a href="#">Hubungi Kami</a>
            </div>
            <div className="foot-col">
              <h4>Perusahaan</h4>
              <a href="#">Tentang Kami</a>
              <a href="#">Blog</a>
              <a href="#">Privasi</a>
              <a href="#">Syarat &amp; Ketentuan</a>
            </div>
          </div>
        </div>
        <div className="foot-bot">
          <p>© 2026 Intara Sales AI. Semua hak dilindungi.</p>
          <div className="foot-flag"> Dibuat dengan ❤️ di Indonesia
          </div>
        </div>
      </footer>

      {/* ─── CHATBOT FAB (slot for <Chatbot /> component) ─── */}
      <div style={{ position: "fixed", bottom: 28, right: 28, zIndex: 999 }}>
        {/* <Chatbot /> */}
      </div>
    </>
  );
}