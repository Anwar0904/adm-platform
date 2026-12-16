import { cache } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import ReactMarkdown from "react-markdown";
import type { Metadata } from "next";

import { CANONICAL_SITE_URL } from "@/config/site";
import { ApiError } from "@/lib/api/api-error";
import {
  canonicalUrl,
  createPublicMetadata,
  isValidPublicSlug,
  publicRobotsDirective,
  serializeJsonLd,
} from "@/lib/seo/metadata";
import { connectDB } from "@/lib/db";
import PublicContentService from "@/services/public-content.service";

type RouteProps = { params: Promise<{ slug: string }> };

const getPublicPage = cache(async (slug: string) => {
  await connection();
  await connectDB();
  return PublicContentService.getPageBySlug(slug);
});

function plainText(value: string) {
  return value
    .replace(/<[^>]*>/g, " ")
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[`*_>#~-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function imageUrl(value: unknown): string | undefined {
  if (typeof value === "string") return value;
  if (!value || typeof value !== "object") return undefined;
  const image = value as { url?: unknown; path?: unknown; secureUrl?: unknown };
  for (const candidate of [image.url, image.secureUrl, image.path]) {
    if (typeof candidate === "string" && candidate.trim()) return candidate;
  }
  return undefined;
}

function normalizePage(input: unknown) {
  if (!input || typeof input !== "object") return null;
  const page = input as Record<string, unknown>;
  const seo = page.seo && typeof page.seo === "object"
    ? page.seo as Record<string, unknown>
    : {};
  const title = typeof page.title === "string" ? page.title.trim() : "";
  const slug = typeof page.slug === "string" ? page.slug.trim() : "";
  if (!title || !isValidPublicSlug(slug)) return null;

  const content = typeof page.content === "string" ? page.content : "";
  const excerpt = typeof page.excerpt === "string" ? page.excerpt.trim() : "";
  const description = typeof seo.metaDescription === "string" && seo.metaDescription.trim()
    ? seo.metaDescription.trim()
    : excerpt || plainText(content).slice(0, 160) || `${title} | Arazi Digital Media`;

  return {
    title,
    slug,
    content,
    excerpt,
    description,
    seo,
    image: imageUrl(seo.ogImage) ?? imageUrl(page.featuredImage),
  };
}

function getMetadata(page: NonNullable<ReturnType<typeof normalizePage>>): Metadata {
  return createPublicMetadata({
    title: typeof page.seo.metaTitle === "string" && page.seo.metaTitle.trim()
      ? page.seo.metaTitle.trim()
      : `${page.title} | Arazi Digital Media`,
    description: page.description,
    pathname: `/pages/${encodeURIComponent(page.slug)}`,
    canonicalOverride: typeof page.seo.canonicalUrl === "string" ? page.seo.canonicalUrl : undefined,
    image: page.image,
    openGraphTitle: typeof page.seo.ogTitle === "string" ? page.seo.ogTitle : undefined,
    openGraphDescription: typeof page.seo.ogDescription === "string" ? page.seo.ogDescription : undefined,
    robots: publicRobotsDirective(typeof page.seo.robots === "string" ? page.seo.robots : undefined),
  });
}

export async function generateMetadata({ params }: RouteProps): Promise<Metadata> {
  const { slug } = await params;
  if (!isValidPublicSlug(slug)) {
    return createPublicMetadata({
      title: "Page unavailable | Arazi Digital Media",
      description: "This page is currently unavailable.",
      pathname: "/pages",
      robots: { index: false, follow: false },
    });
  }

  try {
    const page = normalizePage(await getPublicPage(slug));
    return page
      ? getMetadata(page)
      : createPublicMetadata({
        title: "Page unavailable | Arazi Digital Media",
        description: "This page is currently unavailable.",
        pathname: `/pages/${encodeURIComponent(slug)}`,
        robots: { index: false, follow: false },
      });
  } catch {
    return createPublicMetadata({
      title: "Page unavailable | Arazi Digital Media",
      description: "This page is currently unavailable.",
      pathname: `/pages/${encodeURIComponent(slug)}`,
      robots: { index: false, follow: false },
    });
  }
}

export default async function PublicCmsPage({ params }: RouteProps) {
  const { slug } = await params;
  if (!isValidPublicSlug(slug)) notFound();

  let page;
  try {
    page = normalizePage(await getPublicPage(slug));
  } catch (error) {
    if (error instanceof ApiError && error.statusCode === 404) notFound();
    throw error;
  }
  if (!page) notFound();

  const canonical = canonicalUrl(`/pages/${encodeURIComponent(page.slug)}`, typeof page.seo.canonicalUrl === "string" ? page.seo.canonicalUrl : undefined);
  const pageJsonLd = serializeJsonLd({
    "@context": "https://schema.org",
    "@type": "WebPage",
    "@id": `${canonical}#webpage`,
    url: canonical,
    name: page.title,
    description: page.description,
    isPartOf: { "@id": `${CANONICAL_SITE_URL}/#website` },
  });

  return (
    <article className="mx-auto max-w-4xl px-5 py-12 text-text sm:px-8 sm:py-16 lg:px-12 lg:py-20">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: pageJsonLd }} />
      <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">{page.title}</h1>
      {page.excerpt ? <p className="mt-5 max-w-3xl text-lg leading-8 text-text-muted">{page.excerpt}</p> : null}
      <div className="prose prose-invert mt-10 max-w-none prose-headings:scroll-mt-24 prose-a:text-brand-300 prose-img:rounded-2xl">
        <ReactMarkdown>{page.content}</ReactMarkdown>
      </div>
    </article>
  );
}
