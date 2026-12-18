import DeliveryProcess from "@/components/industries/DeliveryProcess";
import IndustriesGrid from "@/components/industries/IndustriesGrid";
import IndustriesHero from "@/components/industries/IndustriesHero";
import IndustryCTA from "@/components/industries/IndustryCTA";
import IndustryFaq from "@/components/industries/IndustryFaq";
import TechnologyExpertise from "@/components/industries/TechnologyExpertise";
import ReducedMotionProvider from "@/components/ReducedMotionProvider";

export const metadata = createPublicMetadata({
    title: "Industries | Arazi Digital Media",
    description: "Explore industry perspectives and digital solutions presented by Arazi Digital Media across technology, marketing, AI and data.",
    pathname: "/industries",
    openGraphDescription: "Explore the industries and business contexts addressed across ADM's capabilities.",
});

export default function IndustriesPage() {
    return (
        <ReducedMotionProvider>
            <IndustriesHero />
            <IndustriesGrid />
            <TechnologyExpertise />
            <DeliveryProcess />
            <IndustryFaq />
            <IndustryCTA />
        </ReducedMotionProvider>
    )
}
import { createPublicMetadata } from "@/lib/seo/metadata";
