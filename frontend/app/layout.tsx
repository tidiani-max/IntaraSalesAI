import type { Metadata } from "next";
import { Outfit } from "next/font/google";
import "./globals.css";
import { Toaster } from "react-hot-toast";

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
});

// We create a tiny, lightweight SVG containing the text "iSAI" dynamically styled to match your colors
const textIconSvg = `
  <svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'>
    <rect width='100' height='100' rx='20' fill='#1B2A6B'/>
    <text x='50%' y='55%' font-family='Arial, sans-serif' font-weight='900' font-size='36' fill='#2A9D8F' text-anchor='middle' dominant-baseline='middle'>iSAI</text>
  </svg>
`.trim();

// Convert the SVG string safely to a browser-readable base64 URI string
const faviconUri = `data:image/svg+xml;base64,${btoa(textIconSvg)}`;

export const metadata: Metadata = {
  title: "iSAI — Otomatisasi WhatsApp dengan AI",
  description: "Tingkatkan Penjualan & Layanan Pelanggan Bisnis Anda dengan Intara Sales AI",
  // This replaces the old hosting platform triangle logo with your text-based icon
  icons: {
    icon: faviconUri,
    shortcut: faviconUri,
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={`${outfit.variable}`}>
      <head>
      </head>
      <body className="font-sans bg-surface text-navy-dark antialiased">
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                const hide = () => {
                  const el = document.querySelector('nextjs-portal');
                  if (el) el.style.display = 'none';
                };
                const observer = new MutationObserver(hide);
                observer.observe(document.documentElement, { childList: true, subtree: true });
              })();
            `,
          }}
        />
        {children}
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: '#FFFFFF',
              color: '#1B2A6B',
              border: '1px solid #E5E7EB',
              fontFamily: 'var(--font-outfit)',
              fontWeight: '600',
              fontSize: '14px',
              borderRadius: '12px',
              boxShadow: '0 10px 25px -5px rgba(0,0,0,0.05)',
              padding: '16px 20px',
            },
            success: {
              iconTheme: { primary: '#2A9D8F', secondary: '#FFFFFF' },
              style: { border: '1px solid #E0F5F3', background: '#F0FDF4' }
            },
            error: {
              iconTheme: { primary: '#EF4444', secondary: '#FFFFFF' },
              style: { border: '1px solid #FEE2E2', background: '#FEF2F2' }
            },
            duration: 4000,
          }}
        />
      </body>
    </html>
  );
}