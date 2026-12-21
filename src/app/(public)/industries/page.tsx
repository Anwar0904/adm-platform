import DeliveryProcess from "@/components/industries/DeliveryProcess";
import IndustriesGrid from "@/components/industries/IndustriesGrid";
import IndustriesHero from "@/components/industries/IndustriesHero";
import IndustryCTA from "@/components/industries/IndustryCTA";
import IndustryFaq from "@/components/industries/IndustryFaq";
import TechnologyExpertise from "@/components/industries/TechnologyExpertise";
import { createPublicMetadata } from "@/lib/seo/metadata";
import { connectDB } from "@/lib/db";
import PublicContentService from "@/services/public-content.service";
import type { PublishedIndustryCardSource } from "@/lib/industries/industry-directory";

export const dynamic = "force-dynamic";

export const metadata = createPublicMetadata({
    title: "Industries | Arazi Digital Media",
    description: "Explore industry perspectives and digital solutions presented by Arazi Digital Media across technology, marketing, AI and data.",
    pathname: "/industries",
    openGraphDescription: "Explore the industries and business contexts addressed across ADM's capabilities.",
});

export default async function IndustriesPage() {
    let industries: PublishedIndustryCardSource[] = [];
    let industriesUnavailable = false;
    try {
        await connectDB();
        const result = await PublicContentService.getIndustryDiscoveryRecords({ page: 1, limit: 100 });
        industries = result.industries.map((industry) => ({
            title: industry.title,
            slug: industry.slug,
            shortDescription: industry.shortDescription,
            technologies: industry.technologies ?? [],
            status: industry.status,
            isDeleted: industry.isDeleted,
            featuredImage: industry.featuredImage && typeof industry.featuredImage === "object"
                ? { url: "url" in industry.featuredImage && typeof industry.featuredImage.url === "string" ? industry.featuredImage.url : undefined, alt: "alt" in industry.featuredImage && typeof industry.featuredImage.alt === "string" ? industry.featuredImage.alt : undefined }
                : null,
        }));
    } catch {
        industriesUnavailable = true;
        console.error("Published industry content unavailable; showing the existing curated industry list.");
    }
    return (
        <>
            <IndustriesHero />
            <IndustriesGrid industries={industries} cmsUnavailable={industriesUnavailable} />
            <TechnologyExpertise />
            <DeliveryProcess />
            <IndustryFaq />
            <IndustryCTA />
        </>
    )
}
