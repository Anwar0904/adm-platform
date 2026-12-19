import { createPublicMetadata } from "./metadata";

const capabilities = new Set(["technology", "marketing", "ai", "data"]);

export type ServiceDirectorySearchParams = {
  capability?: string | string[];
  page?: string | string[];
};

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export function serviceDirectoryPageNumber(value: string | string[] | undefined) {
  const raw = first(value);
  return raw && /^[1-9]\d{0,3}$/.test(raw) ? Number(raw) : 1;
}

export function getServiceDirectoryPageRedirect(page: number, totalPages: number, capability: string) {
  const lastPage = Number.isInteger(totalPages) && totalPages > 0 ? totalPages : 1;
  if (!Number.isInteger(page) || page <= lastPage || page < 1) return null;

  const query = new URLSearchParams();
  if (capabilities.has(capability)) query.set("capability", capability);
  if (lastPage > 1) query.set("page", String(lastPage));
  const search = query.toString();
  return `/services${search ? `?${search}` : ""}#all-services`;
}

export function createServiceDirectoryMetadata(query: ServiceDirectorySearchParams) {
  const rawCapability = first(query.capability);
  const capability = rawCapability && capabilities.has(rawCapability) ? rawCapability : "";
  const page = serviceDirectoryPageNumber(query.page);

  return createPublicMetadata({
    title: "Technology, Marketing, AI & Data Capabilities | Arazi Digital Media",
    description: "Explore Arazi Digital Media's Technology, Marketing, AI and Data capabilities, including software development, SEO, paid media, AI automation and business analytics.",
    pathname: "/services",
    ...(capability ? { robots: { index: false, follow: true } } : { canonicalPage: page }),
    openGraphDescription: "Connected digital services across technology, marketing, artificial intelligence and data from Arazi Digital Media.",
  });
}
