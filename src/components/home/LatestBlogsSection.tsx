"use client";

import Image from "next/image";
import Link from "@/components/layout/PublicRouteLink";
import { ArrowRight, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";

type Blog = {
    _id: string;
    title: string;
    slug: string;
    excerpt?: string;
    featuredImage?: string | { url?: string } | null;
    category?: string | { name?: string; title?: string };
    publishedAt?: string;
    createdAt?: string;
};

function getImageUrl(image: Blog["featuredImage"]): string | null {
    if (!image) return null;
    if (typeof image === "string") return image.trim() || null;
    return image.url?.trim() || null;
}

function getCategory(category: Blog["category"]): string {
    if (!category) return "Insights";
    if (typeof category === "string") return category;
    return category.name ?? category.title ?? "Insights";
}

function formatDate(date?: string): string | null {
    if (!date) return null;
    const parsed = new Date(date);
    if (Number.isNaN(parsed.getTime())) return null;
    return parsed.toLocaleDateString("en-US", {
        month: "short",
        day: "2-digit",
        year: "numeric",
    });
}

export default function LatestBlogsSection() {
    const [blogs, setBlogs] = useState<Blog[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let mounted = true;
        const controller = new AbortController();
        const timeout = window.setTimeout(() => controller.abort(), 8000);

        async function loadBlogs() {
            try {
                const response = await fetch(
                    "/api/public/blogs?page=1&limit=3",
                    {
                        method: "GET",
                        cache: "no-store",
                        signal: controller.signal,
                    },
                );
                const result = await response.json();

                if (!response.ok || result?.success === false) {
                    throw new Error(
                        result?.message ?? "Unable to load latest blogs.",
                    );
                }

                const data = result?.data;
                const items = Array.isArray(data)
                    ? data
                    : Array.isArray(data?.blogs)
                      ? data.blogs
                      : Array.isArray(data?.posts)
                        ? data.posts
                        : Array.isArray(data?.items)
                          ? data.items
                          : [];

                if (mounted) setBlogs(items.slice(0, 3));
            } catch (caughtError) {
                if (mounted) {
                    setError(
                        caughtError instanceof DOMException &&
                            caughtError.name === "AbortError"
                            ? "Latest articles took too long to load."
                            : "Latest articles are temporarily unavailable.",
                    );
                }
            } finally {
                window.clearTimeout(timeout);
                if (mounted) setLoading(false);
            }
        }

        void loadBlogs();

        return () => {
            mounted = false;
            window.clearTimeout(timeout);
            controller.abort();
        };
    }, []);

    return (
        <section className="public-section">
            <div className="public-container">
                <div className="public-section-heading">
                    <p className="public-kicker">Latest articles</p>
                    <h2>Published thinking from ADM.</h2>
                    <p>
                        Browse the most recent articles currently available on
                        the site.
                    </p>
                </div>

                {loading && (
                    <div className="public-empty" role="status">
                        <Loader2 aria-hidden="true" size={18} />
                        {" "}Loading latest articles...
                    </div>
                )}

                {!loading && error && (
                    <div className="public-empty" role="status">
                        {error}
                    </div>
                )}

                {!loading && !error && blogs.length === 0 && (
                    <div className="public-empty" role="status">
                        No articles are published yet.
                    </div>
                )}

                {!loading && !error && blogs.length > 0 && (
                    <div className="public-articles-grid">
                        {blogs.map((blog) => {
                            const image = getImageUrl(blog.featuredImage);
                            const category = getCategory(blog.category);
                            const date = formatDate(
                                blog.publishedAt ?? blog.createdAt,
                            );

                            return (
                                <article
                                    key={blog._id}
                                    className="public-article-card"
                                >
                                    {image && (
                                        <Link href={`/blogs/${blog.slug}`}>
                                            <Image
                                                src={image}
                                                alt={blog.title}
                                                width={800}
                                                height={450}
                                                sizes="(max-width: 900px) 100vw, 33vw"
                                                className="object-cover"
                                            />
                                        </Link>
                                    )}
                                    <p className="public-article-meta">
                                        {category}
                                        {date ? ` · ${date}` : ""}
                                    </p>
                                    <h3>
                                        <Link href={`/blogs/${blog.slug}`}>
                                            {blog.title}
                                        </Link>
                                    </h3>
                                    {blog.excerpt && <p>{blog.excerpt}</p>}
                                    <Link href={`/blogs/${blog.slug}`}>
                                        Read article
                                        <ArrowRight
                                            aria-hidden="true"
                                            size={17}
                                        />
                                    </Link>
                                </article>
                            );
                        })}
                    </div>
                )}

                <Link href="/blogs" className="public-button-secondary">
                    View all articles
                    <ArrowRight aria-hidden="true" size={17} />
                </Link>
            </div>
        </section>
    );
}
