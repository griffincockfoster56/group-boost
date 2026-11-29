import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@group-boost/core"],
  serverExternalPackages: ["@electric-sql/pglite"],
  // Auth is a bearer token, never cookies, so open CORS is safe and lets the Expo web build talk to the API.
  async headers() {
    return [
      {
        source: "/api/:path*",
        headers: [
          { key: "Access-Control-Allow-Origin", value: "*" },
          { key: "Access-Control-Allow-Methods", value: "GET,POST,PATCH,DELETE,OPTIONS" },
          { key: "Access-Control-Allow-Headers", value: "authorization,content-type" },
        ],
      },
    ];
  },
};

export default nextConfig;
