import AuthorSpotlightSection from "@/components/blog/AuthorSpotlightSection";
import BlogFAQSection from "@/components/blog/BlogFAQSection";
import BlogFinalCTASection from "@/components/blog/BlogFinalCTASection";
import { createPublicMetadata } from "@/lib/seo/metadata";
import BlogHeroSection from "@/components/blog/BlogHeroSection";
import FeaturedArticlesSection from "@/components/blog/FeaturedArticlesSection";
import LatestArticlesSection from "@/components/blog/LatestArticlesSection";
import NewsletterCTASection from "@/components/blog/NewsletterCTASection";
import ReadingTopicsSection from "@/components/blog/ReadingTopicsSection";
import TrendingArticlesSection from "@/components/blog/TrendingArticlesSection";

export const metadata = createPublicMetadata({
    title: "Insights on Technology, Marketing, AI & Data | Arazi Digital Media",
    description: "Read ADM insights on technology, digital marketing, artificial intelligence and data, with practical ideas for digital teams.",
    pathname: "/blogs",
    openGraphDescription: "Practical perspectives from Arazi Digital Media on technology, marketing, AI and data.",
});

export default function BlogPage() {
    return (
        <>
            <BlogHeroSection />
            <FeaturedArticlesSection />
            <TrendingArticlesSection />
            <LatestArticlesSection />
            <NewsletterCTASection />
            <ReadingTopicsSection />
            <AuthorSpotlightSection />
            <BlogFAQSection />
            <BlogFinalCTASection />
        </>
    )
}
