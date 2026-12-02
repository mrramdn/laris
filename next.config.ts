import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Satu folder yang bisa dijalankan dengan `node server.js`, untuk image Docker.
  output: "standalone",
  // Semua halaman membaca sesi dan data toko per request, jadi tidak ada yang dipra-render.
  cacheComponents: false,
  poweredByHeader: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
