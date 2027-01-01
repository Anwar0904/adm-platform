import type { NextConfig } from "next";
import { getDeploymentIndexingHeaders } from "./src/config/deployment-policy";
import { imageRemotePatterns } from "./src/config/image-remote-patterns";

const nextConfig: NextConfig = {
  // Allows validation builds to avoid colliding with an active .next dev server.
  distDir: process.env.ADM_NEXT_DIST_DIR || ".next",
  images: {
    qualities: [65, 75],
    remotePatterns: imageRemotePatterns,
  },
  turbopack: {
    root: process.cwd(),
  },
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "arazidigitalmedia.com" }],
        destination: "https://www.arazidigitalmedia.com/:path*",
        permanent: true,
      },
    ];
  },
  async headers() {
    return [
      {
        // Keep the CMS-backed Insights response private and require revalidation.
        // The force-dynamic route still receives Next.js's no-store policy.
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
