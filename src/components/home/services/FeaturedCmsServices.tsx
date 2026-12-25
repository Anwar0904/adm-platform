import Link from "@/components/layout/PublicRouteLink";
import { ArrowRight, BriefcaseBusiness } from "lucide-react";
import { CmsMediaImage } from "@/components/media/CmsMediaImage";
import { connectDB } from "@/lib/db";
import PublicContentService from "@/services/public-content.service";

type FeaturedService = {
    title: string;
    slug: string;
    shortDescription: string;
    featuredImage?: { url?: string; alt?: string } | null;
};

export default async function FeaturedCmsServices() {
    let services: FeaturedService[] = [];
    let unavailable = false;

    try {
        await connectDB();
        services =
            (await PublicContentService.getFeaturedServices(
                6,
            )) as unknown as FeaturedService[];
    } catch (error) {
        unavailable = true;
        console.error("Unable to load featured CMS services", error);
    }

    return (
        <section
            aria-labelledby="published-services-heading"
            className="public-section"
        >
            <div className="public-container">
                <div className="public-section-heading">
                    <p className="public-kicker">Published services</p>
                    <h2 id="published-services-heading">
                        Services currently available from ADM.
                    </h2>
                    <p>
                        This list comes from the content published in the ADM
                        admin panel.
                    </p>
                </div>

                {services.length > 0 ? (
                    <div className="public-cms-grid">
                        {services.map((service) => (
                            <article
                                key={service.slug}
                                className="public-cms-card"
                            >
                                {service.featuredImage?.url ? (
                                    <div className="public-cms-media">
                                        <CmsMediaImage
                                            src={service.featuredImage.url}
                                            alt={
                                                service.featuredImage.alt ||
                                                service.title
                                            }
                                            fill
                                            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                                            className="object-cover"
                                        />
                                    </div>
                                ) : (
                                    <div className="public-cms-media public-cms-media-empty">
                                        <BriefcaseBusiness
                                            aria-hidden="true"
                                            size={36}
                                        />
                                    </div>
                                )}
                                <h3>{service.title}</h3>
                                <p>{service.shortDescription}</p>
                                <Link
                                    href={`/services/${encodeURIComponent(service.slug)}`}
                                >
                                    Explore {service.title}
                                    <ArrowRight
                                        aria-hidden="true"
                                        size={17}
                                    />
                                </Link>
                            </article>
                        ))}
                    </div>
                ) : (
                    <div className="public-empty" role="status">
                        {unavailable
                            ? "Published services are temporarily unavailable."
                            : "No published services are available yet."}
                        {" "}
                        <Link href="/services#all-services">
                            View the service directory
                        </Link>
                    </div>
                )}
            </div>
        </section>
    );
}
