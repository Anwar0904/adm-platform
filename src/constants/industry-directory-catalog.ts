/**
 * Transitional directory copy retained until the matching CMS drafts have
 * been reviewed and published. The same records seed the owner-operated
 * migration, so visible legacy cards and draft slugs stay aligned.
 */
export const INDUSTRY_DIRECTORY_CATALOG = [
  { title: "Healthcare", slug: "healthcare", shortDescription: "Healthcare platforms, patient management systems and digital workflows.", imageUrl: "https://images.unsplash.com/photo-1576091160550-2173dba999ef?w=900&q=80", technologies: ["AI", "Cloud", "Workflows"], icon: "healthcare", color: "from-blue-600 to-cyan-500" },
  { title: "Education", slug: "education", shortDescription: "Learning platforms, virtual classrooms and digital learning tools.", imageUrl: "https://images.unsplash.com/photo-1509062522246-3755977927d7?w=900&q=80", technologies: ["LMS", "AI", "Analytics"], icon: "education", color: "from-indigo-600 to-blue-500" },
  { title: "Finance", slug: "finance", shortDescription: "Fintech applications, payment systems and financial automation.", imageUrl: "https://images.unsplash.com/photo-1554224155-6726b3ff858f?w=900&q=80", technologies: ["FinTech", "Payments", "Automation"], icon: "finance", color: "from-blue-700 to-sky-500" },
  { title: "E-Commerce", slug: "ecommerce", shortDescription: "Online stores, recommendations and customer experiences.", imageUrl: "https://images.unsplash.com/photo-1556740749-887f6717d7e4?w=900&q=80", technologies: ["Next.js", "Payments", "AI"], icon: "commerce", color: "from-cyan-600 to-blue-600" },
  { title: "Logistics", slug: "logistics", shortDescription: "Fleet management, warehouse workflows and supply-chain data.", imageUrl: "https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?w=900&q=80", technologies: ["Tracking", "IoT", "Automation"], icon: "logistics", color: "from-sky-600 to-blue-600" },
  { title: "Real Estate", slug: "real-estate", shortDescription: "Property portals, customer systems and digital property experiences.", imageUrl: "https://images.unsplash.com/photo-1560518883-ce09059eeffa?w=900&q=80", technologies: ["CRM", "Portal", "Maps"], icon: "real-estate", color: "from-blue-500 to-indigo-600" },
  { title: "Manufacturing", slug: "manufacturing", shortDescription: "Manufacturing systems, connected workflows and operational data.", imageUrl: "https://images.unsplash.com/photo-1565008447742-97f6f38c985c?w=900&q=80", technologies: ["IoT", "AI", "ERP"], icon: "manufacturing", color: "from-cyan-700 to-blue-700" },
  { title: "Technology", slug: "technology", shortDescription: "SaaS platforms, cloud architecture and software products.", imageUrl: "https://images.unsplash.com/photo-1518770660439-4636190af475?w=900&q=80", technologies: ["Cloud", "SaaS", "DevOps"], icon: "technology", color: "from-indigo-600 to-cyan-500" },
] as const;

export type IndustryDirectoryCatalogEntry = (typeof INDUSTRY_DIRECTORY_CATALOG)[number];
export const INDUSTRY_IMPORT_CATALOG = INDUSTRY_DIRECTORY_CATALOG.filter((entry) => entry.slug !== "healthcare");

export function normalizeIndustryTitle(value: string) {
  return value.toLowerCase().replace(/\b(updated|industry|sector)\b/g, " ").replace(/[^a-z0-9]+/g, " ").trim();
}

export function buildIndustryDraft(entry: IndustryDirectoryCatalogEntry, sortOrder: number) {
  return {
    title: entry.title,
    slug: entry.slug,
    shortDescription: entry.shortDescription,
    content: `<p>${entry.shortDescription}</p>`,
    featuredImage: null,
    gallery: [],
    services: [],
    technologies: [...entry.technologies],
    faqs: [],
    seo: {
      metaTitle: `${entry.title} | Arazi Digital Media`,
      metaDescription: entry.shortDescription,
      keywords: [...entry.technologies],
      canonicalUrl: "",
      robots: "index,follow",
    },
    status: "draft" as const,
    featured: false,
    sortOrder,
  };
}

export type ExistingIndustryIdentity = { title: string; slug: string; isDeleted?: boolean };

export function planIndustryDraftImport(
  existing: ExistingIndustryIdentity[],
  catalog = INDUSTRY_IMPORT_CATALOG,
) {
  return catalog.map((entry, index) => {
    const slugMatch = existing.find((item) => item.slug === entry.slug);
    const titleMatch = existing.find((item) => normalizeIndustryTitle(item.title) === normalizeIndustryTitle(entry.title));
    if (slugMatch?.isDeleted || titleMatch?.isDeleted) return { entry, sortOrder: (index + 1) * 10, action: "conflict" as const, reason: "a matching soft-deleted record exists; review or restore it in CMS" };
    if (slugMatch && normalizeIndustryTitle(slugMatch.title) !== normalizeIndustryTitle(entry.title)) return { entry, sortOrder: (index + 1) * 10, action: "conflict" as const, reason: `slug '${entry.slug}' belongs to '${slugMatch.title}'` };
    if (titleMatch) return { entry, sortOrder: (index + 1) * 10, action: "skip-existing" as const, reason: `matching industry already exists with slug '${titleMatch.slug}'` };
    if (slugMatch) return { entry, sortOrder: (index + 1) * 10, action: "skip-existing" as const, reason: "matching active slug exists" };
    return { entry, sortOrder: (index + 1) * 10, action: "create-draft" as const, reason: "no matching active record" };
  });
}
