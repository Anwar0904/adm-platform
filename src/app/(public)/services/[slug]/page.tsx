import { notFound } from "next/navigation";
import { canonicalUrl, createPublicMetadata, isValidPublicSlug, publicRobotsDirective, serializeJsonLd } from "@/lib/seo/metadata";
import { sanitizeArticleHtml } from "@/lib/content/sanitize-html";
import ReducedMotionProvider from "@/components/ReducedMotionProvider";

import { CmsMediaImage } from "@/components/media/CmsMediaImage";
import Hero from "@/components/service-detail/Hero";
import { RelatedServices } from "@/components/service-detail/related-services";
import PillarServicePage from "@/components/services/PillarServicePage";
import { pillarServices, type PillarSlug } from "@/components/services/pillar-services";
import { connectDB } from "@/lib/db";
import { ApiError } from "@/lib/api/api-error";
import PublicContentService from "@/services/public-content.service";

interface Props {
  params: Promise<{ slug: string }>;
}

function isPillarSlug(slug: string): slug is PillarSlug {
  return Object.prototype.hasOwnProperty.call(pillarServices, slug);
}

function deepPlain(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map((item) => deepPlain(item));
  }

  if (value && typeof value === "object") {
    if (typeof (value as { toJSON?: () => unknown }).toJSON === "function") {
      return deepPlain((value as { toJSON: () => unknown }).toJSON());
    }

    if (
      typeof (value as { _bsontype?: string })._bsontype === "string" &&
      (value as { _bsontype: string })._bsontype === "ObjectId"
    ) {
      return (value as { toString: () => string }).toString();
    }

    const result: Record<string, unknown> = {};

    for (const [key, nested] of Object.entries(value as Record<string, unknown>)) {
      result[key] = deepPlain(nested);
    }

    return result;
  }

  return value;
}

function resolveMediaUrl(value: unknown): string | null {
  if (!value) return null;

  if (typeof value === "string") return value;

  if (typeof value === "object") {
    const media = value as {
      url?: string | null;
      path?: string | null;
      secureUrl?: string | null;
    };

    return media.url ?? media.path ?? media.secureUrl ?? null;
  }

  return null;
}

type ServiceView = {
  slug: string;
  capability?: "technology" | "marketing" | "ai" | "data";
  title: string;
  shortDescription: string;
  content: string;
  seo?: {
    metaTitle?: string;
    metaDescription?: string;
    keywords?: string[];
    canonicalUrl?: string;
    ogTitle?: string;
    ogDescription?: string;
    ogImage?: string | null;
    robots?: string;
  };
  featuredImage?: string | null;
  image: string | null;
  featureList: Array<{ title: string; description?: string }>;
  faqList: Array<{ question: string; answer: string }>;
  gallery: string[];
};

function asRecord(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === "object"
    ? value as Record<string, unknown>
    : {};
}

function normalizeService(service: unknown): ServiceView | null {
  if (!service) return null;

  const plain = asRecord(deepPlain(service));
  const gallery = Array.isArray(plain.gallery) ? plain.gallery : [];
  const seoRecord = asRecord(plain.seo);
  const featureList = Array.isArray(plain.features)
    ? plain.features.flatMap((value) => {
      const feature = asRecord(value);
      return typeof feature.title === "string"
        ? [{ title: feature.title, ...(typeof feature.description === "string" ? { description: feature.description } : {}) }]
        : [];
    })
    : [];
  const faqList = Array.isArray(plain.faqs)
    ? plain.faqs.flatMap((value) => {
      const faq = asRecord(value);
      return typeof faq.question === "string" && typeof faq.answer === "string"
        ? [{ question: faq.question, answer: faq.answer }]
        : [];
    })
    : [];
  const images = gallery.map(resolveMediaUrl).filter((item): item is string => typeof item === "string");
  const firstImage = resolveMediaUrl(plain.featuredImage) ?? images[0] ?? null;

  return {
    slug: typeof plain.slug === "string" ? plain.slug : "",
    capability: typeof plain.capability === "string" && ["technology", "marketing", "ai", "data"].includes(plain.capability) ? plain.capability as ServiceView["capability"] : undefined,
    title: typeof plain.title === "string" ? plain.title : "Service",
    shortDescription: typeof plain.shortDescription === "string" ? plain.shortDescription : "",
    content: typeof plain.content === "string" ? plain.content : "",
    seo: {
      metaTitle: typeof seoRecord.metaTitle === "string" ? seoRecord.metaTitle : undefined,
      metaDescription: typeof seoRecord.metaDescription === "string" ? seoRecord.metaDescription : undefined,
      keywords: Array.isArray(seoRecord.keywords) ? seoRecord.keywords.filter((item): item is string => typeof item === "string") : undefined,
      canonicalUrl: typeof seoRecord.canonicalUrl === "string" ? seoRecord.canonicalUrl : undefined,
      ogTitle: typeof seoRecord.ogTitle === "string" ? seoRecord.ogTitle : undefined,
      ogDescription: typeof seoRecord.ogDescription === "string" ? seoRecord.ogDescription : undefined,
      ogImage: resolveMediaUrl(seoRecord.ogImage),
      robots: typeof seoRecord.robots === "string" ? seoRecord.robots : undefined,
    },
    featuredImage: resolveMediaUrl(plain.featuredImage),
    image: firstImage,
    featureList,
    faqList,
    gallery: images,
  };
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const unavailable = createPublicMetadata({
    title: "Service unavailable | Arazi Digital Media",
    description: "This service is currently unavailable.",
    pathname: "/services",
    robots: { index: false, follow: true },
  });
  if (!isValidPublicSlug(slug)) return unavailable;

  if (isPillarSlug(slug)) {
    const service = pillarServices[slug];
    return createPublicMetadata({
      title: service.seo.metaTitle,
      description: service.seo.metaDescription,
      pathname: `/services/${encodeURIComponent(service.slug)}`,
      keywords: [...service.seo.keywords],
    });
  }

  try {
    await connectDB();
    const record = await PublicContentService.getServiceBySlug(slug);
    const service = normalizeService(record);

    if (!service) return unavailable;

    return createPublicMetadata({
      title: service.seo?.metaTitle || service.title,
      description: service.seo?.metaDescription || service.shortDescription,
      pathname: `/services/${encodeURIComponent(service.slug)}`,
      canonicalOverride: service.seo?.canonicalUrl,
      image: service.seo?.ogImage || service.image,
      openGraphTitle: service.seo?.ogTitle || service.seo?.metaTitle || service.title,
      openGraphDescription: service.seo?.ogDescription || service.seo?.metaDescription || service.shortDescription,
      keywords: service.seo?.keywords,
      robots: publicRobotsDirective(service.seo?.robots),
    });
  } catch {
    return unavailable;
  }
}

export default async function ServiceDetailPage({ params }: Props) {
  const { slug } = await params;
  if (!isValidPublicSlug(slug)) notFound();

  if (isPillarSlug(slug)) {
    let services: Array<{ title: string; slug: string; shortDescription: string; featuredImage: { url: string } | null }> = [];
    let servicesUnavailable = false;
    try {
      await connectDB();
      const result = await PublicContentService.getServices({ page: 1, limit: 100, capability: slug });
      services = result.services.map((item) => normalizeService(item)).filter((item): item is ServiceView => item !== null).map((item) => ({
        title: item.title,
        slug: item.slug,
        shortDescription: item.shortDescription,
        featuredImage: item.image ? { url: item.image } : null,
      }));
    } catch {
      servicesUnavailable = true;
    }
    return <PillarServicePage service={pillarServices[slug]} services={services} servicesUnavailable={servicesUnavailable} />;
  }

  let service;

  try {
    await connectDB();
    service = await PublicContentService.getServiceBySlug(slug);
  } catch (error) {
    if (error instanceof ApiError && error.statusCode === 404) notFound();
    throw error;
  }

  const currentService = normalizeService(service);

  if (!currentService) {
    notFound();
  }

  let relatedResult = await PublicContentService.getRelatedServices(slug, currentService.capability, 3);
  if (relatedResult.length < 3 && currentService.capability) {
    const additional = await PublicContentService.getRelatedServices(slug, undefined, 6);
    const seen = new Set(relatedResult.map((item) => item.slug));
    relatedResult = [...relatedResult, ...additional.filter((item) => !seen.has(item.slug))].slice(0, 3);
  }
  const related = relatedResult.map((item) => {
    const normalized = normalizeService(item);
    return normalized ? { slug: normalized.slug, title: normalized.title, shortDescription: normalized.shortDescription, image: normalized.image } : null;
  }).filter((item): item is { slug: string; title: string; shortDescription: string; image: string | null } => item !== null);
  const serviceUrl = canonicalUrl(`/services/${encodeURIComponent(currentService.slug)}`);
  const serviceJsonLd = serializeJsonLd({
    "@context": "https://schema.org",
    "@type": "Service",
    "@id": `${serviceUrl}#service`,
    name: currentService.title,
    description: currentService.shortDescription,
    url: serviceUrl,
    provider: { "@id": `${new URL(serviceUrl).origin}/#organization` },
  });

  return (
    <ReducedMotionProvider>
      <div className="min-h-screen bg-slate-950 text-slate-100">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serviceJsonLd }} />
        <Hero service={currentService} />

      <section className="relative px-4 py-20 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="grid gap-10 lg:grid-cols-[1.2fr_0.8fr]">
            <div className="rounded-[28px] border border-white/10 bg-slate-900/70 p-8 shadow-[0_30px_80px_rgba(2,6,23,0.5)] backdrop-blur-sm">
              <span className="inline-flex rounded-full border border-blue-400/30 bg-blue-500/10 px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-blue-200">
                Service Overview
              </span>

              <div
                className="service-rich-content mt-8 min-w-0 space-y-5 text-base leading-8 text-slate-300"
                dangerouslySetInnerHTML={{ __html: sanitizeArticleHtml(currentService.content || "<p>We deliver tailored digital solutions designed for growth and performance.</p>") }}
              />
            </div>

            <div className="rounded-[28px] border border-blue-500/20 bg-linear-to-br from-blue-600/15 via-slate-900/80 to-cyan-500/10 p-8 shadow-[0_30px_80px_rgba(37,99,235,0.12)]">
              <h2 className="text-2xl font-black text-white">What you get</h2>

              <div className="mt-7 space-y-4">
                {(currentService.featureList.length ? currentService.featureList : [
                  { title: "Strategy & planning", description: "Clear roadmap aligned to your goals" },
                  { title: "Design & experience", description: "Modern user journeys and scalable interfaces" },
                  { title: "Delivery & support", description: "Launch-ready implementation and ongoing optimization" },
                ]).map((feature: { title: string; description?: string }, index: number) => (
                  <div key={`${feature.title}-${index}`} className="rounded-2xl border border-white/10 bg-slate-950/40 p-4">
                    <div className="flex items-start gap-3">
                      <span className="mt-1 flex h-7 w-7 items-center justify-center rounded-full bg-blue-500/15 text-sm font-bold text-cyan-300">
                        {index + 1}
                      </span>
                      <div>
                        <h3 className="text-lg font-bold text-white">{feature.title}</h3>
                        {feature.description ? <p className="mt-1 text-sm leading-6 text-slate-300">{feature.description}</p> : null}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {currentService.gallery?.length ? (
        <section className="px-4 pb-20 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl">
            <div className="mb-8 flex items-end justify-between gap-4">
              <div>
                <span className="inline-flex rounded-full border border-blue-400/30 bg-blue-500/10 px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-blue-200">
                  Gallery
                </span>
                <h2 className="mt-4 text-3xl font-black text-white sm:text-4xl">A closer look</h2>
              </div>
            </div>

            <div className="grid gap-5 md:grid-cols-3">
              {currentService.gallery.slice(0, 6).map((item: string, index: number) => (
                <div key={`${item}-${index}`} className="relative h-72 overflow-hidden rounded-[24px] border border-white/10 bg-slate-900/70">
                  <CmsMediaImage
                    src={item}
                    alt={`${currentService.title} gallery ${index + 1}`}
                    fill
                    sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 33vw"
                    className="h-full w-full object-cover transition duration-500 hover:scale-105"
                  />
                </div>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {currentService.faqList.length ? (
        <section className="px-4 pb-20 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-5xl">
            <div className="mb-8 text-center">
              <span className="inline-flex rounded-full border border-blue-400/30 bg-blue-500/10 px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-blue-200">
                FAQ
              </span>
              <h2 className="mt-4 text-3xl font-black text-white sm:text-4xl">Frequently asked questions</h2>
            </div>

            <div className="space-y-4">
              {currentService.faqList.map((faq: { question: string; answer: string }, index: number) => (
                <div key={`${faq.question}-${index}`} className="rounded-2xl border border-white/10 bg-slate-900/70 p-5">
                  <h3 className="text-lg font-bold text-white">{faq.question}</h3>
                  <p className="mt-3 text-sm leading-7 text-slate-300">{faq.answer}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      ) : null}

        <RelatedServices services={related} />
      </div>
    </ReducedMotionProvider>
  );
}
