
import { createPublicMetadata } from "@/lib/seo/metadata";
import FAQPreviewSection from "@/components/services/faq-preview-section";
import ServicesHeroSection from "@/components/services/hero-section";
import ProcessSection from "@/components/services/process-section";
import ServicesCTASection from "@/components/services/services-cta-section";
import ServicesGridSection from "@/components/services/services-grid-section";
import TechnologiesSection from "@/components/services/technologies-section";
import WhyADMSection from "@/components/services/why-adm-section";
import ReducedMotionProvider from "@/components/ReducedMotionProvider";
import { ServiceDirectory } from "@/components/services/service-directory";
import { connectDB } from "@/lib/db";
import PublicContentService from "@/services/public-content.service";

const capabilities = new Set(["technology", "marketing", "ai", "data"]);

export const metadata = createPublicMetadata({
  title: "Technology, Marketing, AI & Data Capabilities | Arazi Digital Media",
  description: "Explore Arazi Digital Media's Technology, Marketing, AI and Data capabilities, including software development, SEO, paid media, AI automation and business analytics.",
  pathname: "/services",
  openGraphDescription: "Connected digital services across technology, marketing, artificial intelligence and data from Arazi Digital Media.",
});

export default async function ServicesPage({ searchParams }: { searchParams: Promise<{ capability?: string; page?: string }> }) {
  const query = await searchParams;
  const capability = query.capability && capabilities.has(query.capability) ? query.capability as "technology" | "marketing" | "ai" | "data" : "";
  const requestedPage = Number.parseInt(query.page ?? "1", 10);
  const page = Number.isFinite(requestedPage) ? Math.max(1, requestedPage) : 1;
  let directory = { services: [] as Array<{ title: string; slug: string; shortDescription?: string; featuredImage?: { url?: string; alt?: string } | null }>, totalPages: 0 };
  let directoryError = false;
  try {
    await connectDB();
    const result = await PublicContentService.getServices({ page, limit: 12, ...(capability ? { capability } : {}) });
    directory = { services: result.services as typeof directory.services, totalPages: result.pagination.totalPages };
  } catch {
    directoryError = true;
  }

  return (
    <ReducedMotionProvider>
      <div className="min-h-screen">
        <ServicesHeroSection />
        <ServicesGridSection />
        <ServiceDirectory services={directory.services} capability={capability} page={page} totalPages={directory.totalPages} error={directoryError} />
        <WhyADMSection />
        <ProcessSection />
        <TechnologiesSection />
        <FAQPreviewSection />
        <ServicesCTASection />
      </div>
    </ReducedMotionProvider>
  );
}
