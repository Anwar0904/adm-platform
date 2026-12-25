import Link from "@/components/layout/PublicRouteLink";
import { ArrowRight } from "lucide-react";

export default function PortfolioSection() {
    return (
        <section className="public-section">
            <div className="public-container public-portfolio-note">
                <div>
                    <p className="public-kicker">Selected work</p>
                    <div className="public-section-heading">
                        <h2>
                            Project examples appear only when publication is
                            approved.
                        </h2>
                    </div>
                </div>
                <div>
                    <p>
                        ADM keeps client permission at the centre of the
                        portfolio. Until evidence and publication approval are
                        in place, this site does not invent case studies or
                        results.
                    </p>
                    <Link href="/portfolio" className="public-button-secondary">
                        View selected work
                        <ArrowRight aria-hidden="true" size={17} />
                    </Link>
                </div>
            </div>
        </section>
    );
}
