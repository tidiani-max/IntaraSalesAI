import type { Metadata } from "next";
import "./globals.css";
import { Toaster } from "react-hot-toast";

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
    <html lang="id">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Nunito:wght@400;600;700;800;900&family=Baloo+2:wght@400;600;700;800&display=swap"
          rel="stylesheet"
        />
        <style>{`
          *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

          :root {
            --bg:            #FFFFFF;
            --surface-light: #F9FAFB;
            --primary-navy:  #1B2A6B;
            --dark-navy:     #111C4E;
            --teal:          #2A9D8F;
            --teal-light:    #3AB5A6;
            --teal-pale:     #E0F5F3;

            --text-main:    #1B2A6B;
            --text-muted:   #6B7280;
            --border-light: #E5E7EB;

            --font-head:    'Baloo 2', sans-serif;
            --font-body:    'Nunito', sans-serif;

            --radius-md:    12px;
            --radius-lg:    18px;
            --radius-xl:    24px;
            --radius-2xl:   28px;
          }

          html, body {
            background: var(--bg);
            color: var(--text-main);
            font-family: var(--font-body);
            font-size: 15px;
            line-height: 1.5;
            -webkit-font-smoothing: antialiased;
            overflow-x: hidden;
          }

          h1, h2, h3, h4, .brand-font { font-family: var(--font-head); }

          nextjs-portal,
          [data-nextjs-static-indicator],
          #nxt-static-indicator,
          .__next-static-indicator-wrapper {
            display: none !important;
            visibility: hidden !important;
            pointer-events: none !important;
          }

          ::-webkit-scrollbar { width: 8px; }
          ::-webkit-scrollbar-track { background: var(--bg); }
          ::-webkit-scrollbar-thumb {
            background: #D1D5DB;
            border-radius: 10px;
            border: 2px solid var(--bg);
          }
          ::-webkit-scrollbar-thumb:hover { background: var(--teal); }

          ::selection { background: rgba(42,157,143,0.2); color: var(--primary-navy); }

          button, input, select, textarea { font-family: var(--font-body); }

          @keyframes slideUp {
            from { opacity: 0; transform: translateY(15px); }
            to   { opacity: 1; transform: translateY(0); }
          }
        `}</style>
      </head>
      <body>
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
              border: '2px solid #E5E7EB',
              fontFamily: 'var(--font-body)',
              fontWeight: '700',
              fontSize: '14px',
              borderRadius: '18px',
              boxShadow: '0 15px 30px -5px rgba(0,0,0,0.1)',
              padding: '16px 20px',
            },
            success: {
              iconTheme: { primary: '#2A9D8F', secondary: '#FFFFFF' },
              style: { border: '2px solid #E0F5F3' }
            },
            error: {
              iconTheme: { primary: '#EF4444', secondary: '#FFFFFF' },
              style: { border: '2px solid #FEE2E2' }
            },
            duration: 4000,
          }}
        />
      </body>
    </html>
  );
}