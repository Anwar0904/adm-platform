import FeaturedSuccessStory from "@/components/testimonials/featured-success-story";
import TestimonialsCTA from "@/components/testimonials/testimonials-cta";
import TestimonialsGrid from "@/components/testimonials/testimonials-grid";
import TestimonialsHero from "@/components/testimonials/testimonials-hero";
import TrustSection from "@/components/testimonials/trust-section";
import Link from "next/link";
import { publicProofVisibility } from "@/config/public-proof-visibility";
import ReducedMotionProvider from "@/components/ReducedMotionProvider";

export const metadata = createPublicMetadata({
    title: "Customer Stories | Arazi Digital Media",
    description: "Explore Arazi Digital Media's Technology, Marketing, AI and Data capabilities while customer stories are reviewed for publication.",
    pathname: "/testimonials",
    openGraphDescription: "Customer stories are reviewed before publication. Explore Arazi Digital Media's connected digital capabilities.",
    robots: { index: false, follow: true },
});


export default function TestimonialsPage() {
    return (
        <ReducedMotionProvider>
            {publicProofVisibility.testimonialEvidence ? (
                <>
                    <TestimonialsHero />
                    <FeaturedSuccessStory />
                    <TestimonialsGrid />
                    <TrustSection />
                    <TestimonialsCTA />
                </>
            ) : (
                <section className="mx-auto max-w-5xl px-4 py-24 text-center text-white sm:px-6">
                    <h1 className="text-4xl font-bold">Customer stories</h1>
                    <p className="mx-auto mt-6 max-w-2xl text-slate-300">
                        Customer stories are being reviewed before publication. Learn about ADM&apos;s
                        Technology, Marketing, AI and Data capabilities.
                    </p>
                    <Link href="/services" className="mt-8 inline-flex rounded-xl bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700">
                        Explore our capabilities
                    </Link>
                </section>
            )}
        </ReducedMotionProvider>
    );
}
import { createPublicMetadata } from "@/lib/seo/metadata";
