"use client";

import React from "react";
import { Star } from "lucide-react";

const testimonials = [
  {
    initial: "S",
    name: "Sari Wulandari",
    role: "Pemilik toko online fashion",
    city: "Surabaya",
    quote: "Dulu sering kelewatan pesan pelanggan malam hari. Sekarang AI saya balas otomatis jam 2 pagi, pagi-pagi sudah ada pesanan baru. Luar biasa!",
  },
  {
    initial: "B",
    name: "Budi Santoso",
    role: "Pedagang makanan & kuliner",
    city: "Bandung",
    quote: "Saya gaptek tapi setup Intara AI sangat mudah. Dalam 2 hari omzet saya naik signifikan, pelanggan puas karena dibalas cepat.",
  },
  {
    initial: "R",
    name: "Rina Handayani",
    role: "Toko batik & fashion lokal",
    city: "Yogyakarta",
    quote: "Konfirmasi otomatis dan notifikasi pengiriman bikin pelanggan lebih puas. Tidak ada lagi yang tanya 'pesanan saya sudah dikirim belum?'",
  },
  {
    initial: "D",
    name: "Dian Sastro",
    role: "Toko Kosmetik",
    city: "Jakarta",
    quote: "Balas chat jam 1 pagi bukan masalah lagi. Pelanggan checkout subuh, pagi tinggal kirim. Super mantap!",
  },
  {
    initial: "A",
    name: "Ahmad Rizky",
    role: "Distributor Sepatu",
    city: "Medan",
    quote: "Tracking pesanan otomatis yang paling saya suka. Customer service jadi lebih santai, komplain turun drastis.",
  }
];

export default function TestimonialMarquee() {
  // Double the array for seamless infinite scroll
  const doubledTestimonials = [...testimonials, ...testimonials];

  return (
    <section id="testimoni" className="py-24 bg-white overflow-hidden">
      <div className="max-w-7xl mx-auto px-6 md:px-12 mb-12 text-center">
        <span className="inline-block px-4 py-1.5 rounded-full bg-teal-pale text-teal font-bold text-xs uppercase tracking-widest mb-4">
          Testimoni Pengguna
        </span>
        <h2 className="text-3xl md:text-5xl font-extrabold text-navy-dark tracking-tight">
          Apa kata mereka?
        </h2>
      </div>

      <div className="relative flex overflow-x-hidden group">
        {/* Left/Right fading gradients for smooth entrance/exit */}
        <div className="absolute top-0 left-0 bottom-0 w-32 bg-gradient-to-r from-white to-transparent z-10 pointer-events-none" />
        <div className="absolute top-0 right-0 bottom-0 w-32 bg-gradient-to-l from-white to-transparent z-10 pointer-events-none" />

        {/* Marquee Track */}
        <div className="flex animate-marquee group-hover:[animation-play-state:paused] gap-6 px-3">
          {doubledTestimonials.map((t, idx) => (
            <div
              key={idx}
              className="w-[300px] sm:w-[350px] md:w-[400px] shrink-0 bg-surface-light border border-border rounded-3xl p-8 hover:shadow-xl hover:border-teal/30 transition-all duration-300 relative"
            >
              <div className="flex gap-1 mb-6 text-yellow-400">
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star key={s} size={16} fill="currentColor" className="text-yellow-400" />
                ))}
              </div>
              <p className="text-gray-700 italic leading-relaxed mb-8 text-sm md:text-base">
                "{t.quote}"
              </p>
              <div className="flex items-center gap-4 mt-auto">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-navy to-teal flex items-center justify-center text-white font-bold text-lg shadow-md shrink-0">
                  {t.initial}
                </div>
                <div>
                  <h4 className="font-bold text-navy-dark text-sm md:text-base leading-tight">
                    {t.name}
                  </h4>
                  <p className="text-xs text-gray-500 mt-1">
                    {t.role} &middot; <span className="text-teal font-semibold">{t.city}</span>
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
