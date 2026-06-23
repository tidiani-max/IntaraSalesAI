"use client";

import React from "react";
import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";
import HeroSection from "../components/home/HeroSection";
import TestimonialMarquee from "../components/home/TestimonialMarquee";
import FeaturesSection from "../components/home/FeaturesSection";
import HowItWorksSection from "../components/home/HowItWorksSection";
import PricingSection from "../components/home/PricingSection";
import ImpactSection from "../components/home/ImpactSection";
import { ShieldCheck, MessageSquareText, Zap, Rocket } from "lucide-react";
import Link from "next/link";

export default function Page() {
  return (
    <div className="min-h-screen flex flex-col font-sans">
      <Navbar />
      
      <main className="flex-grow">
        <HeroSection />

        {/* TRUST STRIP */}
        <section className="py-12 border-y border-border bg-white relative z-20">
          <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-center justify-center gap-6 md:gap-12 flex-wrap">
            <span className="text-xs font-bold uppercase tracking-widest text-gray-400">Didukung oleh</span>
            <div className="flex flex-wrap justify-center gap-4">
              {[
                { icon: <ShieldCheck size={16}/>, label: "Claude AI (Anthropic)" },
                { icon: <MessageSquareText size={16}/>, label: "WhatsApp Business API" },
                { icon: <ShieldCheck size={16}/>, label: "Enkripsi End-to-End" },
                { icon: <Zap size={16}/>, label: "FastAPI" },
              ].map((t, i) => (
                <div key={i} className="flex items-center gap-2 px-4 py-2 bg-surface-light border border-border rounded-full text-sm font-semibold text-navy-dark hover:border-teal/30 transition-colors cursor-default">
                  <span className="text-teal">{t.icon}</span>
                  {t.label}
                </div>
              ))}
            </div>
          </div>
        </section>

        <ImpactSection />

        <FeaturesSection />
        
        <HowItWorksSection />
        
        <PricingSection />

        <TestimonialMarquee />

        {/* CTA */}
        <section className="py-32 bg-navy relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-tr from-navy-dark to-transparent pointer-events-none" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-2xl h-full bg-teal/20 blur-[150px] rounded-full pointer-events-none" />
          
          <div className="max-w-4xl mx-auto px-6 text-center relative z-10 text-white">
            <h2 className="text-5xl md:text-7xl font-extrabold tracking-tight mb-8 leading-tight">
              Siap meningkatkan <span className="text-transparent bg-clip-text bg-gradient-to-r from-teal-light to-white">penjualan otomatis</span> hari ini?
            </h2>
            <p className="text-lg md:text-xl text-gray-400 mb-12 max-w-2xl mx-auto leading-relaxed">
              Gabung dengan ribuan pebisnis Indonesia lainnya yang telah mengotomatiskan penjualan mereka bersama Intara Sales AI.
            </p>
            <Link
              href="/login"
              className="inline-flex items-center gap-3 px-10 py-5 bg-white text-navy font-extrabold text-lg rounded-2xl shadow-2xl shadow-teal/20 hover:scale-105 hover:bg-teal-pale transition-all duration-300"
            >
              <Rocket size={24} className="text-teal" /> Buat Asisten AI Saya Sekarang
            </Link>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}