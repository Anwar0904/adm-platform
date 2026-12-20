import Link from "next/link";
import { Building2, Cpu, Factory, GraduationCap, HeartPulse, Landmark, ShoppingCart, Truck } from "lucide-react";
import { CmsMediaImage } from "@/components/media/CmsMediaImage";
import { INDUSTRY_DIRECTORY_CATALOG, normalizeIndustryTitle } from "@/constants/industry-directory-catalog";

type CmsIndustry = {
    title: string;
    slug: string;
    shortDescription: string;
    featuredImage?: { url?: string; alt?: string } | null;
    technologies?: string[];
};
const icons = { healthcare: HeartPulse, education: GraduationCap, finance: Landmark, commerce: ShoppingCart, logistics: Truck, "real-estate": Building2, manufacturing: Factory, technology: Cpu };

export default function IndustriesGrid({ industries = [], cmsUnavailable = false }: { industries?: CmsIndustry[]; cmsUnavailable?: boolean }) {
    const dynamic = industries.map((industry) => ({
        title: industry.title,
        slug: industry.slug,
        description: industry.shortDescription,
        image: industry.featuredImage?.url ?? null,
        alt: industry.featuredImage?.alt || industry.title,
        color: "from-blue-600 to-cyan-500",
        tags: industry.technologies ?? [],
        cms: true,
        icon: Building2,
    }));
    const currentNames = new Set(dynamic.map((industry) => normalizeIndustryTitle(industry.title)));
    // Keep previously visible cards during the owner-reviewed draft migration.
    // A published CMS record replaces its matching legacy card automatically.
    const curated = INDUSTRY_DIRECTORY_CATALOG
        .filter((industry) => !currentNames.has(normalizeIndustryTitle(industry.title)))
        .map((industry) => ({ ...industry, description: industry.shortDescription, image: industry.imageUrl, alt: industry.title, cms: false, tags: [...industry.technologies], icon: icons[industry.icon] }));
    const visible = [...dynamic, ...curated];

    return <section className="bg-slate-950 py-24">
        <div className="container mx-auto px-4 lg:px-8">
            <div className="mx-auto mb-16 max-w-3xl text-center">
                <span className="rounded-full border border-blue-400/30 bg-blue-500/10 px-5 py-2 text-sm font-semibold text-blue-200">Industries We Empower</span>
                <h2 className="mt-6 text-4xl font-black text-white lg:text-5xl">Tailored Digital Solutions<span className="block bg-gradient-to-r from-blue-300 to-cyan-300 bg-clip-text text-transparent">For Every Industry</span></h2>
                <p className="mt-6 text-lg leading-8 text-slate-300">Every industry requires unique technology, security and customer experience. ADM delivers purpose-built digital ecosystems for businesses of every scale.</p>
            </div>
            {cmsUnavailable && <p role="status" className="mb-6 rounded-xl border border-blue-300/30 bg-blue-400/10 px-4 py-3 text-sm text-blue-100">Some current industry pages could not be loaded. Showing the available industry directory.</p>}
            <div className="grid gap-8 sm:grid-cols-2 xl:grid-cols-4">
                {visible.map((industry) => {
                    const Icon = industry.icon;
                    const content = <>
                        <div className="relative h-64 overflow-hidden bg-slate-800">
                            {industry.image && <CmsMediaImage src={industry.image} alt={industry.alt} fill sizes="(min-width: 1280px) 25vw, (min-width: 640px) 50vw, 100vw" loading="lazy" className="object-cover transition duration-500 group-hover:scale-105" />}
                            <div aria-hidden="true" className={`absolute inset-0 bg-gradient-to-t ${industry.color} opacity-70`} />
                            <div aria-hidden="true" className="absolute left-6 top-6 rounded-2xl bg-slate-900/40 p-4 backdrop-blur-xl"><Icon className="h-8 w-8 text-white" /></div>
                            <div className="absolute bottom-6 left-6"><h3 className="text-2xl font-bold text-white">{industry.title}</h3><p className="mt-2 text-white/90">{industry.cms ? "View industry overview" : "Explore the context"}</p></div>
                        </div>
                        <div className="p-7"><p className="leading-7 text-slate-300">{industry.description}</p>{industry.tags.length > 0 && <div className="mt-6 flex flex-wrap gap-2">{industry.tags.map((tag) => <span key={tag} className="rounded-full border border-slate-700 bg-slate-800 px-3 py-1 text-xs font-semibold text-slate-200">{tag}</span>)}</div>}</div>
                    </>;
                    return industry.cms ? <Link key={`cms-${industry.slug}`} href={`/industries/${encodeURIComponent(industry.slug)}`} aria-label={`Read ${industry.title} industry overview`} className="group min-w-0 overflow-hidden rounded-3xl border border-slate-800 bg-slate-900/70 shadow-[0_20px_60px_rgba(15,23,42,0.45)] transition hover:-translate-y-1 hover:border-blue-400/50 hover:shadow-[0_30px_80px_rgba(59,130,246,.2)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-300">{content}</Link>
                        : <article key={`curated-${industry.slug}`} className="group min-w-0 overflow-hidden rounded-3xl border border-slate-800 bg-slate-900/70 shadow-[0_20px_60px_rgba(15,23,42,0.45)] transition hover:-translate-y-1 hover:border-blue-400/50 hover:shadow-[0_30px_80px_rgba(59,130,246,.2)]">{content}</article>;
                })}
            </div>
        </div>
    </section>;
}
