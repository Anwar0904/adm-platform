import Link from "@/components/layout/PublicRouteLink";
import { ArrowRight } from "lucide-react";
import { pillarServices } from "@/components/services/pillar-services";

export type PublicService = {
    _id: string;
    title: string;
    slug: string;
    shortDescription?: string;
    description?: string;
    content?: string;
    icon?: string | null;
    banner?: string | { _id?: string; url?: string } | null;
    featuredImage?: string | { _id?: string; url?: string } | null;
    features?: { title: string; description: string }[];
    faqs?: { question: string; answer: string }[];
    status: string;
    featured?: boolean;
    sortOrder?: number;
};

const capabilities = [
    { number: "01", ...pillarServices.technology },
    { number: "02", ...pillarServices.marketing },
    { number: "03", ...pillarServices.ai },
    { number: "04", ...pillarServices.data },
] as const;

export default function ServicesSection() {
    return (
        <section className="public-section">
            <div className="public-container public-capabilities-layout">
                <div className="public-capabilities-intro">
                    <p className="public-kicker">Capabilities</p>
                    <div className="public-section-heading">
                        <h2>Four neighbouring plots, one practical system.</h2>
                        <p>
                            Each capability has a clear role. Together they help
                            a project move from a defined need to a useful
                            digital outcome.
                        </p>
                    </div>
                </div>

                <div className="public-capabilities-list">
                    {capabilities.map((capability) => (
                        <article
                            key={capability.slug}
                            className="public-capability-row"
                        >
                            <span className="public-capability-number">
                                {capability.number}
                            </span>
                            <div>
                                <h3>{capability.pillar}</h3>
                                <p>{capability.shortDescription}</p>
                                <ul>
                                    {capability.features.map((feature) => (
                                        <li key={feature.title}>
                                            {feature.title}
                                        </li>
                                    ))}
                                </ul>
                                <Link
                                    href={`/services/${capability.slug}`}
                                    className="public-button-secondary"
                                >
                                    Explore {capability.pillar}
                                    <ArrowRight
                                        aria-hidden="true"
                                        size={17}
                                    />
                                </Link>
                            </div>
                        </article>
                    ))}
                </div>
            </div>
        </section>
    );
}
