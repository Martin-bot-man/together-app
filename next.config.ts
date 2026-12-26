import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async rewrites() {
    const port = process.env.GATHER_DJANGO_PORT || "8000";
    if (!/^\d{1,5}$/.test(port) || Number(port) < 1 || Number(port) > 65535)
      throw new Error("Invalid local Django port");
    return {
      beforeFiles: [{
        source: "/api/v1/auth/:action(csrf|me|login|logout|register|verify-email|resend-verification|forgot-password|reset-password)",
        destination: "http://127.0.0.1:" + port + "/api/v1/auth/:action/",
      }],
    };
  },
  experimental: {
    agentFeedback: true,
  },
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
