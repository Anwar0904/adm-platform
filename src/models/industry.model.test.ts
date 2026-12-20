import assert from "node:assert/strict";
import test from "node:test";
import { Types } from "mongoose";
import { Industry } from "./industry.model";

test("industry model preserves an explicitly approved slug when the title changes", async () => {
  const industry = new Industry({
    title: "Healthcare technology",
    slug: "healthcare-solutions",
    shortDescription: "Digital products and workflows for healthcare teams.",
    content: "Approved content describing healthcare digital products and workflows.",
    seo: { metaTitle: "Healthcare solutions", metaDescription: "Approved healthcare solutions overview." },
    author: new Types.ObjectId(),
  });
  await industry.validate();
  assert.equal(industry.slug, "healthcare-solutions");

  industry.title = "Healthcare platforms";
  await industry.validate();
  assert.equal(industry.slug, "healthcare-solutions");
});
