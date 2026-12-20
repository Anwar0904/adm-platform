import assert from "node:assert/strict";
import test from "node:test";

import { CreateIndustrySchema, UpdateIndustrySchema } from "./industry.validator";

const validIndustry = {
  title: "Healthcare technology",
  slug: "healthcare-technology",
  shortDescription: "Digital products and workflows for healthcare teams.",
  content: "Details about the approved healthcare technology services and workflows.",
  seo: { metaTitle: "Healthcare technology", metaDescription: "Approved healthcare technology overview." },
};

test("industry creation accepts safe explicit slugs and rejects URL delimiters", () => {
  assert.equal(CreateIndustrySchema.safeParse(validIndustry).success, true);
  for (const slug of ["nested/path", "unsafe?query", "unsafe#fragment", "Uppercase", "-leading", "trailing-"]) {
    assert.equal(CreateIndustrySchema.safeParse({ ...validIndustry, slug }).success, false, slug);
  }
});

test("industry update cannot change a published URL slug implicitly", () => {
  assert.equal(UpdateIndustrySchema.safeParse({ title: "Renamed approved industry" }).success, true);
  const update = UpdateIndustrySchema.safeParse({ slug: "new-url" });
  assert.equal(update.success, true);
  assert.equal(update.success && Object.hasOwn(update.data, "slug"), false);
});
