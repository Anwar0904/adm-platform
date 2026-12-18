import test from "node:test";
import assert from "node:assert/strict";
import { Service } from "@/models/service.model";
import PublicContentService from "@/services/public-content.service";
import { CreateServiceSchema, UpdateServiceSchema } from "@/validators/service.validator";
import { PublicConsultationSchema } from "@/validators/public.validator";
import { createPublishedContentSitemapEntries } from "@/lib/seo/sitemap";
import { SERVICE_REVALIDATION_PATHS } from "@/lib/services/revalidate-service-surfaces";
import { publicServiceEligibilityFilter, resolvePublishedServiceTitle } from "@/lib/services/public-service-selection";

function queryResult<T>(value: T) {
  return {
    select() { return this; },
    populate() { return this; },
    sort() { return this; },
    skip() { return this; },
    limit() { return Promise.resolve(value); },
  };
}

const readyService = {
  title: "A legitimate service offering",
  shortDescription: "A real service description for customers.",
  content: "<p>Detailed service content with useful information.</p>",
  seo: { metaTitle: "A legitimate service offering", metaDescription: "A real service description for customers." },
};

test("published service listings are status-filtered and capability-filtered without exposing private projections", async (context) => {
  let filter: Record<string, unknown> | undefined;
  let projection = "";
  context.mock.method(Service, "find", (query: Record<string, unknown>) => {
    filter = query;
    return { select(value: string) { projection = value; return this; }, populate() { return this; }, sort() { return this; }, skip() { return this; }, limit() { return Promise.resolve([{ slug: "web-development" }]); } } as never;
  });
  context.mock.method(Service, "countDocuments", async () => 1 as never);

  const result = await PublicContentService.getServices({ page: 1, limit: 12, capability: "technology" });
  assert.deepEqual(filter, { status: "published", isDeleted: false, capability: "technology" });
  assert.match(projection, /shortDescription/);
  assert.doesNotMatch(projection, /author|createdBy|updatedBy|content/);
  assert.equal(result.pagination.total, 1);
});

test("unclassified legacy services remain included when no capability filter is selected", async (context) => {
  let filter: Record<string, unknown> | undefined;
  context.mock.method(Service, "find", (query: Record<string, unknown>) => { filter = query; return queryResult([]) as never; });
  context.mock.method(Service, "countDocuments", async () => 0 as never);
  await PublicContentService.getServices({ page: 1, limit: 12 });
  assert.deepEqual(filter, { status: "published", isDeleted: false });
});

test("an unpublished or deleted service is ineligible for consultation selection", () => {
  assert.deepEqual(publicServiceEligibilityFilter("web-development"), { slug: "web-development", status: "published", isDeleted: false });
});

test("consultation selection stores a title only after the server confirms the published service", async () => {
  const lookupFilters: Array<Record<string, unknown>> = [];
  const title = await resolvePublishedServiceTitle("web-development", async (filter) => {
    lookupFilters.push(filter);
    return { title: "Web Development" };
  });
  assert.equal(title, "Web Development");
  assert.deepEqual(lookupFilters[0], { slug: "web-development", status: "published", isDeleted: false });
  await assert.rejects(resolvePublishedServiceTitle("draft-service", async () => null), /no longer available/);
});

test("unfeatured published records remain in the complete directory query", async (context) => {
  let filter: Record<string, unknown> | undefined;
  context.mock.method(Service, "find", (query: Record<string, unknown>) => {
    filter = query;
    return queryResult([]) as never;
  });
  context.mock.method(Service, "countDocuments", async () => 0 as never);
  await PublicContentService.getServices({ page: 1, limit: 12 });
  assert.deepEqual(filter, { status: "published", isDeleted: false });
  assert.equal(Object.hasOwn(filter ?? {}, "featured"), false);
});

test("service directory pagination requests deterministic, non-overlapping pages", async (context) => {
  let offset = -1;
  let requestedLimit = -1;
  context.mock.method(Service, "find", () => ({
    select() { return this; }, populate() { return this; }, sort() { return this; },
    skip(value: number) { offset = value; return this; },
    limit(value: number) { requestedLimit = value; return Promise.resolve([]); },
  }) as never);
  context.mock.method(Service, "countDocuments", async () => 29 as never);
  const result = await PublicContentService.getServices({ page: 2, limit: 12 });
  assert.equal(offset, 12);
  assert.equal(requestedLimit, 12);
  assert.equal(result.pagination.totalPages, 3);
  assert.equal(result.pagination.total, 29);
});

test("database failures reject instead of becoming an empty published collection", async (context) => {
  context.mock.method(Service, "find", () => { throw new Error("temporary database failure"); });
  context.mock.method(Service, "countDocuments", async () => 0 as never);
  await assert.rejects(PublicContentService.getServices({ page: 1, limit: 12 }), /temporary database failure/);
});

test("an unpublished detail record is queried only through the published detail filter", async (context) => {
  let filter: Record<string, unknown> | undefined;
  const query = { select() { return this; }, populate() { return this; }, then(resolve: (value: null) => unknown) { return Promise.resolve(null).then(resolve); } };
  context.mock.method(Service, "findOne", (queryFilter: Record<string, unknown>) => { filter = queryFilter; return query as never; });
  await assert.rejects(PublicContentService.getServiceBySlug("web-development"), /Service not found/);
  assert.deepEqual(filter, { slug: "web-development", status: "published", isDeleted: false });
});

test("featured discovery is limited to six published services", async (context) => {
  let filter: Record<string, unknown> | undefined;
  let requestedLimit = 0;
  context.mock.method(Service, "find", (query: Record<string, unknown>) => {
    filter = query;
    return { select() { return this; }, populate() { return this; }, sort() { return this; }, limit(value: number) { requestedLimit = value; return Promise.resolve([]); } } as never;
  });
  await PublicContentService.getFeaturedServices(40);
  assert.deepEqual(filter, { status: "published", isDeleted: false, featured: true });
  assert.equal(requestedLimit, 6);
});

test("related discovery excludes the current service and supports capability-first results", async (context) => {
  let filter: Record<string, unknown> | undefined;
  context.mock.method(Service, "find", (query: Record<string, unknown>) => {
    filter = query;
    return queryResult([]) as never;
  });
  await PublicContentService.getRelatedServices("web-development", "technology", 3);
  assert.deepEqual(filter, { status: "published", isDeleted: false, slug: { $ne: "web-development" }, capability: "technology" });
});

test("reserved capability slugs cannot be created or assigned during edits", () => {
  assert.equal(CreateServiceSchema.safeParse({ ...readyService, slug: "web-development", capability: "technology" }).success, true);
  for (const slug of ["technology", "marketing", "ai", "data"]) {
    assert.equal(CreateServiceSchema.safeParse({ ...readyService, slug }).success, false);
    assert.equal(UpdateServiceSchema.safeParse({ slug }).success, false);
  }
});

test("draft services remain creatable while publication validation remains enforced", () => {
  assert.equal(CreateServiceSchema.safeParse({ title: "A draft", status: "draft" }).success, true);
  assert.equal(CreateServiceSchema.safeParse({ ...readyService, status: "published" }).success, true);
  assert.equal(CreateServiceSchema.safeParse({ title: "A draft", status: "published" }).success, false);
});

test("consultation service slug remains optional and bounded", () => {
  const base = { fullName: "Test User", email: "test@example.com", phone: "", company: "", website: "", serviceInterestLabels: [], budget: "", message: "A sufficiently detailed project request." , projectTitle: "A test project", projectType: "Software", timeline: "Flexible", preferredContact: "email" as const };
  assert.equal(PublicConsultationSchema.safeParse(base).success, true);
  assert.equal(PublicConsultationSchema.safeParse({ ...base, serviceSlug: "web-development" }).success, true);
  assert.equal(PublicConsultationSchema.safeParse({ ...base, serviceSlug: "x".repeat(181) }).success, false);
});

test("service mutations invalidate every principal discovery surface and the CMS sitemap", () => {
  for (const required of ["/", "/services", "/services/technology", "/services/marketing", "/services/ai", "/services/data", "/services/[slug]", "/cms-sitemap.xml"]) {
    assert.equal(SERVICE_REVALIDATION_PATHS.includes(required as typeof SERVICE_REVALIDATION_PATHS[number]), true);
  }
});

test("sitemap keeps legacy unclassified published services and excludes drafts", () => {
  const entries = createPublishedContentSitemapEntries("https://www.arazidigitalmedia.com", "services", [
    { slug: "legacy-service", status: "published" },
    { slug: "draft-service", status: "draft" },
  ], "monthly", 0.8);
  assert.deepEqual(entries.map((entry) => entry.url), ["https://www.arazidigitalmedia.com/services/legacy-service"]);
});
