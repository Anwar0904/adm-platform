import { CANONICAL_SITE_URL } from "@/config/site";
import { serializeJsonLd } from "./metadata";

export type BreadcrumbItem = { name: string; url: string };

export function createBreadcrumbListJsonLd(items: BreadcrumbItem[]) {
  return serializeJsonLd({
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map(({ name, url }, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name,
      item: url,
    })),
  });
}

export function createServiceJsonLd(input: {
  name: string;
  description?: string;
  url: string;
}) {
  const origin = new URL(CANONICAL_SITE_URL).origin;
  const service = {
    "@type": "Service",
    "@id": `${input.url}#service`,
    name: input.name,
    ...(input.description?.trim() ? { description: input.description.trim() } : {}),
    url: input.url,
    provider: { "@id": `${origin}/#organization` },
  };
  const breadcrumbs = {
    "@type": "BreadcrumbList",
    "@id": `${input.url}#breadcrumb`,
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: `${origin}/` },
      { "@type": "ListItem", position: 2, name: "Services", item: `${origin}/services` },
      { "@type": "ListItem", position: 3, name: input.name, item: input.url },
    ],
  };

  return serializeJsonLd({ "@context": "https://schema.org", "@graph": [service, breadcrumbs] });
}

export function createIndustryJsonLd(input: {
  name: string;
  description?: string;
  url: string;
}) {
  const origin = new URL(CANONICAL_SITE_URL).origin;
  return serializeJsonLd({
    "@context": "https://schema.org",
    "@type": "WebPage",
    "@id": `${input.url}#webpage`,
    name: input.name,
    ...(input.description?.trim() ? { description: input.description.trim() } : {}),
    url: input.url,
    isPartOf: { "@id": `${origin}/#website` },
  });
}
