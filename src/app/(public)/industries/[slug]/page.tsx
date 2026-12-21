import { cache } from "react";
import Link from "@/components/layout/PublicRouteLink";
import { notFound } from "next/navigation";
import { ApiError } from "@/lib/api/api-error";
import { connectDB } from "@/lib/db";
import { sanitizeArticleHtml } from "@/lib/content/sanitize-html";
import { canonicalUrl, createPublicMetadata, isValidPublicSlug } from "@/lib/seo/metadata";
import { createBreadcrumbListJsonLd, createIndustryJsonLd } from "@/lib/seo/structured-data";
import PublicContentService from "@/services/public-content.service";
import { CmsMediaImage } from "@/components/media/CmsMediaImage";

type Props = { params: Promise<{ slug: string }> };
type IndustryRecord = {
    title: string;
    slug: string;
    shortDescription: string;
    content: string;
    featuredImage?: unknown;
    services?: unknown[];
    technologies?: string[];
    faqs?: unknown[];
    seo?: { metaTitle?: string; metaDescription?: string; canonicalUrl?: string; ogImage?: unknown; robots?: string };
};

function asRecord(value: unknown): Record<string, unknown> {
    return value && typeof value === "object" ? value as Record<string, unknown> : {};
}

function media(value: unknown): { url: string; alt: string } | null {
    const item = asRecord(value);
    const url = typeof item.url === "string" ? item.url : typeof item.path === "string" ? item.path : "";
    return url ? { url, alt: typeof item.alt === "string" ? item.alt : "" } : null;
}

const getIndustry = cache(async (slug: string): Promise<IndustryRecord | null> => {
    if (!isValidPublicSlug(slug)) return null;
    await connectDB();
    try {
        return await PublicContentService.getIndustryBySlug(slug) as unknown as IndustryRecord;
    } catch (error) {
        if (error instanceof ApiError && error.statusCode === 404) return null;
        throw error;
    }
});

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: Props) {
    const { slug } = await params;
    const industry = await getIndustry(slug);
    if (!industry) {
        return createPublicMetadata({
            title: "Industry not found | Arazi Digital Media",
            description: "This industry page is not available.",
            pathname: `/industries/${slug}`,
            robots: { index: false, follow: false },
        });
    }
    const seo = industry.seo ?? {};
    const image = media(seo.ogImage) ?? media(industry.featuredImage);
    return createPublicMetadata({
        title: seo.metaTitle?.trim() || `${industry.title} | Arazi Digital Media`,
        description: seo.metaDescription?.trim() || industry.shortDescription,
        pathname: `/industries/${industry.slug}`,
        canonicalOverride: seo.canonicalUrl,
        image: image?.url,
        openGraphDescription: industry.shortDescription,
        robots: seo.robots,
    });
}

export default async function IndustryDetailPage({ params }: Props) {
    const { slug } = await params;
    const industry = await getIndustry(slug);
    if (!industry) notFound();

    const canonical = canonicalUrl(`/industries/${industry.slug}`, industry.seo?.canonicalUrl);
    const image = media(industry.featuredImage);
    const services = (industry.services ?? []).flatMap((value) => {
        const item = asRecord(value);
        return typeof item.title === "string" && typeof item.slug === "string"
            ? [{ title: item.title, slug: item.slug }]
            : [];
    });
    const faqs = (industry.faqs ?? []).flatMap((value) => {
        const item = asRecord(value);
        return typeof item.question === "string" && typeof item.answer === "string"
            ? [{ question: item.question, answer: item.answer }]
            : [];
    });
    const breadcrumb = createBreadcrumbListJsonLd([
        { name: "Home", url: canonicalUrl("/") },
        { name: "Industries", url: canonicalUrl("/industries") },
        { name: industry.title, url: canonical },
    ]);
    const pageJsonLd = createIndustryJsonLd({ name: industry.title, description: industry.shortDescription, url: canonical });

    return <article className="min-w-0 bg-slate-950 text-white">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: pageJsonLd }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: breadcrumb }} />
        <header className="relative isolate overflow-hidden border-b border-white/10">
            {image && <div className="absolute inset-0 -z-10 opacity-20"><CmsMediaImage src={image.url} alt="" fill sizes="100vw" className="object-cover" fetchPriority="high" /></div>}
            <div className="absolute inset-0 -z-10 bg-gradient-to-b from-slate-950/70 via-slate-950/90 to-slate-950" />
            <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
                <nav aria-label="Breadcrumb" className="mb-8 text-sm text-slate-300"><ol className="flex flex-wrap gap-2"><li><Link href="/" className="underline-offset-4 hover:underline">Home</Link></li><li aria-hidden="true">/</li><li><Link href="/industries" className="underline-offset-4 hover:underline">Industries</Link></li><li aria-hidden="true">/</li><li aria-current="page" className="text-white">{industry.title}</li></ol></nav>
                <p className="text-sm font-bold uppercase tracking-[.16em] text-cyan-300">Industry overview</p>
                <h1 className="mt-4 max-w-4xl text-4xl font-black tracking-tight sm:text-5xl lg:text-6xl">{industry.title}</h1>
                <p className="mt-6 max-w-3xl text-lg leading-8 text-slate-200">{industry.shortDescription}</p>
            </div>
        </header>
        <div className="mx-auto grid max-w-6xl gap-12 px-4 py-14 sm:px-6 lg:grid-cols-[minmax(0,1fr)_18rem] lg:px-8 lg:py-20">
            <div className="min-w-0">
                {image && <div className="relative mb-10 aspect-[16/9] overflow-hidden rounded-3xl border border-white/10"><CmsMediaImage src={image.url} alt={image.alt || industry.title} fill sizes="(min-width: 1024px) 760px, 100vw" className="object-cover" loading="eager" /></div>}
                <div className="prose prose-invert max-w-none text-sm leading-8 sm:text-base [&_a]:font-bold [&_a]:text-cyan-300 [&_h2]:mb-4 [&_h2]:mt-10 [&_h2]:text-3xl [&_h2]:font-black [&_h3]:mb-3 [&_h3]:mt-8 [&_h3]:text-2xl [&_h3]:font-bold [&_li]:ml-5 [&_li]:list-disc [&_ol]:ml-5 [&_ol]:list-decimal [&_p]:mb-5 [&_strong]:font-black [&_ul]:mb-5" dangerouslySetInnerHTML={{ __html: sanitizeArticleHtml(industry.content) }} />
                {faqs.length > 0 && <section aria-labelledby="industry-faq-heading" className="mt-14"><h2 id="industry-faq-heading" className="text-2xl font-black">Frequently asked questions</h2><div className="mt-5 divide-y divide-white/10 rounded-2xl border border-white/10">{faqs.map((faq, index) => <details key={`${faq.question}-${index}`} className="p-5"><summary className="cursor-pointer font-bold text-white">{faq.question}</summary><p className="mt-3 leading-7 text-slate-300">{faq.answer}</p></details>)}</div></section>}
                {Array.isArray(industry.technologies) && industry.technologies.length > 0 && <section aria-labelledby="industry-technologies-heading" className="mt-12"><h2 id="industry-technologies-heading" className="text-2xl font-black">Technologies</h2><ul className="mt-4 flex flex-wrap gap-2">{industry.technologies.map((technology: string) => <li key={technology} className="rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-sm font-semibold text-slate-200">{technology}</li>)}</ul></section>}
            </div>
            <aside className="h-fit rounded-2xl border border-white/10 bg-white/[.04] p-5"><h2 className="text-lg font-black">Related services</h2>{services.length ? <ul className="mt-4 space-y-3">{services.map((service) => <li key={service.slug}><Link href={`/services/${encodeURIComponent(service.slug)}`} className="font-semibold text-cyan-300 underline-offset-4 hover:underline">{service.title}</Link></li>)}</ul> : <p className="mt-3 text-sm leading-6 text-slate-400">Contact ADM to discuss the services relevant to your industry.</p>}<Link href="/consultation" className="mt-6 inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-blue-600 px-4 text-sm font-bold text-white hover:bg-blue-500">Request a consultation</Link></aside>
        </div>
    </article>;
}
