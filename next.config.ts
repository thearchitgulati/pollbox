import type { NextConfig } from "next";

const noFrame = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
  { key: "Cache-Control", value: "no-store" },
];

const config: NextConfig = {
  async headers() {
    return [{ source: "/oauth/:path*", headers: noFrame }, { source: "/api/oauth/authorize", headers: noFrame }];
  },
};
export default config;
