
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
import { redirect } from "next/navigation";
import { createServiceDirectoryMetadata, getServiceDirectoryPageRedirect, serviceDirectoryPageNumber, type ServiceDirectorySearchParams } from "@/lib/seo/service-directory-metadata";

export async function generateMetadata({ searchParams }: { searchParams: Promise<ServiceDirectorySearchParams> }) {
  return createServiceDirectoryMetadata(await searchParams);
}

export default async function ServicesPage({ searchParams }: { searchParams: Promise<ServiceDirectorySearchParams> }) {
  const query = await searchParams;
  const rawCapability = Array.isArray(query.capability) ? query.capability[0] : query.capability;
  const capability = rawCapability && ["technology", "marketing", "ai", "data"].includes(rawCapability)
    ? rawCapability as "technology" | "marketing" | "ai" | "data"
    : "";
  const page = serviceDirectoryPageNumber(query.page);
  let directory = { services: [] as Array<{ title: string; slug: string; shortDescription?: string; featuredImage?: { url?: string; alt?: string } | null }>, totalPages: 0 };
  let directoryError = false;
  let directoryRedirect: string | null = null;
  try {
    await connectDB();
    const result = await PublicContentService.getServices({ page, limit: 12, ...(capability ? { capability } : {}) });
    directory = { services: result.services as typeof directory.services, totalPages: result.pagination.totalPages };
    directoryRedirect = getServiceDirectoryPageRedirect(page, result.pagination.totalPages, capability);
  } catch {
    directoryError = true;
  }

  if (directoryRedirect) redirect(directoryRedirect);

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
