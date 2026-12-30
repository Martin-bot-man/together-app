import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages:["@libsql/client"],
  async redirects(){
    return ["/match","/anywhere","/my-trips","/ballot","/demo"].map(source=>({source,destination:"/",permanent:false}));
  },
  async rewrites() {
    const port = process.env.GATHER_DJANGO_PORT || "8000";
    if (!/^\d{1,5}$/.test(port) || Number(port) < 1 || Number(port) > 65535)
      throw new Error("Invalid local Django port");
    const configured = process.env.GATHER_ACCOUNT_ORIGIN?.trim();
    let accountOrigin = "http://127.0.0.1:" + port;
    if (configured) {
      const url = new URL(configured);
      if (url.protocol !== "https:" || url.username || url.password || url.href !== url.origin + "/")
        throw new Error("GATHER_ACCOUNT_ORIGIN must be an HTTPS origin without credentials or a path");
      accountOrigin = url.origin;
    }
    return {
      beforeFiles: [{
        source: "/api/v1/trips/:tool(discover|assistant|fares)",
        destination: "http://127.0.0.1:" + port + "/api/v1/trips/:tool/",
      }, {
        source: "/api/v1/trips",
        destination: "http://127.0.0.1:" + port + "/api/v1/trips/",
      }, {
        source: "/api/v1/trips/:id([a-f0-9-]{36})",
        destination: "http://127.0.0.1:" + port + "/api/v1/trips/:id/",
      }, {
        source: "/api/v1/trips/from-poll/:id([a-f0-9-]{36})",
        destination: "http://127.0.0.1:" + port + "/api/v1/trips/from-poll/:id/",
      }, {
        source: "/api/v1/auth/:action(csrf|me|login|logout|register|verify-email|resend-verification|forgot-password|reset-password)",
        destination: accountOrigin + "/api/v1/auth/:action/",
      }, {
        source: "/api/v1/anywhere/:action(compare|polls|guest|swipes)",
        destination: "http://127.0.0.1:" + port + "/api/v1/anywhere/:action/",
      }, {
        source: "/api/v1/anywhere/polls/:id([a-f0-9-]{36})",
        destination: "http://127.0.0.1:" + port + "/api/v1/anywhere/polls/:id/",
      }],
    };
  },
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  webpack(config) {
    config.module.rules.push({
      test: /maker[\\/]utilities\.css$/,
      enforce: "pre",
      loader: require.resolve("./scripts/studio-css.cjs"),
    });
    return config;
  },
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
