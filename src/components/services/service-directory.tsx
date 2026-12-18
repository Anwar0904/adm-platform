import Link from "next/link";
import { BriefcaseBusiness } from "lucide-react";
import { CmsMediaImage } from "@/components/media/CmsMediaImage";

const filters = [
  { key: "", label: "All Services" },
  { key: "technology", label: "Technology" },
  { key: "marketing", label: "Marketing" },
  { key: "ai", label: "Artificial Intelligence" },
  { key: "data", label: "Data" },
] as const;

type Service = {
  title: string;
  slug: string;
  shortDescription?: string;
  featuredImage?: { url?: string; alt?: string } | null;
};

function pageHref(page: number, capability: string) {
  const query = new URLSearchParams();
  if (capability) query.set("capability", capability);
  if (page > 1) query.set("page", String(page));
  const suffix = query.toString();
  return `/services${suffix ? `?${suffix}` : ""}#all-services`;
}

export function ServiceDirectory({
  services,
  capability,
  page,
  totalPages,
  error = false,
}: {
  services: Service[];
  capability: string;
  page: number;
  totalPages: number;
  error?: boolean;
}) {
  const validCapability = filters.some((item) => item.key === capability) ? capability : "";

  return (
    <section id="all-services" className="scroll-mt-24 bg-slate-950 px-4 py-16 text-white sm:px-6 sm:py-20 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="mx-auto max-w-3xl text-center">
          <p className="inline-flex rounded-full border border-blue-400/30 bg-blue-500/10 px-4 py-2 text-sm font-semibold text-blue-200">CMS service directory</p>
          <h2 className="mt-5 text-3xl font-black tracking-tight sm:text-4xl">Explore Our Services</h2>
          <p className="mt-4 leading-7 text-slate-300">Browse published services and visit each service page for its details.</p>
        </div>

        <nav aria-label="Filter services by capability" className="mt-8 flex flex-wrap justify-center gap-2">
          {filters.map((filter) => {
            const active = validCapability === filter.key;
            return <Link key={filter.key || "all"} href={pageHref(1, filter.key)} aria-current={active ? "page" : undefined} className={`rounded-full border px-4 py-2 text-sm font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 ${active ? "border-blue-400 bg-blue-600 text-white" : "border-white/15 bg-white/5 text-slate-200 hover:bg-white/10"}`}>{filter.label}</Link>;
          })}
        </nav>

        {error ? (
          <p role="status" className="mt-10 rounded-2xl border border-amber-300/30 bg-amber-200/10 p-6 text-center text-amber-100">Services are temporarily unavailable. Please try again shortly.</p>
        ) : services.length ? (
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {services.map((service) => <article key={service.slug} className="overflow-hidden rounded-2xl border border-white/10 bg-slate-900/70">
              <div className="relative aspect-[16/9] bg-gradient-to-br from-blue-950 via-slate-800 to-cyan-950">
                {service.featuredImage?.url ? <CmsMediaImage src={service.featuredImage.url} alt={service.featuredImage.alt || service.title} fill sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw" className="object-cover" /> : <div className="flex h-full items-center justify-center"><BriefcaseBusiness aria-hidden="true" className="h-12 w-12 text-cyan-200" /></div>}
              </div>
              <div className="p-6">
                <h3 className="text-xl font-bold">{service.title}</h3>
                {service.shortDescription ? <p className="mt-3 line-clamp-3 leading-7 text-slate-300">{service.shortDescription}</p> : null}
                <Link href={`/services/${encodeURIComponent(service.slug)}`} className="mt-5 inline-flex min-h-11 items-center font-semibold text-cyan-300 underline-offset-4 hover:underline">Explore {service.title}</Link>
              </div>
            </article>)}
          </div>
        ) : <p className="mt-10 rounded-2xl border border-dashed border-white/20 p-8 text-center text-slate-300">{validCapability ? "No published services are currently listed for this capability." : "There are no published services to display right now."}</p>}

        {!error && totalPages > 1 ? <nav aria-label="Service directory pages" className="mt-10 flex items-center justify-center gap-3">
          {page > 1 ? <Link rel="prev" href={pageHref(page - 1, validCapability)} className="rounded-lg border border-white/15 px-4 py-2 font-semibold hover:bg-white/10">Previous</Link> : null}
          <span aria-current="page" className="text-sm text-slate-300">Page {page} of {totalPages}</span>
          {page < totalPages ? <Link rel="next" href={pageHref(page + 1, validCapability)} className="rounded-lg border border-white/15 px-4 py-2 font-semibold hover:bg-white/10">Next</Link> : null}
        </nav> : null}
      </div>
    </section>
  );
}
