import type { NextConfig } from "next";

// Halaman dashboard yang dulu ada di akar situs, sebelum landing menempati "/".
// QR code di nota yang sudah tercetak masih mengarah ke alamat lama ini.
const OLD_ADMIN_PATHS = [
  "active-rentals",
  "catalog",
  "changelog",
  "companion",
  "finance",
  "login",
  "new-order",
  "schedule",
  "sign",
];

const nextConfig: NextConfig = {
  // Lencana Next menutupi menu bawah di ponsel. Pesan galat tetap muncul.
  devIndicators: false,
  typescript: {
    ignoreBuildErrors: true,
  },
  experimental: {
    cpus: 1,
    workerThreads: false,
    // Landing dan dashboard punya root layout sendiri-sendiri, jadi 404 untuk alamat yang tidak dikenal dibuat terpisah.
    globalNotFound: true,
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async rewrites() {
    return [
      {
        source: "/uploads/:path*",
        destination: "/api/uploads/:path*",
      },
    ];
  },
  async redirects() {
    return OLD_ADMIN_PATHS.map((page) => ({
      source: `/${page}`,
      destination: `/admin/${page}`,
      permanent: false,
    }));
  },
};

export default nextConfig;
