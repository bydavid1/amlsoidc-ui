import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Servidor autónomo en .next/standalone: lo usa la imagen de Docker
  // (Dockerfile). No afecta a `next dev`.
  output: "standalone",
  experimental: {
    // La caché persistente de Turbopack en desarrollo (.next/dev/cache) puede
    // crecer varios GB. NEXT_DEV_FS_CACHE=0 la desactiva en equipos con poco
    // disco; sin la variable se mantiene el comportamiento por defecto de Next.
    turbopackFileSystemCacheForDev: process.env.NEXT_DEV_FS_CACHE !== "0",
  },
};

export default nextConfig;
