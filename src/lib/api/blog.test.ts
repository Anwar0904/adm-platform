import assert from "node:assert/strict";
import test from "node:test";

import { normalizeBlog } from "./blog";

const baseBlog = {
  slug: "real-publication",
  title: "A published article",
  excerpt: "A short summary.",
  content: "Article content.",
  featuredImage: null,
  author: { name: "A. Editor" },
};

test("blog normalization preserves real publication dates", () => {
  const blog = normalizeBlog({ ...baseBlog, publishedAt: "2026-12-01T12:00:00.000Z" });

  assert.equal(blog.publishedAt, "2026-12-01T12:00:00.000Z");
  assert.equal(blog.updatedAt, "");
});

test("blog normalization does not fabricate publication dates for missing or invalid source values", () => {
  const missing = normalizeBlog(baseBlog);
  const invalid = normalizeBlog({ ...baseBlog, publishedAt: "not-a-date", updatedAt: "also-invalid" });

  assert.equal(missing.publishedAt, "");
  assert.equal(missing.updatedAt, "");
  assert.equal(invalid.publishedAt, "");
  assert.equal(invalid.updatedAt, "");
  assert.equal(missing.featuredImage, "/home/team.jpeg");
});
