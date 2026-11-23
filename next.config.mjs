import { readFileSync, existsSync } from "node:fs";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

// Old-site redirects produced by `npm run import:old` (301s).
const generated = existsSync("redirects.generated.json") ? JSON.parse(readFileSync("redirects.generated.json", "utf8")) : [];

/** @type {import('next').NextConfig} */
const nextConfig = {
  distDir: process.env.NEXT_DIST_DIR || ".next", // lets a second (preview) server run without touching the main build
  poweredByHeader: false,
  images: { formats: ["image/webp"], minimumCacheTTL: 31536000 },
  experimental: { serverActions: { bodySizeLimit: "20mb" } }, // image uploads go through server actions
  serverExternalPackages: ["sharp", "@prisma/client", "bcryptjs"],
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      { source: "/admin/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }, { key: "Cache-Control", value: "no-store" }] },
    ];
  },
  async redirects() { return generated; },
};
export default nextConfig;
