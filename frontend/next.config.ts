import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async rewrites() {
    const api = process.env.BACKEND_URL || (process.env.NODE_ENV === "development" ? "http://127.0.0.1:5000" : "");
    if (!api) return [];
    return [{ source: "/api/auth/:action", destination: new URL("/api/auth/:action", api).href }];
  },
};

export default nextConfig;
