import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Lencana Next menutupi menu bawah di ponsel. Pesan galat tetap muncul.
  devIndicators: false,
  cacheComponents: true,
  partialPrefetching: true,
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
