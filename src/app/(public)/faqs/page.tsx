import FAQAccordion from "@/components/faqs/faq-accordion";
import FAQCategories from "@/components/faqs/faq-categories";
import FAQCTA from "@/components/faqs/faq-cta";
import FAQHero from "@/components/faqs/faq-hero";
import ReducedMotionProvider from "@/components/ReducedMotionProvider";

export const metadata = createPublicMetadata({
    title: "Frequently Asked Questions | Arazi Digital Media",
    description: "Find answers to common questions about working with Arazi Digital Media across technology, marketing, AI and data.",
    pathname: "/faqs",
    openGraphDescription: "Answers to common questions about ADM's capabilities and ways of working.",
});


export default function FAQsPage() {
    return (
        <ReducedMotionProvider>
            <FAQHero />
            <FAQCategories />
            <FAQAccordion />
            <FAQCTA />
        </ReducedMotionProvider>
    );
}
import { createPublicMetadata } from "@/lib/seo/metadata";
