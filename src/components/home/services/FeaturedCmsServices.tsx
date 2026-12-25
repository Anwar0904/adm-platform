import Link from "next/link";
import { ArrowRight, BriefcaseBusiness } from "lucide-react";
import { CmsMediaImage } from "@/components/media/CmsMediaImage";
import { connectDB } from "@/lib/db";
import PublicContentService from "@/services/public-content.service";

export default async function FeaturedCmsServices() {
  let services: Array<{ title: string; slug: string; shortDescription: string; featuredImage?: { url?: string; alt?: string } | null }> = [];
  let unavailable = false;
  try {
    await connectDB();
    services = await PublicContentService.getFeaturedServices(6) as unknown as typeof services;
  } catch {
    unavailable = true;
  }

  return <section aria-labelledby="explore-services-heading" className="bg-slate-950 px-4 py-16 text-white sm:px-6 sm:py-20 lg:px-8">
    <div className="mx-auto max-w-7xl">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div><p className="text-sm font-bold uppercase tracking-[.16em] text-cyan-300">Published services</p><h2 id="explore-services-heading" className="mt-3 text-3xl font-black sm:text-4xl">Explore Our Services</h2><p className="mt-3 max-w-2xl leading-7 text-slate-300">Browse services from ADM&apos;s Technology, Marketing, Artificial Intelligence and Data capabilities.</p></div>
        <Link href="/services#all-services" className="inline-flex min-h-11 shrink-0 items-center gap-2 font-semibold text-cyan-300 hover:text-cyan-200">View All Services <ArrowRight aria-hidden="true" size={18} /></Link>
      </div>
      {services.length ? <div className="mt-9 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{services.map((service) => <article key={service.slug} className="overflow-hidden rounded-2xl border border-white/10 bg-slate-900/70">
        <div className="relative aspect-[16/9] bg-gradient-to-br from-blue-950 via-slate-800 to-cyan-950">{service.featuredImage?.url ? <CmsMediaImage src={service.featuredImage.url} alt={service.featuredImage.alt || service.title} fill sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw" className="object-cover" /> : <div className="flex h-full items-center justify-center"><BriefcaseBusiness aria-hidden="true" className="h-12 w-12 text-cyan-200" /></div>}</div>
        <div className="p-6"><h3 className="text-xl font-bold">{service.title}</h3><p className="mt-3 line-clamp-3 leading-7 text-slate-300">{service.shortDescription}</p><Link href={`/services/${encodeURIComponent(service.slug)}`} className="mt-5 inline-flex min-h-11 items-center font-semibold text-cyan-300 underline-offset-4 hover:underline">Explore {service.title}</Link></div>
      </article>)}</div> : <div className="mt-9 rounded-2xl border border-dashed border-white/20 p-6 text-slate-300">{unavailable ? "Published services are temporarily unavailable." : "Explore the complete service directory to see ADM’s published offerings."} <Link href="/services#all-services" className="ml-1 font-semibold text-cyan-300 underline underline-offset-4">View All Services</Link></div>}
    </div>
  </section>;
}
