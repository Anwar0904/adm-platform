
import { createPublicMetadata } from "@/lib/seo/metadata";
import FAQPreviewSection from "@/components/services/faq-preview-section";
import ServicesHeroSection from "@/components/services/hero-section";
import ProcessSection from "@/components/services/process-section";
import ServicesCTASection from "@/components/services/services-cta-section";
import ServicesGridSection from "@/components/services/services-grid-section";
import TechnologiesSection from "@/components/services/technologies-section";
import WhyADMSection from "@/components/services/why-adm-section";
import ReducedMotionProvider from "@/components/ReducedMotionProvider";

export const metadata = createPublicMetadata({
  title: "Technology, Marketing, AI & Data Capabilities | Arazi Digital Media",
  description: "Explore Arazi Digital Media's Technology, Marketing, AI and Data capabilities, including software development, SEO, paid media, AI automation and business analytics.",
  pathname: "/services",
  openGraphDescription: "Connected digital services across technology, marketing, artificial intelligence and data from Arazi Digital Media.",
});

export default function ServicesPage() {
  return (
    <ReducedMotionProvider>
      <main className="min-h-screen">
        <ServicesHeroSection />
        <ServicesGridSection />
        <WhyADMSection />
        <ProcessSection />
        <TechnologiesSection />
        <FAQPreviewSection />
        <ServicesCTASection />
      </main>
    </ReducedMotionProvider>
  );
}
