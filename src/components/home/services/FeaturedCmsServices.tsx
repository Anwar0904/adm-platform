import ui from "../editorial.module.css";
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

  return <section aria-labelledby="explore-services-heading" className={`${ui.band} bg-slate-950`}>
    <div className={ui.wrap}>
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div><span className={ui.label}>Services</span><h2 id="explore-services-heading">Featured services</h2></div>
        <Link href="/services#all-services" className="inline-flex min-h-11 shrink-0 items-center gap-2 font-semibold text-cyan-300 hover:text-cyan-200">View All Services <ArrowRight aria-hidden="true" size={18} /></Link>
      </div>
      {services.length ? <div className={ui.features}>
        {services.map(service => (
          <article key={service.slug} data-reveal>
            <div className={ui.thumb}>
              {service.featuredImage?.url
                ? <CmsMediaImage src={service.featuredImage.url} alt={service.featuredImage.alt || ""} fill loading="lazy" sizes="(max-width: 559px) 60px, 104px" className="object-cover" />
                : <BriefcaseBusiness aria-hidden="true" size={26} />}
            </div>
            <div>
              <h3>
                <Link href={`/services/${encodeURIComponent(service.slug)}`} className={ui.cardLink}>
                  {service.title} <ArrowRight aria-hidden="true" size={19} />
                </Link>
              </h3>
              <p>{service.shortDescription}</p>
            </div>
          </article>
        ))}
      </div> : <div className="mt-9 rounded-2xl border border-dashed border-white/20 p-6 text-slate-300">{unavailable ? "Published services are temporarily unavailable." : "Find a service by the work you need done."} <Link href="/services#all-services" className="ml-1 font-semibold text-cyan-300 underline underline-offset-4">View All Services</Link></div>}
    </div>
  </section>;
}
