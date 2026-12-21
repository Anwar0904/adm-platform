import test from "node:test";
import assert from "node:assert/strict";
import { buildIndustryDirectoryCards } from "./industry-directory";

const record = (value: Partial<Parameters<typeof buildIndustryDirectoryCards>[0][number]>) => ({
  title: "Education",
  slug: "education",
  shortDescription: "Published education description",
  status: "published" as const,
  ...value,
});

test("directory excludes drafts, archived and deleted records from CMS cards and fallback replacement", () => {
  const result = buildIndustryDirectoryCards([
    record({ status: "draft", shortDescription: "Private draft text" }),
    record({ status: "archived" }),
    record({ isDeleted: true }),
  ]);
  assert.equal(result.published.length, 0);
  assert.equal(result.legacy.some((entry) => entry.slug === "education"), true);
});

test("published card replaces the legacy card by stable slug after title changes", () => {
  const result = buildIndustryDirectoryCards([record({ title: "Education Platforms Updated" })]);
  assert.equal(result.published[0].title, "Education Platforms Updated");
  assert.equal(result.published[0].slug, "education");
  assert.equal(result.legacy.some((entry) => entry.slug === "education"), false);
});

test("published card also replaces a legacy card by normalized title when its slug differs", () => {
  const result = buildIndustryDirectoryCards([record({ slug: "education-industry", title: "Education Updated" })]);
  assert.equal(result.legacy.some((entry) => entry.slug === "education"), false);
});

test("duplicate published CMS names and slugs create only one dynamic card", () => {
  const result = buildIndustryDirectoryCards([
    record({ slug: "education" }),
    record({ slug: "education-platforms", title: "Education Industry" }),
    record({ title: "Finance", slug: "education" }),
  ]);
  assert.equal(result.published.length, 1);
  assert.equal(result.legacy.some((entry) => entry.slug === "education"), false);
});
