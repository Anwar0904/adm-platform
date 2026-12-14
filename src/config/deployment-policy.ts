import type { Metadata, MetadataRoute } from "next";

const privatePaths = [
  "/admin",
  "/api",
  "/auth",
  "/checkout",
  "/*.json$",
  "/*?*",
];

export function getDeploymentIndexingHeaders(vercelEnv: string | undefined) {
  return vercelEnv === "preview"
    ? [{ key: "X-Robots-Tag", value: "noindex, nofollow" }]
    : [];
}

export function getRootRobotsMetadata(vercelEnv: string | undefined): Metadata["robots"] {
  if (vercelEnv === "preview") {
    return {
      index: false,
      follow: false,
      googleBot: {
        index: false,
        follow: false,
        noimageindex: true,
      },
    };
  }

  return {
    index: true,
    follow: true,
    nocache: false,
    googleBot: {
      index: true,
      follow: true,
      noimageindex: false,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  };
}

export function getRobotsRoute(siteUrl: string, vercelEnv: string | undefined): MetadataRoute.Robots {
  const normalizedSiteUrl = siteUrl.replace(/\/+$/, "");
  const publicRules = {
    userAgent: "*",
    allow: ["/"],
    disallow: privatePaths,
  };

  if (vercelEnv === "preview") {
    // Keep public pages crawlable so crawlers can observe the Preview noindex header.
    return { rules: [publicRules] };
  }

  return {
    rules: [
      publicRules,
      {
        userAgent: "AdsBot-Google",
        allow: ["/"],
      },
    ],
    sitemap: [`${normalizedSiteUrl}/sitemap.xml`, `${normalizedSiteUrl}/cms-sitemap.xml`],
    host: normalizedSiteUrl,
  };
}
