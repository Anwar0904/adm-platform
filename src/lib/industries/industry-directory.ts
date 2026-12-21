import { INDUSTRY_DIRECTORY_CATALOG, normalizeIndustryTitle } from "@/constants/industry-directory-catalog";

export type PublishedIndustryCardSource = {
  title: string;
  slug: string;
  shortDescription: string;
  status: "draft" | "published" | "archived";
  isDeleted?: boolean;
  technologies?: string[];
  featuredImage?: { url?: string; alt?: string } | null;
};

export function buildIndustryDirectoryCards(records: PublishedIndustryCardSource[]) {
  const uniquePublished: PublishedIndustryCardSource[] = [];
  const seenNames = new Set<string>();
  const seenSlugs = new Set<string>();

  for (const record of records) {
    if (record.status !== "published" || record.isDeleted === true) continue;
    const normalizedName = normalizeIndustryTitle(record.title);
    const normalizedSlug = record.slug.toLowerCase();
    if (seenNames.has(normalizedName) || seenSlugs.has(normalizedSlug)) continue;
    seenNames.add(normalizedName);
    seenSlugs.add(normalizedSlug);
    uniquePublished.push(record);
  }

  const publishedNames = new Set(uniquePublished.map((record) => normalizeIndustryTitle(record.title)));
  const publishedSlugs = new Set(uniquePublished.map((record) => record.slug.toLowerCase()));
  const legacy = INDUSTRY_DIRECTORY_CATALOG.filter((entry) =>
    !publishedSlugs.has(entry.slug.toLowerCase()) &&
    !publishedNames.has(normalizeIndustryTitle(entry.title))
  );

  return { published: uniquePublished, legacy };
}
