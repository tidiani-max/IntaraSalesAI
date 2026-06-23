"use client";

import React from "react";
import { motion } from "framer-motion";

export default function ImpactSection() {
  return (
    <section className="py-32 bg-[#0a1128] text-white relative overflow-hidden border-y border-white/5">
      {/* Background Glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-5xl h-[400px] bg-teal/10 blur-[150px] rounded-full pointer-events-none" />
      
      <div className="max-w-7xl mx-auto px-6 md:px-12 relative z-10">
        <motion.div 
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.8 }}
          className="text-center mb-24"
        >
          <span className="inline-block px-4 py-1.5 rounded-full bg-white/5 border border-white/10 text-teal-light font-bold text-xs uppercase tracking-widest mb-6">
            Dampak Bisnis
          </span>
          <h2 className="text-4xl md:text-5xl lg:text-6xl font-extrabold tracking-tight leading-tight max-w-3xl mx-auto">
            Bukan sekadar asisten. Ini adalah <span className="text-transparent bg-clip-text bg-gradient-to-r from-teal-light to-white">mesin pertumbuhan</span> Anda.
          </h2>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-12 md:gap-8 divide-y md:divide-y-0 md:divide-x divide-white/10 text-center">
          <ImpactMetric 
            number="< 1s" 
            label="Waktu Respon" 
            desc="Pelanggan tidak pernah menunggu. Intara membalas instan 24/7 tanpa lelah." 
            delay={0.1}
          />
          <ImpactMetric 
            number="+40%" 
            label="Rata-Rata Konversi" 
            desc="Peningkatan konversi penjualan karena follow-up yang selalu proaktif dan ramah." 
            delay={0.3}
          />
          <ImpactMetric 
            number="100+" 
            label="Jam Dihemat/Bulan" 
            desc="Fokus kembangkan bisnis, biarkan AI yang mengurus chat pelanggan setiap harinya." 
            delay={0.5}
          />
        </div>
      </div>
    </section>
  );
}

function ImpactMetric({ number, label, desc, delay }: { number: string, label: string, desc: string, delay: number }) {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-50px" }}
      transition={{ duration: 0.8, delay }}
      className="flex flex-col items-center pt-10 md:pt-0 px-6"
    >
      <div className="text-7xl md:text-8xl font-black text-transparent bg-clip-text bg-gradient-to-b from-white to-white/20 tracking-tighter mb-6 drop-shadow-2xl">
        {number}
      </div>
      <h3 className="text-xl font-bold text-teal-light mb-4 uppercase tracking-widest">{label}</h3>
      <p className="text-gray-400 text-sm md:text-base leading-relaxed max-w-xs">
        {desc}
      </p>
    </motion.div>
  );
}
