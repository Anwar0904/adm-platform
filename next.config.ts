import type { NextConfig } from "next";
import { getDeploymentIndexingHeaders } from "./src/config/deployment-policy";
import { imageRemotePatterns } from "./src/config/image-remote-patterns";

const nextConfig: NextConfig = {
  // Allows validation builds to avoid colliding with an active .next dev server.
  distDir: process.env.ADM_NEXT_DIST_DIR || ".next",
  images: {
    remotePatterns: imageRemotePatterns,
  },
  turbopack: {
    root: process.cwd(),
  },
  async headers() {
    return [
      {
        // The Insights archive contains public CMS content and is safe to keep
        // in a private browser cache as long as every reuse revalidates it.
        // This preserves CMS freshness while avoiding `no-store`'s BFCache cost.
        source: "/blogs",
        headers: [
          { key: "Cache-Control", value: "private, no-cache, must-revalidate" },
        ],
      },
      {
        source: "/(.*)",
        headers: [
          {
            key: "Strict-Transport-Security",
            value: "max-age=31536000",
          },
          {
            key: "X-Frame-Options",
            value: "SAMEORIGIN",
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Permissions-Policy",
            value: "geolocation=(), microphone=(), camera=()",
          },
          ...getDeploymentIndexingHeaders(process.env.VERCEL_ENV),
        ],
      },
    ];
  },
};

export default nextConfig;
