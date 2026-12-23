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
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          // Situs tidak boleh ditampilkan di dalam situs lain (mencegah klik jebakan di dashboard).
          { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
  async rewrites() {
    return {
      // beforeFiles supaya /uploads selalu lewat cek login, bukan ke file statis. Ini hanya lapis tambahan:
      // alamat ter-encode (/%75ploads) tetap lolos, jadi public/uploads harus kosong.
      beforeFiles: [
        {
          source: "/uploads/:path*",
          destination: "/api/uploads/:path*",
        },
      ],
      afterFiles: [],
      fallback: [],
    };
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
