import { connectDB } from "@/lib/db";
import publicContentService from "@/services/public-content.service";
import { createPublicMetadata } from "@/lib/seo/metadata";
import InsightsArchive, { type InsightsArchiveBlog } from "@/components/blog/InsightsArchive";
import { redirect } from "next/navigation";
import { getBlogPageRedirect } from "@/lib/seo/blog-pagination";

export const dynamic = "force-dynamic";

const blogMetadata = {
    title: "Insights on Technology, Marketing, AI & Data | Arazi Digital Media",
    description: "Read ADM insights on technology, digital marketing, artificial intelligence and data, with practical ideas for digital teams.",
    pathname: "/blogs",
    openGraphDescription: "Practical perspectives from Arazi Digital Media on technology, marketing, AI and data.",
};

export async function generateMetadata({ searchParams }: BlogPageProps) {
    const { page } = await searchParams;
    const requestedPage = Array.isArray(page) ? page[0] : page;
    const pageNumber = requestedPage && /^[1-9]\d{0,3}$/.test(requestedPage) ? Number(requestedPage) : 1;
    return createPublicMetadata({ ...blogMetadata, canonicalPage: pageNumber });
}

type BlogPageProps = { searchParams: Promise<{ page?: string | string[] }> };

export default async function BlogPage({ searchParams }: BlogPageProps) {
    const params = await searchParams;
    const rawPage = Array.isArray(params.page) ? params.page[0] : params.page;
    const requestedPage = rawPage && /^[1-9]\d{0,3}$/.test(rawPage) ? Number(rawPage) : 1;
    let initialBlogs: InsightsArchiveBlog[] = [];
    let initialTotalPages = 1;
    let initialError: string | null = null;
    let redirectTarget: string | null = null;

    try {
        await connectDB();
        const result = await publicContentService.getBlogs({ page: requestedPage, limit: 12 });
        initialTotalPages = result.pagination.totalPages;
        redirectTarget = getBlogPageRedirect(requestedPage, initialTotalPages);
        if (!redirectTarget) {
            initialBlogs = result.blogs.map((record) => {
                const blog = record as typeof record & {
                    featuredImage?: { url?: string } | null;
                    category?: { name?: string; title?: string } | null;
                };

                return {
                    _id: blog._id.toString(),
                    title: blog.title,
                    slug: blog.slug,
                    excerpt: blog.excerpt ?? "",
                    featuredImage: blog.featuredImage?.url ?? null,
                    category: blog.category?.name ?? blog.category?.title ?? "Insights",
                    publishedAt: blog.publishedAt?.toISOString(),
                    createdAt: blog.createdAt?.toISOString(),
                };
            });
        }
    } catch {
        initialError = "Insights are temporarily unavailable. Please try again later.";
    }

    if (redirectTarget) redirect(redirectTarget);

    return (
        <main>
            <InsightsArchive blogs={initialBlogs} totalPages={initialTotalPages} page={requestedPage} error={initialError} />
        </main>
    );
}
