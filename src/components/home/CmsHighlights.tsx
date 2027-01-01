import Link from "@/components/layout/PublicRouteLink";
import { CmsMediaImage } from "@/components/media/CmsMediaImage";
import PublicContentService from "@/services/public-content.service";
import { connectDB } from "@/lib/db";
import ui from "./editorial.module.css";

export async function Industries() {
  const result = await connectDB()
    .then(() => PublicContentService.getIndustryDiscoveryRecords({ page: 1, limit: 8 }))
    .catch(() => null);
  const industries = result?.industries ?? [];
  if (!industries.length) return null;

  return (
    <section className={ui.band} aria-labelledby="industry-heading">
      <div className={ui.wrap}>
        <span className={ui.label}>Industries</span>
        <h2 id="industry-heading">Explore your industry.</h2>
        <div className={`mt-10 grid gap-x-10 ${industries.length === 3 ? "lg:grid-cols-3" : industries.length > 1 ? "md:grid-cols-2" : ""}`}>
          {industries.map(({ title, shortDescription, slug, featuredImage }, index) => {
            const image = featuredImage && typeof featuredImage === "object" && "url" in featuredImage && typeof featuredImage.url === "string" ? featuredImage.url : null;
            const wide = index === 0 && industries.length % 2 === 1 && industries.length !== 3;
            return (
            <Link key={slug} data-reveal href={`/industries/${encodeURIComponent(slug)}`} className={`group flex flex-col gap-5 border-t border-white/15 py-7 ${wide ? "md:col-span-full md:flex-row md:items-center" : ""}`}>
              {image && <div className={`relative h-[140px] lg:h-[165px] w-full shrink-0 overflow-hidden rounded-2xl ${wide ? "md:w-2/5" : ""}`}>
                <CmsMediaImage src={image} alt="" fill loading="lazy" sizes="(max-width: 768px) 90vw, (max-width: 1280px) 48vw, 586px" className="object-cover" />
              </div>}
              <div className="flex w-full items-start justify-between gap-4">
              <div><h3 className="group-hover:text-cyan-300">{title}</h3><p>{shortDescription}</p></div>
              <span aria-hidden="true" className="text-2xl text-cyan-300">↗</span>
              </div>
            </Link>
            );
          })}
        </div>
        <Link className={ui.link} href="/industries">View all industries <span aria-hidden="true">→</span></Link>
      </div>
    </section>
  );
}

const groups = { board: "leadership-board", executive: "executive-committee", management: "management-committee" };

export async function People() {
  const result = await connectDB()
    .then(() => PublicContentService.getTeamMembers({ page: 1, limit: 24 }))
    .catch(() => null);
  const people = result?.teamMembers.filter(person => person.governanceGroup && person.avatar?.url).slice(0, 3);
  if (!people?.length) return null;

  return (
    <section className={ui.band} aria-labelledby="people-heading">
      <div className={ui.wrap}>
        <span className={ui.label}>Leadership</span>
        <h2 id="people-heading">The people behind ADM.</h2>
        <div className="mt-10 flex flex-wrap gap-8">
          {people.map(person => (
            <Link key={person.id} data-reveal className="group min-w-0 max-w-[340px] flex-[1_1_260px]"
              href={`/about/leadership-governance/${groups[person.governanceGroup!]}`}>
              <div className="relative mb-5 h-[215px] overflow-hidden rounded-2xl bg-slate-900">
                <CmsMediaImage src={person.avatar!.url} alt={person.avatar!.alt || person.name} fill loading="lazy"
                  sizes="(max-width: 520px) 90vw, 340px" className="object-contain object-bottom" />
              </div>
              <h3 className="group-hover:text-cyan-300">{person.name}</h3>
              <p>{person.designation}</p>
            </Link>
          ))}
        </div>
        <Link className={ui.link} href="/about/leadership-governance">Meet our leadership <span aria-hidden="true">→</span></Link>
      </div>
    </section>
  );
}
