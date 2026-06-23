"use client";

import React, { useRef, useState } from "react";
import { motion, useMotionValue, useTransform } from "framer-motion";
import { ShoppingCart, Wallet, ClipboardCheck, Package, Megaphone, BarChart2, BellRing, Users } from "lucide-react";

export default function FeaturesSection() {
  const features = [
    {
      icon: <ShoppingCart size={32} className="text-teal" />,
      title: "Alur penjualan otomatis",
      highlight: true,
      desc: "Intara AI menyambut pelanggan, menampilkan produk, menjawab harga & stok, dan membimbing pembeli hingga checkout — tanpa Anda perlu terlibat.",
    },
    {
      icon: <Wallet size={32} className="text-teal" />,
      title: "GoPay, OVO, Dana & COD",
      desc: "Verifikasi transaksi otomatis. Mendukung semua metode pembayaran populer Indonesia.",
    },
    {
      icon: <ClipboardCheck size={32} className="text-teal" />,
      title: "Konfirmasi pesanan instan",
      desc: "Setiap pesanan menghasilkan konfirmasi otomatis dengan ringkasan, nomor referensi, dan instruksi pengiriman langsung ke pelanggan.",
    },
    {
      icon: <Package size={32} className="text-teal" />,
      title: "Pelacakan pengiriman real-time",
      desc: "Informasikan pelanggan di setiap tahap: persiapan, pengiriman, tiba. Kurangi panggilan masuk hingga 70% dengan notifikasi proaktif.",
    },
    {
      icon: <Megaphone size={32} className="text-teal" />,
      title: "Kampanye promosi otomatis",
      desc: "Jadwalkan obral, produk baru, dan penawaran spesial hari raya. Intara AI mengirim ke seluruh daftar pelanggan pada waktu yang tepat.",
    },
    {
      icon: <BarChart2 size={32} className="text-teal" />,
      title: "Dasbor & Laporan",
      desc: "Pantau penjualan, volume pesan, pesanan aktif, dan kinerja AI secara real-time dari dasbor yang sederhana dan intuitif.",
    },
    {
      icon: <BellRing size={32} className="text-teal" />,
      title: "Follow-Up Otomatis",
      desc: "Sistem AI akan secara otomatis mengingatkan pelanggan yang belum menyelesaikan pembayaran setelah 24 jam.",
    },
    {
      icon: <Users size={32} className="text-teal" />,
      title: "Handover ke Admin",
      desc: "Jika pelanggan membutuhkan bantuan khusus, AI dengan mulus mengalihkan percakapan ke admin manusia.",
    },
  ];

  return (
    <section id="fitur" className="py-32 bg-surface-light relative overflow-hidden">
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-4xl h-[600px] bg-gradient-to-tr from-teal-pale to-white opacity-60 blur-[100px] pointer-events-none" />

      <div className="max-w-7xl mx-auto px-6 md:px-12 relative z-10">
        <motion.div 
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.8 }}
          className="text-center mb-20 max-w-2xl mx-auto"
        >
          <span className="inline-block px-4 py-1.5 rounded-full bg-white border border-teal/20 text-teal font-bold text-xs uppercase tracking-widest mb-6 shadow-sm">
            Fitur Unggulan
          </span>
          <h2 className="text-4xl md:text-5xl lg:text-6xl font-extrabold text-navy-dark tracking-tight mb-6 leading-tight">
            Semua yang Anda butuhkan untuk <span className="text-transparent bg-clip-text bg-gradient-to-r from-teal to-navy">berjualan otomatis</span>
          </h2>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-6 lg:grid-cols-12 gap-6">
          {features.map((f, i) => (
            <FeatureCard key={i} feature={f} index={i} />
          ))}
        </div>
      </div>
    </section>
  );
}

function FeatureCard({ feature: f, index: i }: any) {
  const boundingRef = useRef<HTMLDivElement>(null);
  const [isHovered, setIsHovered] = useState(false);
  const mouseX = useMotionValue(-1000);
  const mouseY = useMotionValue(-1000);

  function handleMouseMove(e: React.MouseEvent<HTMLDivElement>) {
    if (!boundingRef.current) return;
    const rect = boundingRef.current.getBoundingClientRect();
    mouseX.set(e.clientX - rect.left);
    mouseY.set(e.clientY - rect.top);
  }

  function handleMouseEnter() {
    setIsHovered(true);
  }

  function handleMouseLeave() {
    setIsHovered(false);
    mouseX.set(-1000);
    mouseY.set(-1000);
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 50 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-50px" }}
      transition={{ duration: 0.6, delay: i * 0.1 }}
      ref={boundingRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className={`group p-8 rounded-[32px] border transition-transform duration-500 hover:-translate-y-2 hover:shadow-2xl overflow-hidden relative ${
        f.highlight 
          ? 'md:col-span-6 lg:col-span-8 bg-gradient-to-br from-white/90 to-teal-pale/90 border-teal/30 shadow-lg shadow-teal/5' 
          : i === 1 || i === 2 
            ? 'md:col-span-3 lg:col-span-4 bg-white/60 border-white/40 shadow-sm' 
            : 'md:col-span-4 lg:col-span-4 bg-white/60 border-white/40 shadow-sm'
      } backdrop-blur-[40px]`}
    >
      {/* Interactive Radial Glow */}
      <motion.div
        className="pointer-events-none absolute -inset-px opacity-0 group-hover:opacity-100 transition-opacity duration-300"
        style={{
          background: useTransform(
            [mouseX, mouseY],
            ([x, y]) => `radial-gradient(400px circle at ${x}px ${y}px, rgba(42, 157, 143, 0.12), transparent 40%)`
          ),
        }}
      />
      {/* Inner border glow */}
      <motion.div
        className="pointer-events-none absolute inset-0 rounded-[32px] border border-teal/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
        style={{
          maskImage: useTransform(
            [mouseX, mouseY],
            ([x, y]) => `radial-gradient(250px circle at ${x}px ${y}px, black, transparent)`
          ),
          WebkitMaskImage: useTransform(
            [mouseX, mouseY],
            ([x, y]) => `radial-gradient(250px circle at ${x}px ${y}px, black, transparent)`
          ),
        }}
      />
      
      <div className={`w-16 h-16 rounded-2xl flex items-center justify-center mb-6 transition-transform duration-500 group-hover:scale-110 relative z-10 ${f.highlight ? 'bg-white shadow-md text-teal' : 'bg-surface-light border border-border text-teal'}`}>
        {f.icon}
      </div>
      <h3 className={`font-extrabold text-navy-dark mb-4 leading-tight relative z-10 ${f.highlight ? 'text-3xl' : 'text-xl'}`}>{f.title}</h3>
      <p className="text-gray-600 text-sm leading-relaxed max-w-md relative z-10">{f.desc}</p>
    </motion.div>
  );
}
