"use client";

import React from "react";
import { motion } from "framer-motion";
import Link from "next/link";

export default function HowItWorksSection() {
  const steps = [
    { step: "01", title: "Daftar & Hubungkan", desc: "Scan QR code untuk menghubungkan nomor WhatsApp bisnis Anda secara aman dengan satu klik." },
    { step: "02", title: "Upload Produk", desc: "Masukkan daftar produk, harga, dan metode pembayaran Anda ke dalam sistem." },
    { step: "03", title: "AI Mulai Bekerja", desc: "Intara AI langsung otomatis membalas dan memproses pesanan 24 jam penuh." }
  ];

  const fadeUp = {
    hidden: { opacity: 0, y: 30 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.6 } }
  };

  return (
    <section id="cara-kerja" className="py-32 bg-navy text-white relative overflow-hidden">
      <div className="absolute top-0 right-0 w-[800px] h-[800px] bg-teal/10 blur-[150px] rounded-full pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-navy-light blur-[150px] rounded-full pointer-events-none" />
      
      <div className="max-w-7xl mx-auto px-6 md:px-12 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          <motion.div 
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-50px" }}
            variants={{
              visible: { transition: { staggerChildren: 0.2 } }
            }}
          >
            <motion.span variants={fadeUp} className="inline-block px-4 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/10 text-teal-light font-bold text-xs uppercase tracking-widest mb-6">
              Cara Kerja
            </motion.span>
            <motion.h2 variants={fadeUp} className="text-4xl md:text-5xl lg:text-6xl font-extrabold tracking-tight mb-8 leading-tight">
              Aktif dalam <span className="text-transparent bg-clip-text bg-gradient-to-r from-teal-light to-white">3 langkah</span> mudah
            </motion.h2>
            <motion.p variants={fadeUp} className="text-lg text-gray-400 leading-relaxed mb-10 max-w-md">
              Tidak perlu keahlian coding atau setup yang rumit. Sistem kami dirancang untuk langsung siap pakai dalam hitungan menit.
            </motion.p>
            <motion.div variants={fadeUp}>
              <Link href="/login" className="inline-flex items-center gap-2 font-bold text-teal-light hover:text-white transition-colors group">
                Mulai Setup Sekarang 
                <span className="transform transition-transform group-hover:translate-x-1">→</span>
              </Link>
            </motion.div>
          </motion.div>

          <motion.div 
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-50px" }}
            variants={{
              visible: { transition: { staggerChildren: 0.2, delayChildren: 0.3 } }
            }}
            className="flex flex-col gap-6"
          >
            {steps.map((s, i) => (
              <motion.div key={i} variants={fadeUp} className="group flex gap-6 p-6 rounded-3xl bg-white/5 border border-white/5 backdrop-blur-xl hover:bg-white/10 transition-all duration-300">
                <div className="text-4xl font-extrabold text-transparent bg-clip-text bg-gradient-to-b from-teal to-teal/20 shrink-0 opacity-70 group-hover:opacity-100 transition-opacity">
                  {s.step}
                </div>
                <div>
                  <h3 className="text-xl font-bold mb-2 text-white">{s.title}</h3>
                  <p className="text-gray-400 text-sm leading-relaxed">{s.desc}</p>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </div>
    </section>
  );
}
