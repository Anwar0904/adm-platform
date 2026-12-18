import ContactFAQSection from "@/components/contact/contact-faq-section";
import ContactFormSection from "@/components/contact/contact-form-section";
import QueryClientProviderWrapper from "@/components/QueryClientProviderWrapper";
import ContactFinalCTASection from "@/components/contact/ContactFinalCTASection";
import ContactHeroSection from "@/components/contact/ContactHeroSection";
import WhyChooseADMSection from "@/components/contact/WhyChooseADMSection";
import ReducedMotionProvider from "@/components/ReducedMotionProvider";

export const metadata = createPublicMetadata({
    title: "Contact Arazi Digital Media",
    description: "Contact Arazi Digital Media to discuss a technology, marketing, AI or data challenge and explore a possible next step.",
    pathname: "/contact",
    openGraphDescription: "Start a conversation with Arazi Digital Media about your digital goals.",
});


export default function ContactPage() {
    return (
        <ReducedMotionProvider>
            <ContactHeroSection />
            <QueryClientProviderWrapper>
                <ContactFormSection />
            </QueryClientProviderWrapper>
            <WhyChooseADMSection />
            <ContactFinalCTASection />
            <ContactFAQSection />
        </ReducedMotionProvider>
    )
}
import { createPublicMetadata } from "@/lib/seo/metadata";
