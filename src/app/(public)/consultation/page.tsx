import ConsultationFaqSection from "@/components/consultation/consultation-faq-section";
import ConsultationFinalCTASection from "@/components/consultation/consultation-final-cta-section";
import ConsultationProcessSection from "@/components/consultation/consultation-process-section";
import ConsultationRequestSection from "@/components/consultation/consultation-request-section";
import ConsultationHero from "@/components/consultation/ConsultationHero";
import ReducedMotionProvider from "@/components/ReducedMotionProvider";

export const metadata = createPublicMetadata({
    title: "Request a Consultation | Arazi Digital Media",
    description: "Share your goals with Arazi Digital Media and request a conversation about technology, marketing, AI or data.",
    pathname: "/consultation",
    openGraphDescription: "Request a conversation with Arazi Digital Media about your project or business challenge.",
});

export default function ConsultationPage() {
    return (
        <ReducedMotionProvider>
            <ConsultationHero />
            <ConsultationRequestSection />
            <ConsultationProcessSection />
            <ConsultationFaqSection />
            <ConsultationFinalCTASection />
        </ReducedMotionProvider>
    )
}
import { createPublicMetadata } from "@/lib/seo/metadata";
