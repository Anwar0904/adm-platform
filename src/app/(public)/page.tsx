import HomeMotion from "@/components/home/HomeMotion";
import { connection } from "next/server";
import { createPublicMetadata } from "@/lib/seo/metadata";
import CallToActionSection from "@/components/home/CallToActionSection";
import FaqSection from "@/components/home/FaqSection";
import { Hero } from "@/components/home/hero";
import { publicProofVisibility } from "@/config/public-proof-visibility";
import LatestBlogsSection from "@/components/home/LatestBlogsSection";
import PortfolioSection from "@/components/home/PortfolioSection";
import { Industries, People } from "@/components/home/CmsHighlights";
import { Goals, Specialties } from "@/components/home/Solutions";
import ProcessSection, { Technology } from "@/components/home/ProcessSection";
import ServicesSection from "@/components/home/services";
import FeaturedCmsServices from "@/components/home/services/FeaturedCmsServices";
import StatsSection from "@/components/home/stats";
import TestimonialsSection from "@/components/home/TestimonialsSection";
import TrustedCompanies from "@/components/home/trusted";

export const metadata = createPublicMetadata({
  title: "Arazi Digital Media | Technology, Marketing, AI & Data",
  description: "Arazi Digital Media brings together technology, marketing, AI and data to help organizations build digital products, reach audiences and make better use of information.",
  pathname: "/",
  openGraphDescription: "Building What's Next for the Digital Economy. Arazi Digital Media brings together Technology, Marketing, AI and Data.",
});

export default async function HomePage() {
  await connection();
  return (
    <>
      <Hero />
      {publicProofVisibility.homepageClientLogos && <TrustedCompanies />}
      <HomeMotion>
        <ServicesSection />
        <FeaturedCmsServices />
        {publicProofVisibility.homepageMetrics && <StatsSection />}
        <Specialties />
        <Goals />
        <Industries />
        <PortfolioSection />
        <ProcessSection />
        <Technology />
        <People />
        {publicProofVisibility.homepageTestimonials && <TestimonialsSection />}
        <LatestBlogsSection />
        <FaqSection />
        <CallToActionSection />
      </HomeMotion>
    </>
  );
}
