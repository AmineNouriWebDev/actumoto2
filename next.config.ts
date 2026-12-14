import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  experimental: {
    globalNotFound: true,
    serverActions: {
      bodySizeLimit: "10mb",
    },
  },
  async redirects() {
    return [
      { source: "/index.html", destination: "/", permanent: true },
      { source: "/modeles.html", destination: "/modeles", permanent: true },
      { source: "/occasion.html", destination: "/occasion", permanent: true },
      { source: "/comparateur.html", destination: "/comparateur", permanent: true },
      { source: "/coming-soon.html", destination: "/coming-soon", permanent: true },
      { source: "/actualite.html", destination: "/", permanent: true },
      { source: "/site.webmanifest", destination: "/manifest.webmanifest", permanent: true },
    ];
  },
};

export default nextConfig;
