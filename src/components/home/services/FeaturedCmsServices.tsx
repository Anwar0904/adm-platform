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
    <div className="mx-auto max-w-[1200px]">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div><p className="text-sm font-bold uppercase tracking-[.16em] text-cyan-300">Featured services</p><h2 id="explore-services-heading" className="mt-3 text-3xl font-black sm:text-4xl">Explore our services</h2><p className="mt-3 max-w-2xl leading-7 text-slate-300">See what each project involves and what you can expect at handover.</p></div>
        <Link href="/services#all-services" className="inline-flex min-h-11 shrink-0 items-center gap-2 font-semibold text-cyan-300 hover:text-cyan-200">View All Services <ArrowRight aria-hidden="true" size={18} /></Link>
      </div>
      {services.length ? <div className={`mt-9 grid gap-6 ${services.length > 1 ? "md:grid-cols-2" : ""} ${[3, 6].includes(services.length) ? "lg:grid-cols-3" : ""}`}>{services.map((service) => <article key={service.slug} className={`flex min-w-0 flex-col overflow-hidden rounded-2xl border border-white/10 bg-slate-900/70 ${services.length === 1 || (services.length === 5 && service === services[0]) ? "md:col-span-full md:grid md:grid-cols-2" : ""}`}>
        <div className="relative aspect-[16/9] bg-gradient-to-br from-blue-950 via-slate-800 to-cyan-950">{service.featuredImage?.url ? <CmsMediaImage src={service.featuredImage.url} alt={service.featuredImage.alt || service.title} fill sizes={[3,6].includes(services.length) ? "(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw" : "(min-width: 1264px) 588px, (min-width: 768px) 50vw, 100vw"} className="object-cover" /> : <div className="flex h-full items-center justify-center"><BriefcaseBusiness aria-hidden="true" className="h-12 w-12 text-cyan-200" /></div>}</div>
        <div className="flex flex-1 flex-col p-7 md:p-9"><h3 className="text-[24px] font-bold">{service.title}</h3><p className="mt-3 text-[16px] leading-[1.6] text-slate-300">{service.shortDescription}</p><Link href={`/services/${encodeURIComponent(service.slug)}`} className="mt-auto pt-5 inline-flex min-h-11 items-center font-semibold text-cyan-300 underline-offset-4 hover:underline">Explore {service.title}</Link></div>
      </article>)}</div> : <div className="mt-9 rounded-2xl border border-dashed border-white/20 p-6 text-slate-300">{unavailable ? "Published services are temporarily unavailable." : "Find a service by the work you need done."} <Link href="/services#all-services" className="ml-1 font-semibold text-cyan-300 underline underline-offset-4">View All Services</Link></div>}
    </div>
  </section>;
}
