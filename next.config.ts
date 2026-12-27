import type { NextConfig } from "next";

const beApiOrigin = (process.env.BE_API_ORIGIN ?? "http://127.0.0.1:8000").replace(/\/+$/, "");

const nextConfig: NextConfig = {
  output: "standalone",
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
  async rewrites() {
    return [
      {
        source: "/api/v2/:path*",
        destination: `${beApiOrigin}/api/v2/:path*`,
      },
    ];
  },
};

export default nextConfig;
