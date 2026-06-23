"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Check } from "lucide-react";
import Link from "next/link";

export default function PricingSection() {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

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
    },
  ];

  return (
    <section id="harga" className="py-32 bg-white relative">
      <div className="absolute top-0 w-full h-px bg-gradient-to-r from-transparent via-border to-transparent" />
      
      <div className="max-w-7xl mx-auto px-6 md:px-12">
        <motion.div 
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-20 max-w-2xl mx-auto"
        >
          <span className="inline-block px-4 py-1.5 rounded-full bg-surface-light border border-border text-navy-dark font-bold text-xs uppercase tracking-widest mb-6">
            Harga
          </span>
          <h2 className="text-4xl md:text-5xl lg:text-6xl font-extrabold text-navy-dark tracking-tight mb-6 leading-tight">
            Investasi cerdas untuk <span className="text-teal">bisnis Anda</span>
          </h2>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-center max-w-6xl mx-auto relative z-10">
          {pricingPlans.map((p, i) => {

            return (
              <motion.div 
                key={i}
                initial={{ opacity: 0, y: 50 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-50px" }}
                transition={{ duration: 0.6, delay: i * 0.1 }}
                className={`relative rounded-[40px] p-8 md:p-10 transition-all duration-500 group ${
                  p.popular 
                    ? 'bg-navy text-white shadow-2xl shadow-navy/20 border border-teal/30 z-20 transform lg:scale-105' 
                    : 'bg-surface-light border border-border text-navy-dark z-10 hover:border-teal/30'
                }`}
              >
                {p.popular && (
                  <>
                    <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-gradient-to-r from-teal to-teal-light text-white text-[10px] font-extrabold uppercase tracking-widest py-1.5 px-6 rounded-full shadow-[0_0_20px_rgba(42,157,143,0.5)] z-20">
                      Paling Populer
                    </div>
                  </>
                )}
                
                <div className="relative z-10">
                  <div className={`text-xs font-bold uppercase tracking-widest mb-6 ${p.popular ? 'text-teal-light' : 'text-teal'}`}>
                    {p.name}
                  </div>
                  <div className="mb-2 flex items-baseline gap-1">
                    <span className="text-5xl md:text-6xl font-extrabold tracking-tight">
                      {p.price}
                    </span>
                    {p.price !== "Rp 0" && (
                      <span className={`text-sm font-semibold ${p.popular ? 'text-gray-400' : 'text-gray-500'}`}>
                        /bln
                      </span>
                    )}
                  </div>
                  <p className={`text-sm mb-8 pb-8 border-b ${p.popular ? 'text-gray-400 border-white/10' : 'text-gray-500 border-border'}`}>
                    {p.period}
                  </p>

                  <ul className="flex flex-col gap-5 mb-10">
                    {p.features.map((f, idx) => (
                      <li key={idx} className="flex items-center gap-4 text-sm font-medium">
                        {f.included ? (
                          <div className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${p.popular ? 'bg-teal/20 text-teal-light' : 'bg-teal-pale text-teal'}`}>
                            <Check size={14} />
                          </div>
                        ) : (
                          <div className="w-6 h-6 rounded-full flex items-center justify-center shrink-0 bg-gray-100/10 text-gray-400">
                            <span className="text-xs">×</span>
                          </div>
                        )}
                        <span className={f.included ? (p.popular ? 'text-gray-200' : 'text-gray-700') : 'text-gray-400 opacity-60'}>
                          {f.text}
                        </span>
                      </li>
                    ))}
                  </ul>

                  <Link
                    href="/login"
                    className={`block w-full py-4 text-center rounded-2xl font-bold transition-all duration-300 ${
                      p.popular 
                        ? 'bg-teal text-white hover:bg-white hover:text-navy shadow-[0_0_20px_rgba(42,157,143,0.3)] hover:shadow-white/50' 
                        : 'bg-white text-navy border border-border hover:border-teal hover:text-teal hover:shadow-lg'
                    }`}
                  >
                    {p.cta}
                  </Link>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
