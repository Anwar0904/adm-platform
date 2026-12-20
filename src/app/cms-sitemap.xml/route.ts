import { connectDB } from "@/lib/db";
import { createDynamicSitemapEntries, renderSitemapXml } from "@/lib/seo/sitemap-content";
import { collectSitemapPages } from "@/lib/seo/sitemap-pagination";
import CareerService from "@/services/career.service";
import PublicContentService from "@/services/public-content.service";

export const runtime = "nodejs";

const PAGE_SIZE = 1_000;
const MAX_URLS = 50_000;

export async function GET(): Promise<Response> {
  try {
    await connectDB();
    const [blogsFirst, servicesFirst, careers, pagesFirst, industriesFirst] = await Promise.all([
      PublicContentService.getBlogs({ page: 1, limit: PAGE_SIZE }),
      PublicContentService.getServices({ page: 1, limit: PAGE_SIZE }),
      CareerService.getPublicCareers({ limit: MAX_URLS + 1 }),
      PublicContentService.getPages({ page: 1, limit: PAGE_SIZE }),
      PublicContentService.getIndustryDiscoveryRecords({ page: 1, limit: PAGE_SIZE }),
    ]);
    if (blogsFirst.pagination.total + servicesFirst.pagination.total + careers.length + pagesFirst.pagination.total + industriesFirst.pagination.total > MAX_URLS) {
      throw new Error("CMS sitemap exceeds the 50,000 URL protocol limit.");
    }
    const [blogs, services, pages, industries] = await Promise.all([
      collectSitemapPages(
        async (page, limit) => {
          const result = await PublicContentService.getBlogs({ page, limit });
          return { pagination: result.pagination, records: result.blogs };
        },
        { pagination: blogsFirst.pagination, records: blogsFirst.blogs },
        {
          pageSize: PAGE_SIZE,
          maxRecords: MAX_URLS,
          recordKey: (blog) => blog.slug,
        }
      ),
      collectSitemapPages(
        async (page, limit) => {
          const result = await PublicContentService.getServices({ page, limit });
          return { pagination: result.pagination, records: result.services };
        },
        { pagination: servicesFirst.pagination, records: servicesFirst.services },
        {
          pageSize: PAGE_SIZE,
          maxRecords: MAX_URLS,
          recordKey: (service) => service.slug,
        }
      ),
      collectSitemapPages(
        async (page, limit) => {
          const result = await PublicContentService.getPages({ page, limit });
          return { pagination: result.pagination, records: result.pages };
        },
        { pagination: pagesFirst.pagination, records: pagesFirst.pages },
        {
          pageSize: PAGE_SIZE,
          maxRecords: MAX_URLS,
          recordKey: (page) => page.slug,
        }
      ),
      collectSitemapPages(
        async (page, limit) => {
          const result = await PublicContentService.getIndustryDiscoveryRecords({ page, limit });
          return { pagination: result.pagination, records: result.industries };
        },
        { pagination: industriesFirst.pagination, records: industriesFirst.industries },
        {
          pageSize: PAGE_SIZE,
          maxRecords: MAX_URLS,
          recordKey: (industry) => industry.slug,
        }
      ),
    ]);

    return new Response(
      renderSitemapXml(
        createDynamicSitemapEntries(blogs, services, careers, pages, industries)
      ),
      {
        headers: {
          "Content-Type": "application/xml; charset=utf-8",
          "Cache-Control": "no-store",
        },
      }
    );
  } catch {
    // The core /sitemap.xml remains available. Do not cache a partial or stale
    // CMS sitemap when the database cannot confirm current publication state.
    console.error("CMS sitemap generation failed; database unavailable.");
    return Response.json(
      { error: "CMS sitemap temporarily unavailable." },
      { status: 503, headers: { "Cache-Control": "no-store", "Retry-After": "60" } }
    );
  }
}
