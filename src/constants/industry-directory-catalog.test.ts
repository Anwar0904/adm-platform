import test from "node:test";
import assert from "node:assert/strict";
import { buildIndustryDraft, INDUSTRY_IMPORT_CATALOG, INDUSTRY_DIRECTORY_CATALOG, planIndustryDraftImport } from "./industry-directory-catalog";

test("industry import catalog contains only the seven missing legacy sectors and builds owner-review drafts", () => {
  assert.deepEqual(INDUSTRY_IMPORT_CATALOG.map((entry) => entry.slug), ["education", "finance", "ecommerce", "logistics", "real-estate", "manufacturing", "technology"]);
  const draft = buildIndustryDraft(INDUSTRY_IMPORT_CATALOG[0], 10);
  assert.equal(draft.status, "draft");
  assert.equal(draft.slug, "education");
  assert.match(draft.content, /Learning platforms/);
  assert.deepEqual(draft.services, []);
  assert.deepEqual(draft.technologies, ["LMS", "AI", "Analytics"]);
  assert.equal(draft.sortOrder, 10);
});

test("industry import is idempotent and preserves existing Healthcare records and custom slugs", () => {
  const existing = [
    { title: "Healthcare Updated", slug: "healthcare-updated" },
    { title: "Education", slug: "education" },
    { title: "Finance", slug: "custom-finance" },
  ];
  const plan = planIndustryDraftImport(existing);
  const importedSlugs: string[] = INDUSTRY_IMPORT_CATALOG.map((item) => item.slug);
  assert.equal(importedSlugs.includes("healthcare"), false);
  assert.equal(plan.find((item) => item.entry.slug === "education")?.action, "skip-existing");
  assert.equal(plan.find((item) => item.entry.slug === "finance")?.action, "skip-existing");
  assert.equal(plan.filter((item) => item.action === "create-draft").length, 5);
  assert.equal(planIndustryDraftImport([...existing, ...INDUSTRY_IMPORT_CATALOG.map((entry) => ({ title: entry.title, slug: entry.slug }))]).filter((item) => item.action === "create-draft").length, 0);
});

test("industry import reports a conflicting slug without replacing either CMS record", () => {
  const plan = planIndustryDraftImport([{ title: "Unrelated record", slug: "education" }]);
  assert.equal(plan[0].action, "conflict");
  assert.equal(plan[0].reason, "slug 'education' belongs to 'Unrelated record'");
  assert.equal(planIndustryDraftImport([{ title: "Education", slug: "education", isDeleted: true }])[0].action, "conflict");
  assert.equal(INDUSTRY_DIRECTORY_CATALOG.length, 8);
});
