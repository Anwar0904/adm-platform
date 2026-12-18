import type { MetadataRoute } from "next";

export type SitemapContentRecord = {
  slug: string;
  status: string;
  createdAt?: Date | string;
  updatedAt?: Date | string;
  seo?: {
    canonicalUrl?: string;
    robots?: string;
  };
};

const publicStaticPaths = [
  "/",
  "/about",
  "/about/leadership-governance",
  "/about/leadership-governance/leadership-board",
  "/about/leadership-governance/executive-committee",
  "/about/leadership-governance/management-committee",
  "/about/sustainability",
  "/careers",
  "/services",
  "/services/technology",
  "/services/marketing",
  "/services/ai",
  "/services/data",
  "/portfolio",
  "/industries",
  "/blogs",
  "/testimonials",
  "/contact",
  "/consultation",
  "/faqs",
  "/privacy-policy",
  "/terms",
  "/cookies",
] as const;

function normalizeBaseUrl(baseUrl: string) {
  return baseUrl.replace(/\/+$/, "");
}

export function createStaticSitemapEntries(
  baseUrl: string
): MetadataRoute.Sitemap {
  const normalizedBaseUrl = normalizeBaseUrl(baseUrl);

  return publicStaticPaths.map((path) => ({
    url: `${normalizedBaseUrl}${path}`,
  }));
}

function parseDate(value: Date | string | undefined): Date | undefined {
  if (value === undefined) return undefined;
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return undefined;
  const year = date.getUTCFullYear();
  return year >= 1970 && year <= 9999 ? date : undefined;
}

export function createPublishedContentSitemapEntries(
  baseUrl: string,
  routePrefix: string,
  records: SitemapContentRecord[],
  changeFrequency: NonNullable<MetadataRoute.Sitemap[number]["changeFrequency"]>,
  priority: number
): MetadataRoute.Sitemap {
  const normalizedBaseUrl = normalizeBaseUrl(baseUrl);
  const normalizedPrefix = `/${routePrefix.replace(/^\/+|\/+$/g, "")}`;
  const entries = new Map<string, MetadataRoute.Sitemap[number]>();

  for (const record of records) {
    const slug = record.slug.trim();
    const robots = (record.seo?.robots ?? "index,follow").toLowerCase().split(/[\s,]+/);
    if (
      record.status !== "published" ||
      !slug ||
      slug.includes("/") ||
      slug.includes("?") ||
      slug.includes("#") ||
      robots.includes("noindex") ||
      robots.includes("none")
    ) {
      continue;
    }

    const routeUrl = `${normalizedBaseUrl}${normalizedPrefix}/${encodeURIComponent(slug)}`;
    let url = routeUrl;
    if (record.seo?.canonicalUrl?.trim()) {
      try {
        const canonical = new URL(record.seo.canonicalUrl.trim(), `${normalizedBaseUrl}/`);
        if (canonical.protocol !== "https:" || canonical.username || canonical.password) continue;
        if (canonical.hostname.toLowerCase() === "arazidigitalmedia.com") {
          canonical.hostname = "www.arazidigitalmedia.com";
        }
        if (canonical.origin !== new URL(normalizedBaseUrl).origin) continue;
        canonical.search = "";
        canonical.hash = "";
        if (canonical.pathname !== "/") canonical.pathname = canonical.pathname.replace(/\/+$/, "");
        url = canonical.toString();
      } catch {
        continue;
      }
    }
    if (entries.has(url)) continue;

    // `createdAt` describes publication/creation, not the last content edit.
    const lastModified = parseDate(record.updatedAt);
    entries.set(url, {
      url,
      changeFrequency,
      priority,
      ...(lastModified ? { lastModified } : {}),
    });
  }

  return [...entries.values()];
}

export function uniqueSitemapEntries(
  entries: MetadataRoute.Sitemap
): MetadataRoute.Sitemap {
  const unique = new Map<string, MetadataRoute.Sitemap[number]>();
  for (const entry of entries) {
    if (!unique.has(entry.url)) unique.set(entry.url, entry);
  }
  return [...unique.values()];
}
