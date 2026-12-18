import { revalidatePath } from "next/cache";

export const SERVICE_REVALIDATION_PATHS = [
  "/",
  "/services",
  "/services/technology",
  "/services/marketing",
  "/services/ai",
  "/services/data",
  "/services/[slug]",
  "/cms-sitemap.xml",
] as const;

/** CMS mutations must refresh every public service discovery surface and sitemap. */
export function revalidateServiceSurfaces(slugs: Array<string | null | undefined> = []) {
  for (const path of SERVICE_REVALIDATION_PATHS) {
    if (path === "/services/[slug]") revalidatePath(path, "page");
    else revalidatePath(path);
  }
  for (const slug of new Set(slugs.filter((value): value is string => Boolean(value)))) {
    revalidatePath(`/services/${encodeURIComponent(slug)}`);
  }
}
