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
  // AVIF is ~20-30% smaller than WebP; each size is encoded once on first request, then served from the cache for a year
  images: { formats: ["image/avif", "image/webp"], minimumCacheTTL: 31536000 },
  experimental: {
    serverActions: { bodySizeLimit: "60mb" }, // image uploads and Word imports (with their pictures) go through server actions
    optimizePackageImports: ["framer-motion", "@react-three/drei"], // ship only the parts that are used
  },
  serverExternalPackages: ["sharp", "@prisma/client", "bcryptjs"],
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // 3D models and logos rarely change: let browsers keep them for a week (and refresh in the background after that)
      { source: "/models/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=2592000" }] },
      { source: "/brand/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }] },
      { source: "/admin/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }, { key: "Cache-Control", value: "no-store" }] },
    ];
  },
  async redirects() { return generated; },
};
export default nextConfig;
