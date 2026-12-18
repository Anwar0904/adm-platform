import test from "node:test";
import assert from "node:assert/strict";
import { CreateBlogSchema, UpdateBlogSchema } from "./blog.validator";
import { CreateServiceSchema } from "./service.validator";
import { CreateTeamMemberSchema } from "./team-member.validator";

test("publication checks reject incomplete publish transitions while allowing drafts", () => {
  const blog = { title: "An article", slug: "an-article", excerpt: "An approved excerpt", content: "A draft article with enough characters.", category: "category", seo: { metaTitle: "Article", metaDescription: "Description" }, status: "published", publishedAt: "2026-12-17T00:00:00.000Z" };
  assert.equal(CreateBlogSchema.safeParse({ ...blog, status: "draft" }).success, true);
  assert.equal(CreateBlogSchema.safeParse(blog).success, true);
  assert.equal(CreateBlogSchema.safeParse({ ...blog, content: "A verified article body with more than one hundred characters ".repeat(2), publishedAt: undefined }).success, false);
  assert.equal(CreateBlogSchema.safeParse({ ...blog, content: "Add enough words here so reading time is calculated properly." }).success, false);
  assert.equal(CreateBlogSchema.safeParse({ ...blog, content: "A concise technical note about API tests and dummy datasets." }).success, true);
  assert.equal(UpdateBlogSchema.safeParse({ status: "published" }).success, true);
});

test("services and leadership profiles can be drafted but incomplete profiles cannot publish", () => {
  const service = { title: "Service", shortDescription: "Approved description", content: "x".repeat(101), seo: { metaTitle: "Service", metaDescription: "Description" }, status: "published" };
  assert.equal(CreateServiceSchema.safeParse({ ...service, status: "draft" }).success, true);
  assert.equal(CreateServiceSchema.safeParse(service).success, true);
  assert.equal(CreateServiceSchema.safeParse({ ...service, content: "This is dummy data for checking an API so please don't mind." }).success, false);
  assert.equal(CreateServiceSchema.safeParse({ ...service, content: "This draft discusses API testing with dummy datasets." , status: "draft" }).success, true);
  const profile = { name: "A Person", designation: "Director", status: "published", shortBio: "Bio", biography: "x".repeat(101), governanceGroup: "board" };
  assert.equal(CreateTeamMemberSchema.safeParse({ ...profile, status: "draft" }).success, true);
  assert.equal(CreateTeamMemberSchema.safeParse(profile).success, true);
  assert.equal(CreateTeamMemberSchema.safeParse({ ...profile, biography: "" }).success, false);
  assert.equal(CreateTeamMemberSchema.safeParse({ ...profile, biography: "[TODO: insert approved biography]" }).success, false);
});
