import type { NextConfig } from "next";

/** URL backend Spring Boot (chi doc phia server). Mac dinh chay local. */
const BACKEND_URL = process.env.BACKEND_URL ?? "http://localhost:8080";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Build ra thu muc .next/standalone de dong goi Docker gon nhe
  output: "standalone",
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // Trinh duyet goi /api/v1/* cung nguon voi FE -> Next chuyen tiep sang backend (khong vuong CORS)
  async rewrites() {
    return [{ source: "/api/v1/:path*", destination: `${BACKEND_URL}/api/v1/:path*` }];
  },
};

export default nextConfig;
