import ContactFAQSection from "@/components/contact/contact-faq-section";
import ContactFormSection from "@/components/contact/contact-form-section";
import ContactFinalCTASection from "@/components/contact/ContactFinalCTASection";
import ContactHeroSection from "@/components/contact/ContactHeroSection";
import WhyChooseADMSection from "@/components/contact/WhyChooseADMSection";

export const metadata = createPublicMetadata({
    title: "Contact Arazi Digital Media",
    description: "Contact Arazi Digital Media to discuss a technology, marketing, AI or data challenge and explore a possible next step.",
    pathname: "/contact",
    openGraphDescription: "Start a conversation with Arazi Digital Media about your digital goals.",
});


export default function ContactPage() {
    return (
        <>
            <ContactHeroSection />
            <ContactFormSection />
            <WhyChooseADMSection />
            <ContactFinalCTASection />
            <ContactFAQSection />
        </>
    )
}
import { createPublicMetadata } from "@/lib/seo/metadata";
