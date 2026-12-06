import type { Metadata } from "next";
import "./admin.css";

export const metadata: Metadata = {
  title: "Administration — actumoto.tn",
  robots: "noindex, nofollow",
  icons: {
    icon: [
      { url: "/favicon.ico?v=2" },
      { url: "/img/favicon-16x16.png?v=2", sizes: "16x16", type: "image/png" },
      { url: "/img/favicon-32x32.png?v=2", sizes: "32x32", type: "image/png" },
      { url: "/img/icon-v2-512x512.webp", sizes: "512x512", type: "image/webp" },
    ],
    apple: [{ url: "/img/apple-touch-icon.png?v=2", sizes: "180x180", type: "image/png" }],
  },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <head>
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Orbitron:wght@700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body suppressHydrationWarning style={{ margin: 0, fontFamily: "'Inter', sans-serif", background: "#111827" }}>
        {children}
        <style>{`
          * { box-sizing: border-box; }
          ::-webkit-scrollbar { width: 6px; }
          ::-webkit-scrollbar-track { background: #1f2937; }
          ::-webkit-scrollbar-thumb { background: #374151; border-radius: 3px; }
          ::-webkit-scrollbar-thumb:hover { background: #4b5563; }
        `}</style>
      </body>
    </html>
  );
}
