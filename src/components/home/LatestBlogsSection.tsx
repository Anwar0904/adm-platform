import { Topics } from "./Discovery";
import Link from "@/components/layout/PublicRouteLink";
import { CmsMediaImage } from "@/components/media/CmsMediaImage";
import { connectDB } from "@/lib/db";
import PublicContentService from "@/services/public-content.service";
import ui from "./editorial.module.css";

type Blog = {
  _id: string;
  title: string;
  slug: string;
  excerpt?: string;
  featuredImage?: string | { _id?: string; url?: string } | null;
  category?: string | { name?: string; title?: string };
  publishedAt?: string;
  createdAt?: string;
};

function getImageUrl(image: Blog["featuredImage"]): string | null {
  if (!image) return null;

  if (typeof image === "string") {
    return image.trim() || null;
  }

  return image.url?.trim() || null;
}

function getCategory(category: Blog["category"]): string {
  if (!category) return "Insights";

  if (typeof category === "string") {
    return category;
  }

  return category.name ?? category.title ?? "Insights";
}

function formatDate(date?: string): string | null {
  if (!date) return null;

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) {
    return null;
  }

  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
  });
}

export default async function LatestBlogsSection() {
  const result = await connectDB()
    .then(() => PublicContentService.getBlogs({ page: 1, limit: 3 }))
    .catch(() => null);
  const blogs = (result?.blogs ?? []) as unknown as Blog[];
  if (!blogs.length) return null;

  return (
    <section className={`${ui.band} bg-slate-950`} aria-labelledby="insights-heading">
      <div className={ui.wrap}>
        <div className="mb-9 flex flex-wrap items-end justify-between gap-x-6">
          <div>
            <span className={ui.label}>Insights · Field notes</span>
            <h2 id="insights-heading">Ideas you can use.</h2>
          </div>
          <Link href="/blogs" className={ui.link}>
            View all articles <span aria-hidden="true">→</span>
          </Link>
        </div>
        <Topics categories={blogs.map((blog) => getCategory(blog.category))}>
          {blogs.map((blog, index) => {
            const image = getImageUrl(blog.featuredImage);
            const compact = blogs.length === 3 && index > 0;
            const date = formatDate(blog.publishedAt ?? blog.createdAt);
            return (
              <article
                data-reveal
                key={blog.slug}
                className={blogs.length === 3 && !index ? "lg:row-span-2" : ""}
              >
                <Link
                  href={`/blogs/${encodeURIComponent(blog.slug)}`}
                  className={`group grid items-center gap-6 ${blogs.length === 1 && image ? "md:grid-cols-2" : ""} ${compact && image ? "sm:grid-cols-[30%_1fr]" : ""}`}
                >
                  {image && (
                    <div
                      className={`relative overflow-hidden rounded-2xl ${compact ? "h-[140px] sm:h-[110px]" : "h-[165px] md:h-[215px]"}`}
                    >
                      <CmsMediaImage
                        src={image}
                        alt=""
                        fill
                        loading="lazy"
                        sizes={
                          compact
                            ? "(min-width: 640px) 25vw, 100vw"
                            : "(min-width: 1280px) 650px, (min-width: 1024px) 55vw, 100vw"
                        }
                        className="object-cover"
                      />
                    </div>
                  )}
                  <div>
                    <span className="text-[14px] text-cyan-300">
                      {getCategory(blog.category)}
                      {date && ` · ${date}`}
                    </span>
                    <h3 className="mt-2 group-hover:underline">{blog.title}</h3>
                    {!compact && blog.excerpt && <p>{blog.excerpt}</p>}
                  </div>
                </Link>
              </article>
            );
          })}
        </Topics>
      </div>
    </section>
  );
}
