import type { MetadataRoute } from "next";
import { CANONICAL_SITE_URL } from "@/config/site";
import { createStaticSitemapEntries } from "@/lib/seo/sitemap";
import {
  createPublishedContentSitemapEntries,
  type SitemapContentRecord,
  uniqueSitemapEntries,
} from "@/lib/seo/sitemap";

export function getSitemapContentRecords(value: unknown): SitemapContentRecord[] {
  if (!Array.isArray(value)) return [];

  return value.filter((item): item is SitemapContentRecord => {
    if (typeof item !== "object" || item === null) return false;
    const record = item as Record<string, unknown>;
    const seoRecord = record.seo && typeof record.seo === "object"
      ? record.seo as Record<string, unknown>
      : undefined;
    const validDate = (date: unknown) =>
      date === undefined || date instanceof Date || typeof date === "string";

    return (
      typeof record.slug === "string" &&
      typeof record.status === "string" &&
      validDate(record.createdAt) &&
      validDate(record.updatedAt) &&
      (!seoRecord ||
        (seoRecord.canonicalUrl === undefined || typeof seoRecord.canonicalUrl === "string") &&
        (seoRecord.robots === undefined || typeof seoRecord.robots === "string"))
    );
  });
}

export function createDynamicSitemapEntries(
  blogs: unknown,
  services: unknown,
  careers: Array<{
    slug: string;
    updatedAt?: Date | string | null;
    seo?: { canonicalUrl?: string; robots?: string };
  }>,
  pages: unknown = [],
  industries: unknown = [],
): MetadataRoute.Sitemap {
  const blogRoutes = createPublishedContentSitemapEntries(
    CANONICAL_SITE_URL,
    "blogs",
    getSitemapContentRecords(blogs),
    "weekly",
    0.7
  );
  const serviceRoutes = createPublishedContentSitemapEntries(
    CANONICAL_SITE_URL,
    "services",
    getSitemapContentRecords(services),
    "monthly",
    0.8
  );
  const pageRoutes = createPublishedContentSitemapEntries(
    CANONICAL_SITE_URL,
    "pages",
    getSitemapContentRecords(pages),
    "monthly",
    0.6
  );
  const industryRoutes = createPublishedContentSitemapEntries(
    CANONICAL_SITE_URL,
    "industries",
    getSitemapContentRecords(industries),
    "monthly",
    0.6
  );
  const careerRoutes = createPublishedContentSitemapEntries(
    CANONICAL_SITE_URL,
    "careers",
    careers.map((career) => ({
      slug: career.slug,
      updatedAt: career.updatedAt ?? undefined,
      status: "published",
      seo: career.seo,
    })),
    "weekly",
    0.6,
  );

  const staticUrls = new Set(createStaticSitemapEntries(CANONICAL_SITE_URL).map((entry) => entry.url));
  return uniqueSitemapEntries([...blogRoutes, ...serviceRoutes, ...careerRoutes, ...pageRoutes, ...industryRoutes])
    .filter((entry) => !staticUrls.has(entry.url));
}

function parseSitemapDate(value: Date | string | null | undefined): Date | undefined {
  if (value === undefined || value === null) return undefined;
  const date = value instanceof Date ? value : new Date(value);
  const timestamp = date.getTime();
  if (!Number.isFinite(timestamp)) return undefined;
  const year = date.getUTCFullYear();
  return year >= 1970 && year <= 9999 ? date : undefined;
}

function formatSitemapDate(value: Date | string | undefined): string | undefined {
  const date = parseSitemapDate(value);
  return date?.toISOString();
}

function escapeXml(value: string): string {
  return value.replace(/[<>&'\"]/g, (character) => {
    const entities: Record<string, string> = {
      "<": "&lt;",
      ">": "&gt;",
      "&": "&amp;",
      "'": "&apos;",
      '\"': "&quot;",
    };
    return entities[character];
  });
}

export function renderSitemapXml(entries: MetadataRoute.Sitemap): string {
  const urls = entries
    .map(({ url, lastModified }) => {
      const safeLastModified = formatSitemapDate(lastModified);
      const lastmod = safeLastModified
        ? `<lastmod>${escapeXml(safeLastModified)}</lastmod>`
        : "";
      return `<url><loc>${escapeXml(url)}</loc>${lastmod}</url>`;
    })
    .join("");

  return `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`;
}
