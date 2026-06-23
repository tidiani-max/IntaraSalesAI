"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";

export default function Footer() {
  return (
    <footer className="bg-navy-dark text-white pt-20 pb-10 relative overflow-hidden">
      {/* Glow Effect */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-3/4 h-px bg-gradient-to-r from-transparent via-teal to-transparent opacity-50" />
      <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-96 h-48 bg-teal/20 blur-[100px] rounded-full" />

      <div className="max-w-7xl mx-auto px-6 md:px-12 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-12 mb-16">
          <div className="col-span-1 md:col-span-2">
            <Link href="/" className="flex items-center gap-3 mb-6">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-white to-gray-200 flex items-center justify-center text-navy font-bold text-lg">
                I
              </div>
              <div className="text-xl font-bold tracking-tight">
                Intara<span className="text-teal">Sales.AI</span>
              </div>
            </Link>
            <p className="text-gray-400 text-sm max-w-sm leading-relaxed mb-6">
              Mengubah WhatsApp Anda menjadi asisten penjualan otomatis 24/7. Balas cepat, konfirmasi pesanan, dan tingkatkan omzet tanpa usaha ekstra.
            </p>
          </div>

          <div>
            <h4 className="text-xs font-bold text-gray-300 uppercase tracking-wider mb-6">
              Produk
            </h4>
            <ul className="flex flex-col gap-4">
              <li><Link href="#fitur" className="text-sm text-gray-400 hover:text-teal transition-colors">Fitur Utama</Link></li>
              <li><Link href="#harga" className="text-sm text-gray-400 hover:text-teal transition-colors">Harga</Link></li>
              <li><Link href="#" className="text-sm text-gray-400 hover:text-teal transition-colors">Integrasi</Link></li>
              <li><Link href="#" className="text-sm text-gray-400 hover:text-teal transition-colors">Studi Kasus</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold text-gray-300 uppercase tracking-wider mb-6">
              Perusahaan
            </h4>
            <ul className="flex flex-col gap-4">
              <li><Link href="#" className="text-sm text-gray-400 hover:text-teal transition-colors">Tentang Kami</Link></li>
              <li><Link href="#" className="text-sm text-gray-400 hover:text-teal transition-colors">Hubungi Kami</Link></li>
              <li><Link href="#" className="text-sm text-gray-400 hover:text-teal transition-colors">Kebijakan Privasi</Link></li>
              <li><Link href="#" className="text-sm text-gray-400 hover:text-teal transition-colors">Syarat & Ketentuan</Link></li>
            </ul>
          </div>
        </div>

        <div className="pt-8 border-t border-white/10 flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-xs text-gray-500">
            &copy; {new Date().getFullYear()} Intara Sales AI. Hak cipta dilindungi.
          </p>
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <span>Dibuat dengan</span>
            <span className="text-red-500">❤️</span>
            <span>di Indonesia</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
