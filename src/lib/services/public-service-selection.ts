import { ApiError } from "@/lib/api/api-error";

export function publicServiceEligibilityFilter(slug: string) {
  return { slug, status: "published", isDeleted: false } as const;
}

export async function resolvePublishedServiceTitle(
  slug: string,
  lookup: (filter: ReturnType<typeof publicServiceEligibilityFilter>) => Promise<{ title: string } | null>,
) {
  const service = await lookup(publicServiceEligibilityFilter(slug));
  if (!service) throw new ApiError(400, "The selected service is no longer available. Please choose another service.");
  return service.title;
}
