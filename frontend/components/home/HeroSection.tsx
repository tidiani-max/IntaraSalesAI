"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence, useMotionValue, useTransform, useSpring } from "framer-motion";
import Link from "next/link";
import { CheckCircle2, Rocket, PlayCircle, Sparkles, ShoppingBag, PartyPopper, Check, Package, CreditCard, Zap } from "lucide-react";

const fadeUp = {
  hidden: { opacity: 0, y: 30 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: "easeOut" } },
};

const staggerContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.15,
    },
  },
};

// Component to handle character-by-character typing animation
function AnimatedCharacters({ textChunks }: { textChunks: (string | React.ReactNode)[] }) {
  let cumulativeDelay = 0;
  
  return (
    <>
      {textChunks.map((chunk, i) => {
        if (typeof chunk === "string") {
          return chunk.split("").map((char, j) => {
            const delay = cumulativeDelay;
            cumulativeDelay += 0.03; // Adjust typing speed here
            return (
              <motion.span
                key={`${i}-${j}`}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.01, delay }}
              >
                {char}
              </motion.span>
            );
          });
        }
        // If it's a React element (like strong, br, or a Lucide icon), render it instantly
        const delay = cumulativeDelay;
        cumulativeDelay += 0.05; // Roughly sync with surrounding text
        return (
          <motion.span
            key={`node-${i}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.1, delay }}
          >
            {chunk}
          </motion.span>
        );
      })}
    </>
  );
}

export default function HeroSection() {
  const [chatStep, setChatStep] = useState(0);

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const handleMouseMove = (e: React.MouseEvent) => {
    const rect = e.currentTarget.getBoundingClientRect();
    // Normalize coordinates from center of the hero section
    const x = e.clientX - rect.left - rect.width / 2;
    const y = e.clientY - rect.top - rect.height / 2;
    mouseX.set(x);
    mouseY.set(y);
  };

  const handleMouseLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  // Smooth springs for 3D rotation
  const springConfig = { damping: 20, stiffness: 100, mass: 1 };
  // Increase the degrees for a more pronounced 3D effect
  const rotateX = useSpring(useTransform(mouseY, [-500, 500], [25, -25]), springConfig);
  const rotateY = useSpring(useTransform(mouseX, [-500, 500], [-25, 25]), springConfig);

  // Chat Sequence Logic
  useEffect(() => {
    let timer: NodeJS.Timeout;

    if (chatStep === -1) {
      timer = setTimeout(() => setChatStep(0), 1000);
    } else if (chatStep === 0) {
      timer = setTimeout(() => setChatStep(1), 2000);
    } else if (chatStep === 1) {
      timer = setTimeout(() => setChatStep(2), 1500);
    } else if (chatStep === 2) {
      timer = setTimeout(() => setChatStep(3), 3500);
    } else if (chatStep === 3) {
      timer = setTimeout(() => setChatStep(4), 2000);
    } else if (chatStep === 4) {
      timer = setTimeout(() => setChatStep(5), 1500);
    } else if (chatStep === 5) {
      timer = setTimeout(() => setChatStep(-1), 6000);
    }

    return () => clearTimeout(timer);
  }, [chatStep]);

  return (
    <section 
      className="pt-32 pb-24 lg:pt-40 lg:pb-32 overflow-hidden relative"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      {/* Dynamic Background Elements */}
      <motion.div 
        className="absolute top-20 right-10 w-96 h-96 bg-teal/10 blur-[100px] rounded-full pointer-events-none"
        style={{ x: useTransform(mouseX, [-500, 500], [50, -50]), y: useTransform(mouseY, [-500, 500], [50, -50]) }}
      />
      <motion.div 
        className="absolute bottom-10 left-10 w-96 h-96 bg-navy/5 blur-[100px] rounded-full pointer-events-none"
        style={{ x: useTransform(mouseX, [-500, 500], [-50, 50]), y: useTransform(mouseY, [-500, 500], [-50, 50]) }}
      />

      <div className="max-w-7xl mx-auto px-6 md:px-12 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          
          {/* Left Text Content */}
          <motion.div 
            initial="hidden" 
            animate="visible" 
            variants={staggerContainer}
            className="text-center lg:text-left z-10"
          >
            <motion.div variants={fadeUp} className="mb-6 flex justify-center lg:justify-start">
            </motion.div>
            
            <motion.h1 variants={fadeUp} className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-black text-navy-dark leading-[1.1] tracking-tight mb-6">
              Biarkan AI Yang Menangani <br className="hidden lg:block"/>
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-teal via-teal-dark to-navy animate-gradient-x bg-[length:200%_auto]">
                Penjualan Anda
              </span>
            </motion.h1>
            
            <motion.p variants={fadeUp} className="text-lg md:text-xl text-gray-600 mb-10 leading-relaxed max-w-2xl mx-auto lg:mx-0">
              Tingkatkan konversi tanpa menambah tim admin. Intara Sales AI membalas pesan, mengelola pesanan, dan menerima pembayaran secara otomatis 24/7 di WhatsApp.
            </motion.p>
            
            <motion.div variants={fadeUp} className="flex flex-wrap items-center justify-center lg:justify-start gap-4 mb-12">
              <Link
                href="/login"
                className="inline-flex items-center gap-2 px-8 py-4 bg-navy text-white font-bold rounded-xl shadow-xl shadow-navy/20 hover:shadow-2xl hover:shadow-teal/30 hover:-translate-y-1 transition-all duration-300"
              >
                <Rocket size={20} /> Buat Asisten AI Saya
              </Link>
              <Link
                href="#cara-kerja"
                className="inline-flex items-center gap-2 px-8 py-4 bg-white text-navy font-bold rounded-xl border-2 border-border hover:border-teal hover:text-teal transition-colors shadow-sm"
              >
                <PlayCircle size={20} /> Lihat Cara Kerjanya
              </Link>
            </motion.div>

            <motion.div variants={fadeUp} className="flex items-center justify-center lg:justify-start gap-4 text-sm font-semibold text-gray-500">
              <div className="flex -space-x-3">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="w-10 h-10 rounded-full border-2 border-white bg-gray-200 overflow-hidden relative shadow-sm">
                    <img src={`https://i.pravatar.cc/100?img=${i + 10}`} alt="User avatar" className="w-full h-full object-cover" />
                  </div>
                ))}
              </div>
              <div>
                <span className="text-navy-dark font-bold">1,000+</span> pebisnis telah bergabung
              </div>
            </motion.div>
          </motion.div>

          {/* Right Smartphone Mockup (3D) */}
          <div className="relative mx-auto w-full max-w-[320px] lg:max-w-[340px]" style={{ perspective: "1000px" }}>
            {/* Elegant Glow Behind the Phone */}
            <motion.div 
              animate={{ opacity: [0.4, 0.7, 0.4], scale: [0.9, 1.1, 0.9] }}
              transition={{ repeat: Infinity, duration: 6, ease: "easeInOut" }}
              className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[110%] h-[110%] bg-gradient-to-tr from-teal/40 via-blue-400/20 to-teal-dark/30 blur-[70px] rounded-[40px] z-0 pointer-events-none"
            />
            
            {/* Ground Shadow */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5, duration: 1 }}
              className="absolute -bottom-10 left-1/2 -translate-x-1/2 w-[80%] h-8 bg-black/20 blur-[20px] rounded-[100%] z-0"
            />

            <motion.div 
              initial={{ opacity: 0, scale: 0.8, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.8, ease: "easeOut", delay: 0.2 }}
              className="relative w-full z-10"
              style={{ 
                transformStyle: "preserve-3d"
              }}
            >


              {/* Fake 3D Depth Layers for the phone to give it thickness */}
              <div 
                className="absolute inset-0 rounded-[40px] bg-gray-800 pointer-events-none"
                style={{ transform: "translateZ(-20px)", boxShadow: "0 30px 60px rgba(0,0,0,0.5)" }}
              />
              <div 
                className="absolute inset-0 rounded-[40px] border-[2px] border-gray-600/30 pointer-events-none"
                style={{ transform: "translateZ(-10px)" }}
              />

              {/* Smartphone Container (Front Face) */}
              <div 
                className="relative rounded-[40px] border-[8px] border-gray-900 bg-gray-900 overflow-hidden aspect-[9/19] flex flex-col transform-gpu"
                style={{ transform: "translateZ(0px)", boxShadow: "inset 0 0 20px rgba(0,0,0,0.5)" }}
              >
                
                {/* Notch */}
              <div className="absolute top-0 inset-x-0 h-6 bg-gray-900 z-30 rounded-b-3xl w-40 mx-auto flex justify-center">
                <div className="w-12 h-1.5 bg-gray-800 rounded-full mt-2" />
              </div>
              
              {/* WA Header */}
              <div className="bg-[#075E54] text-white pt-10 pb-3 px-4 flex items-center gap-3 shadow-md relative z-10 shrink-0">
                <div className="w-10 h-10 bg-[#128C7E] rounded-full flex items-center justify-center font-bold text-lg shadow-inner shrink-0">
                  I
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-sm flex items-center gap-1 truncate">Intara Sales AI <CheckCircle2 size={14} className="text-teal-pale shrink-0" fill="currentColor"/></div>
                  <div className="text-[11px] opacity-90 font-medium">Online</div>
                </div>
              </div>
              
              {/* WA Chat Body */}
              <div className="flex-1 p-3 flex flex-col gap-3 overflow-y-auto relative bg-[#efeae2] pb-6">
                {/* Background Pattern */}
                <div className="absolute inset-0 opacity-[0.03] pointer-events-none" style={{ backgroundImage: "radial-gradient(#000 1px, transparent 1px)", backgroundSize: "20px 20px" }} />
                <AnimatePresence>
                  {/* Message 1: User */}
                  {chatStep >= 0 && (
                    <motion.div
                      key="msg1"
                      initial={{ opacity: 0, scale: 0.9, y: 10, transformOrigin: 'top left' }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.3 } }}
                      className="bg-white text-gray-800 p-2.5 rounded-2xl rounded-tl-sm max-w-[85%] self-start shadow-sm text-[13px] relative z-10"
                    >
                      <div className="leading-snug">
                        <AnimatedCharacters textChunks={["Kak, masih ada tas kulit warna cokelat ukuran medium? Berapa harganya?"]} />
                      </div>
                      <div className="text-[9px] text-gray-400 text-right mt-1">19:42</div>
                    </motion.div>
                  )}

                  {/* Typing 1: Bot (Right Side) */}
                  {chatStep === 1 && (
                    <motion.div
                      key="typing1"
                      initial={{ opacity: 0, scale: 0.9, y: 10, transformOrigin: 'top right' }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.1 } }}
                      className="bg-[#d9fdd3] px-3 py-2.5 rounded-2xl rounded-tr-sm self-end shadow-sm flex items-center gap-1.5 relative z-10 w-fit h-9"
                    >
                      <span className="w-1.5 h-1.5 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                      <span className="w-1.5 h-1.5 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                      <span className="w-1.5 h-1.5 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                    </motion.div>
                  )}

                  {/* Message 2: Bot */}
                  {chatStep >= 2 && (
                    <motion.div
                      key="msg2"
                      initial={{ opacity: 0, scale: 0.9, y: 10, transformOrigin: 'top right' }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.3 } }}
                      className="bg-[#d9fdd3] text-gray-800 p-2.5 rounded-2xl rounded-tr-sm max-w-[85%] self-end shadow-sm text-[13px] relative z-10"
                    >
                      <div className="leading-snug">
                        <AnimatedCharacters textChunks={[
                          "Halo Kak! ",
                          <Sparkles key="wave" size={14} className="inline-block text-teal mb-0.5 mx-1" />,
                          " Masih ada stok ya, tersedia dalam 3 warna. Tas Kulit Medium harganya ",
                          <strong key="bold" className="font-bold">Rp 285.000</strong>,
                          ". Mau langsung pesan? ",
                          <ShoppingBag key="bag" size={14} className="inline-block text-teal mb-0.5 ml-1" />
                        ]} />
                      </div>
                      <div className="text-[9px] text-gray-500 text-right mt-1 flex justify-end items-center gap-1">
                        19:42 <span className="text-blue-500 font-bold tracking-tighter">✓✓</span>
                      </div>
                    </motion.div>
                  )}

                  {/* Message 3: User */}
                  {chatStep >= 3 && (
                    <motion.div
                      key="msg3"
                      initial={{ opacity: 0, scale: 0.9, y: 10, transformOrigin: 'top left' }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.3 } }}
                      className="bg-white text-gray-800 p-2.5 rounded-2xl rounded-tl-sm max-w-[85%] self-start shadow-sm text-[13px] relative z-10"
                    >
                      <div className="leading-snug">
                        <AnimatedCharacters textChunks={["Boleh dong, 2 pcs. Bayar GoPay bisa?"]} />
                      </div>
                      <div className="text-[9px] text-gray-400 text-right mt-1">19:43</div>
                    </motion.div>
                  )}

                  {/* Typing 2: Bot (Right Side) */}
                  {chatStep === 4 && (
                    <motion.div
                      key="typing2"
                      initial={{ opacity: 0, scale: 0.9, y: 10, transformOrigin: 'top right' }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.1 } }}
                      className="bg-[#d9fdd3] px-3 py-2.5 rounded-2xl rounded-tr-sm self-end shadow-sm flex items-center gap-1.5 relative z-10 w-fit h-9"
                    >
                      <span className="w-1.5 h-1.5 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                      <span className="w-1.5 h-1.5 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                      <span className="w-1.5 h-1.5 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                    </motion.div>
                  )}

                  {/* Message 4: Bot */}
                  {chatStep >= 5 && (
                    <motion.div
                      key="msg4"
                      initial={{ opacity: 0, scale: 0.9, y: 10, transformOrigin: 'top right' }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.3 } }}
                      className="bg-[#d9fdd3] text-gray-800 p-2.5 rounded-2xl rounded-tr-sm max-w-[85%] self-end shadow-sm text-[13px] relative z-10"
                    >
                      <div className="leading-snug">
                        <AnimatedCharacters textChunks={[
                          "Siap Kak! Total ",
                          <strong key="bold" className="font-bold">Rp 570.000</strong>,
                          " untuk 2 pcs ",
                          <PartyPopper key="party" size={14} className="inline-block text-teal mb-0.5 ml-1" />,
                          <br key="br_space1" />,
                          <br key="br_space2" />,
                          "GoPay: 0812-XXXX-XXXX",
                          <br key="br_space3" />,
                          "Kirim bukti transfer ya!"
                        ]} />
                      </div>
                      <div className="text-[9px] text-gray-500 text-right mt-1 flex justify-end items-center gap-1">
                        19:43 <span className="text-gray-400 font-bold tracking-tighter">✓</span>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}
