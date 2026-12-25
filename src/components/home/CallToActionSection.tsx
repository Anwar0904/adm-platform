import Link from "@/components/layout/PublicRouteLink";
import { ArrowRight } from "lucide-react";

export default function CallToActionSection() {
    return (
        <section className="public-section">
            <div className="public-container public-cta">
                <div className="public-cta-copy">
                    <p className="public-kicker">Start a conversation</p>
                    <h2>Have a digital challenge in mind?</h2>
                    <p>
                        Tell us what you are trying to change. A consultation
                        can help clarify the problem and the next useful step.
                    </p>
                </div>
                <div className="public-cta-action">
                    <Link href="/consultation" className="public-button">
                        Request a consultation
                        <ArrowRight aria-hidden="true" size={17} />
                    </Link>
                </div>
            </div>
        </section>
    );
}
