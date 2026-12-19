import type { Metadata } from "next";
import { isIP } from "node:net";

import { CANONICAL_SITE_URL } from "@/config/site";
import { getRootRobotsMetadata } from "@/config/deployment-policy";

const BRAND = "Arazi Digital Media";
const DEFAULT_SOCIAL_IMAGE = "/home/team.jpeg";
type SimpleRobotsDirective = { index?: boolean; follow?: boolean };

export type PublicMetadataInput = {
  title: string;
  description: string;
  pathname: string;
  canonicalPage?: number;
  canonicalOverride?: string | null;
  image?: string | null;
  openGraphTitle?: string | null;
  openGraphDescription?: string | null;
  type?: "website" | "article";
  robots?: SimpleRobotsDirective | string | null;
  authors?: Metadata["authors"];
  publishedTime?: string;
  updatedTime?: string;
  tags?: string[];
  keywords?: string[];
};

function siteOrigin() {
  return new URL(CANONICAL_SITE_URL).origin;
}

export function canonicalUrl(pathname: string, override?: string | null) {
  if (override?.trim()) {
    try {
      const candidate = new URL(override.trim(), `${siteOrigin()}/`);
      const hostname = candidate.hostname.toLowerCase().replace(/\.$/, "");
      const blockedSuffixes = [".local", ".localhost", ".internal", ".test", ".invalid"];
      const isPublicHostname = hostname.includes(".") && isIP(hostname) === 0 &&
        hostname !== "localhost" && !blockedSuffixes.some((suffix) => hostname.endsWith(suffix));
      if (candidate.protocol === "https:" && !candidate.username && !candidate.password && isPublicHostname) {
        const safePath = pathname.split(/[?#]/, 1)[0];
        const normalizedPath = `/${safePath.split("/").filter(Boolean).join("/")}`;
        const expectedPath = normalizedPath === "/" ? "/" : normalizedPath.replace(/\/+$/, "");
        // First-party overrides are useful for host aliases on this exact
        // route, but must not collapse an editorial page onto another page
        // (for example, a CMS article canonicalized to the homepage).
        if (hostname === "arazidigitalmedia.com" || hostname === "www.arazidigitalmedia.com") {
          const candidatePath = candidate.pathname === "/" ? "/" : candidate.pathname.replace(/\/+$/, "");
          if (candidatePath !== expectedPath) return canonicalUrl(pathname);
          candidate.host = new URL(siteOrigin()).host;
        }
        candidate.search = "";
        candidate.hash = "";
        if (candidate.pathname !== "/") candidate.pathname = candidate.pathname.replace(/\/+$/, "");
        return candidate.toString();
      }
    } catch {
      // Invalid editorial values fall back to the route's verified canonical.
    }
  }

  const safePath = pathname.split(/[?#]/, 1)[0];
  const normalizedPath = `/${safePath.split("/").filter(Boolean).join("/")}`;
  return `${siteOrigin()}${normalizedPath === "/" ? "/" : normalizedPath}`;
}

export function isValidPublicSlug(slug: string) {
  return Boolean(
    slug.trim() &&
      slug.length <= 200 &&
      !/[\\/?#\u0000-\u001f\u007f]/.test(slug) &&
      slug === slug.trim()
  );
}

export function publicRobotsDirective(value?: string | null): SimpleRobotsDirective {
  const tokens = new Set((value ?? "index,follow").split(/[\s,]+/).map((token) => token.trim().toLowerCase()).filter(Boolean));
  const noIndex = tokens.has("noindex") || tokens.has("none");
  const noFollow = tokens.has("nofollow") || tokens.has("none");

  return { index: !noIndex, follow: !noFollow };
}

export function resolvePublicRobots(
  vercelEnv: string | undefined,
  requested?: SimpleRobotsDirective | string | null,
): Metadata["robots"] {
  if (vercelEnv === "preview") return getRootRobotsMetadata(vercelEnv);
  let directives: SimpleRobotsDirective;
  if (typeof requested === "string") {
    directives = publicRobotsDirective(requested);
  } else if (requested !== undefined && requested !== null) {
    directives = requested;
  } else {
    directives = publicRobotsDirective();
  }
  const index = directives.index !== false;
  const follow = directives.follow !== false;
  return {
    index,
    follow,
    googleBot: {
      index,
      follow,
      noimageindex: false,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  };
}

function safeSocialImage(value?: string | null) {
  if (!value?.trim()) return DEFAULT_SOCIAL_IMAGE;
  try {
    const image = new URL(value.trim(), `${siteOrigin()}/`);
    if (image.protocol !== "https:" || image.username || image.password) return DEFAULT_SOCIAL_IMAGE;
    return image.toString();
  } catch {
    return DEFAULT_SOCIAL_IMAGE;
  }
}

export function createPublicMetadata(input: PublicMetadataInput): Metadata {
  const url = canonicalUrl(input.pathname, input.canonicalOverride);
  const canonical = new URL(url);
  if (Number.isInteger(input.canonicalPage) && (input.canonicalPage ?? 1) > 1) {
    canonical.searchParams.set("page", String(input.canonicalPage));
  }
  const canonicalHref = canonical.toString();
  const image = safeSocialImage(input.image);
  const title = input.title.trim() || BRAND;
  const description = input.description.trim();

  return {
    title: { absolute: title },
    description,
    ...(input.keywords?.length ? { keywords: input.keywords } : {}),
    alternates: { canonical: canonicalHref },
    robots: resolvePublicRobots(process.env.VERCEL_ENV, input.robots),
    ...(input.authors ? { authors: input.authors } : {}),
    openGraph: {
      type: input.type ?? "website",
      locale: "en_US",
      siteName: BRAND,
      url: canonicalHref,
      title: input.openGraphTitle?.trim() || title,
      description: input.openGraphDescription?.trim() || description,
      images: [{ url: image, width: 1200, height: 630, alt: title }],
      ...(input.publishedTime ? { publishedTime: input.publishedTime } : {}),
      ...(input.updatedTime ? { modifiedTime: input.updatedTime } : {}),
      ...(input.tags?.length ? { tags: input.tags } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: input.openGraphTitle?.trim() || title,
      description: input.openGraphDescription?.trim() || description,
      images: [image],
    },
  };
}

export function serializeJsonLd(value: unknown) {
  return JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

export function organizationAndWebsiteJsonLd() {
  const origin = siteOrigin();
  return serializeJsonLd({
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${origin}/#organization`,
        name: BRAND,
        url: `${origin}/`,
        description: "Arazi Digital Media brings together Technology, Marketing, AI and Data as connected capabilities.",
        slogan: "Building What's Next for the Digital Economy.",
        logo: `${origin}/logo.png`,
      },
      {
        "@type": "WebSite",
        "@id": `${origin}/#website`,
        url: `${origin}/`,
        name: BRAND,
        publisher: { "@id": `${origin}/#organization` },
        inLanguage: "en",
      },
    ],
  });
}
