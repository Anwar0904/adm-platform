import FAQAccordion from "@/components/faqs/faq-accordion";
import FAQCategories from "@/components/faqs/faq-categories";
import FAQCTA from "@/components/faqs/faq-cta";
import FAQHero from "@/components/faqs/faq-hero";
import ReducedMotionProvider from "@/components/ReducedMotionProvider";
import { connectDB } from "@/lib/db";
import PublicContentService from "@/services/public-content.service";
import { faqs as fallbackFaqs } from "@/lib/dummy/faqs";

export const metadata = createPublicMetadata({
    title: "Frequently Asked Questions | Arazi Digital Media",
    description: "Find answers to common questions about working with Arazi Digital Media across technology, marketing, AI and data.",
    pathname: "/faqs",
    openGraphDescription: "Answers to common questions about ADM's capabilities and ways of working.",
});


export const dynamic = "force-dynamic";

export default async function FAQsPage() {
    let faqs: Array<{ id: string; category: string; question: string; answer: string }> = [];
    try {
        await connectDB();
        const result = await PublicContentService.getFAQs({ page: 1, limit: 100 });
        faqs = result.faqs.map((faq) => ({ id: faq._id.toString(), category: faq.category, question: faq.question, answer: faq.answer }));
    } catch {
        console.error("Published FAQ content unavailable; showing the existing fallback FAQ content.");
        faqs = fallbackFaqs;
    }
    return (
        <ReducedMotionProvider>
            <FAQHero />
            <FAQCategories />
            <FAQAccordion faqs={faqs} />
            <FAQCTA />
        </ReducedMotionProvider>
    );
}
import { createPublicMetadata } from "@/lib/seo/metadata";
