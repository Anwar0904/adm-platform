import { connectDB } from "@/lib/db";
import publicContentService from "@/services/public-content.service";
import { createPublicMetadata } from "@/lib/seo/metadata";
import LatestBlogsSection, { type Blog } from "@/components/home/LatestBlogsSection";

export const dynamic = "force-dynamic";

export const metadata = createPublicMetadata({
    title: "Insights on Technology, Marketing, AI & Data | Arazi Digital Media",
    description: "Read ADM insights on technology, digital marketing, artificial intelligence and data, with practical ideas for digital teams.",
    pathname: "/blogs",
    openGraphDescription: "Practical perspectives from Arazi Digital Media on technology, marketing, AI and data.",
});

export default async function BlogPage() {
    let initialBlogs: Blog[] = [];
    let initialTotalPages = 1;
    let initialError: string | null = null;

    try {
        await connectDB();
        const result = await publicContentService.getBlogs({ page: 1, limit: 12 });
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

        initialTotalPages = result.pagination.totalPages;
    } catch {
        initialError = "Insights are temporarily unavailable. Please try again later.";
    }

    return (
        <main>
            <LatestBlogsSection
                variant="page"
                initialBlogs={initialBlogs}
                initialTotalPages={initialTotalPages}
                initialError={initialError}
            />
        </main>
    );
}
