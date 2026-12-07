import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 서비스 워커는 항상 최신본을 받도록 (캐시 금지)
  async headers() {
    return [
      {
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Service-Worker-Allowed", value: "/" },
        ],
      },
      { source: "/manifest.json", headers: [{ key: "Content-Type", value: "application/manifest+json; charset=utf-8" }] },
    ];
  },
  images: {
    // 유튜브 썸네일
    remotePatterns: [{ protocol: "https", hostname: "i.ytimg.com" }],
  },
};

export default nextConfig;
