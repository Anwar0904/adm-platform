import { notFound } from "next/navigation";
import { CANONICAL_SITE_URL } from "@/config/site";
import { canonicalUrl, createPublicMetadata, isValidPublicSlug, publicRobotsDirective, serializeJsonLd } from "@/lib/seo/metadata";

import { connectDB } from "@/lib/db";
import PublicContentService from "@/services/public-content.service";
import { normalizeBlog, type ApiBlog } from "@/lib/api/blog";

import BlogHero from "@/components/blog-detail/blog-hero";
import ArticleLayout from "@/components/blog-detail/article-layout";
import AuthorCard from "@/components/blog-detail/author-card";
import ShareSection from "@/components/blog-detail/share-section";
import BlogFinalCTASection from "@/components/blog/BlogFinalCTASection";
import RelatedArticles from "@/components/blog-detail/related-articles";
import { articleHeadings } from "@/lib/content/sanitize-html";
import { ApiError } from "@/lib/api/api-error";
import ReducedMotionProvider from "@/components/ReducedMotionProvider";
import { createBreadcrumbListJsonLd } from "@/lib/seo/structured-data";


interface Props {
    params: Promise<{
        slug: string;
    }>;
}

export async function generateMetadata({
    params,
}: Props) {
    const { slug } = await params;
    const unavailableMetadata = createPublicMetadata({
        title: "Article unavailable | Arazi Digital Media",
        description: "This article is currently unavailable.",
        pathname: "/blogs",
        robots: { index: false, follow: true },
    });
    if (!isValidPublicSlug(slug)) return unavailableMetadata;

    let record;

    try {
        await connectDB();
        record = await PublicContentService.getBlogBySlug(slug, { trackView: false });
    } catch {
        return unavailableMetadata;
    }

    if (!record) return unavailableMetadata;

    const source = record.toJSON() as unknown as ApiBlog;
    const blog = normalizeBlog(source);

    if (!blog) return unavailableMetadata;

    const authorName = typeof source.author === "object" && source.author ? source.author.name : undefined;
    const sourceImage = typeof source.seo?.ogImage === "object" && source.seo.ogImage
        ? source.seo.ogImage.url ?? source.seo.ogImage.path
        : undefined;
    return createPublicMetadata({
        title: blog.seoTitle || blog.title,
        description: blog.metaDescription || blog.excerpt,
        pathname: `/blogs/${encodeURIComponent(blog.slug)}`,
        canonicalOverride: source.seo?.canonicalUrl,
        image: sourceImage || blog.featuredImage,
        openGraphTitle: source.seo?.ogTitle || blog.title,
        openGraphDescription: source.seo?.ogDescription || blog.metaDescription || blog.excerpt,
        type: "article",
        robots: publicRobotsDirective(source.seo?.robots),
        authors: authorName ? [{ name: authorName }] : undefined,
        publishedTime: blog.publishedAt || undefined,
        updatedTime: blog.updatedAt || undefined,
        tags: blog.tags,
    });
}

export default async function BlogDetailsPage({
    params,
}: Props) {
    const { slug } =
        await params;

    if (!isValidPublicSlug(slug)) notFound();

    let record;
    try {
        await connectDB();
        record = await PublicContentService.getBlogBySlug(slug);
    } catch (error) {
        if (error instanceof ApiError && error.statusCode === 404) notFound();
        throw error;
    }

    const blog = normalizeBlog(record.toJSON() as unknown as ApiBlog);
    const article = articleHeadings(blog.content);
    blog.content = article.html;
    blog.tableOfContents = article.tableOfContents;

    const source = record.toJSON() as unknown as ApiBlog;
    const authorName = typeof source.author === "object" && source.author ? source.author.name : undefined;
    const articleUrl = canonicalUrl(`/blogs/${encodeURIComponent(blog.slug)}`, source.seo?.canonicalUrl);
    const articleJsonLd: Record<string, unknown> = {
        "@context": "https://schema.org",
        "@type": "BlogPosting",
        "@id": `${articleUrl}#article`,
        headline: blog.title,
        description: blog.metaDescription || blog.excerpt,
        image: blog.featuredImage,
        mainEntityOfPage: {
            "@type": "WebPage",
            "@id": articleUrl,
        },
        publisher: { "@id": `${new URL(CANONICAL_SITE_URL).origin}/#organization` },
    };
    if (blog.publishedAt) articleJsonLd.datePublished = blog.publishedAt;
    if (blog.updatedAt) articleJsonLd.dateModified = blog.updatedAt;
    if (authorName) articleJsonLd.author = { "@type": "Person", name: authorName };
    const breadcrumbJsonLd = createBreadcrumbListJsonLd([
        { name: "Home", url: `${new URL(CANONICAL_SITE_URL).origin}/` },
        { name: "Insights", url: `${new URL(CANONICAL_SITE_URL).origin}/blogs` },
        { name: blog.title, url: articleUrl },
    ]);

    const relatedResult = await PublicContentService.getBlogs({
        page: 1,
        limit: 4,
    });
    const related = relatedResult.blogs
        .map((item) => normalizeBlog(item.toJSON() as unknown as ApiBlog))
        .filter((item) => item.slug !== slug);

    return (
        <ReducedMotionProvider>
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(articleJsonLd) }} />
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: breadcrumbJsonLd }} />
            <BlogHero
                blog={blog}
            />

            <ArticleLayout
                blog={blog}
            />

            <AuthorCard
                author={
                    blog.author
                }
            />

            <ShareSection
                blog={blog}
            />

            <RelatedArticles
                blogs={related}
            />

            <BlogFinalCTASection />
        </ReducedMotionProvider>
    );
}
