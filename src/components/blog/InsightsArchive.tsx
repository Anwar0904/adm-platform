import Image from "next/image";
import Link from "next/link";
import { CalendarDays, Newspaper } from "lucide-react";
import { getBlogPaginationHrefs } from "@/lib/seo/blog-pagination";

export type InsightsArchiveBlog = {
  _id: string;
  title: string;
  slug: string;
  excerpt?: string;
  featuredImage?: string | null;
  category?: string;
  publishedAt?: string;
  createdAt?: string;
};

type InsightsArchiveProps = {
  blogs: InsightsArchiveBlog[];
  page: number;
  totalPages: number;
  error?: string | null;
};

function formatDate(value?: string) {
  if (!value) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime())
    ? null
    : parsed.toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" });
}

export default function InsightsArchive({ blogs, page, totalPages, error }: InsightsArchiveProps) {
  const pagination = getBlogPaginationHrefs(page, totalPages);
  const priorityImageIndex = blogs.findIndex((blog) => Boolean(blog.featuredImage));
  return (
    <section className="section-shell bg-slate-950/80">
      <div className="container px-4 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col gap-4 sm:mb-14 md:mb-16 lg:mb-10 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
            <span className="section-kicker">ADM Insights</span>
            <h1 className="section-title mt-2 sm:mt-4">Ideas across Technology, Marketing, AI &amp; Data</h1>
            <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-300 sm:mt-2 sm:text-base sm:leading-7 md:text-lg md:leading-8">
              Browse published ADM articles and perspectives across digital capabilities.
            </p>
          </div>
        </div>

        {error ? (
          <p role="status" className="rounded-3xl border border-red-500/30 bg-red-500/10 p-8 text-center text-sm font-medium text-red-200">{error}</p>
        ) : blogs.length === 0 ? (
          <div className="rounded-3xl border border-white/10 bg-slate-900/80 p-12 text-center">
            <h2 className="text-xl font-bold text-white">No articles available yet</h2>
            <p className="mt-2 text-sm text-slate-300">Published articles will appear here when available.</p>
          </div>
        ) : (
          <div className="grid gap-6 sm:gap-7 lg:grid-cols-3">
            {blogs.map((blog, index) => {
              const date = formatDate(blog.publishedAt ?? blog.createdAt);
              return (
                <article key={blog._id} className="group flex h-full flex-col overflow-hidden rounded-3xl border border-white/10 bg-slate-900/80 shadow-[0_18px_45px_rgba(2,6,23,0.5)] transition-all duration-500 hover:-translate-y-2 hover:border-blue-400/30 hover:shadow-[0_22px_55px_rgba(37,99,235,0.16)]">
                  <Link href={`/blogs/${blog.slug}`} className="block" aria-label={`Read ${blog.title}`}>
                    <div className="relative h-44 overflow-hidden sm:h-48 lg:h-52">
                      {blog.featuredImage ? (
                        <Image src={blog.featuredImage} alt={blog.title} fill sizes="(max-width: 640px) calc(100vw - 3.5rem), (max-width: 1024px) 50vw, 33vw" quality={index === priorityImageIndex ? 65 : 75} loading={index === priorityImageIndex ? "eager" : "lazy"} fetchPriority={index === priorityImageIndex ? "high" : undefined} className="object-cover transition duration-700 group-hover:scale-105" />
                      ) : (
                        <div aria-hidden="true" className="flex h-full items-center justify-center bg-gradient-to-br from-slate-950 via-slate-900 to-emerald-950">
                          <Newspaper className="h-10 w-10 text-emerald-300/80" strokeWidth={1.4} />
                        </div>
                      )}
                      <div className="absolute inset-0 bg-linear-to-t from-black/40 via-transparent to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
                    </div>
                  </Link>
                  <div className="flex flex-1 flex-col space-y-4 p-5 sm:p-6">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <span className="rounded-full bg-blue-500/10 px-2.5 py-1 text-[11px] font-semibold text-blue-200 sm:px-3 sm:text-xs">{blog.category || "Insights"}</span>
                      {date && <time dateTime={blog.publishedAt ?? blog.createdAt} className="flex items-center gap-1.5 text-[11px] text-slate-400 sm:text-xs"><CalendarDays className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />{date}</time>}
                    </div>
                    <Link href={`/blogs/${blog.slug}`}>
                      <h2 className="text-lg font-bold leading-snug text-white transition group-hover:text-blue-300 sm:text-xl">{blog.title}</h2>
                    </Link>
                    {blog.excerpt && <p className="line-clamp-3 text-sm leading-6 text-slate-300 sm:text-[15px]">{blog.excerpt}</p>}
                    <div className="mt-auto pt-1">
                      <Link href={`/blogs/${blog.slug}`} className="inline-flex items-center gap-2 text-sm font-semibold text-blue-300 transition-all group-hover:gap-3">Read Article<span aria-hidden="true">→</span></Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {!error && totalPages > 1 && (
          <nav aria-label="Insights pagination" className="mt-10 flex items-center justify-center gap-4">
            {pagination.previous ? <Link href={pagination.previous} className="inline-flex min-h-11 items-center rounded-xl border border-white/15 px-4 text-sm font-semibold text-white transition hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300">Previous</Link> : <span aria-hidden="true" className="min-h-11 px-4" />}
            <span className="text-sm text-slate-300">Page {page} of {totalPages}</span>
            {pagination.next ? <Link href={pagination.next} className="inline-flex min-h-11 items-center rounded-xl border border-white/15 px-4 text-sm font-semibold text-white transition hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300">Next</Link> : <span aria-hidden="true" className="min-h-11 px-4" />}
          </nav>
        )}
      </div>
    </section>
  );
}
