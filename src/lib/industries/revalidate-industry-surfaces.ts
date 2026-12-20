import { revalidatePath } from "next/cache";

export const INDUSTRY_REVALIDATION_PATHS = [
  "/industries",
  "/industries/[slug]",
  "/cms-sitemap.xml",
] as const;

export function industryRevalidationTargets(slugs: Array<string | null | undefined> = []) {
  return [
    { path: "/industries", type: undefined as "page" | undefined },
    { path: "/industries/[slug]", type: "page" as const },
    { path: "/cms-sitemap.xml", type: undefined as "page" | undefined },
    ...[...new Set(slugs.filter((value): value is string => Boolean(value)))].map((slug) => ({ path: `/industries/${encodeURIComponent(slug)}`, type: undefined as "page" | undefined })),
  ];
}

export function revalidateIndustrySurfaces(slugs: Array<string | null | undefined> = []) {
  for (const target of industryRevalidationTargets(slugs)) {
    if (target.type) revalidatePath(target.path, target.type);
    else revalidatePath(target.path);
  }
}
