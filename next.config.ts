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
  devIndicators: false,
  typescript: {
    ignoreBuildErrors: true,
  },
  experimental: {
    cpus: 1,
    workerThreads: false,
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
