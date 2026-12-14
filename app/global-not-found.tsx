import type { Metadata } from "next";
import "./(public)/globals.css";
import NotFoundView from "@/components/shared/NotFoundView";

export const metadata: Metadata = {
  title: "404 — Page introuvable | actumoto.tn",
  description: "La page ou le modèle recherché est introuvable sur actumoto.tn.",
  icons: {
    icon: [
      { url: "/favicon.ico?v=2" },
      { url: "/img/favicon-32x32.png?v=2", sizes: "32x32", type: "image/png" },
      { url: "/img/icon-v2-512x512.webp", sizes: "512x512", type: "image/webp" },
    ],
    apple: [{ url: "/img/apple-touch-icon.png?v=2", sizes: "180x180", type: "image/png" }],
  },
};

export default function GlobalNotFound() {
  return (
    <html lang="fr-TN">
      <head>
        <meta name="theme-color" content="#000000" />
        <link
          href="https://fonts.googleapis.com/css2?family=Orbitron:wght@400;500;700;900&family=Rajdhani:wght@300;400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body suppressHydrationWarning>
        <main role="main">
          <NotFoundView />
        </main>
      </body>
    </html>
  );
}
