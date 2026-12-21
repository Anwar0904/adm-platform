import test from "node:test";
import assert from "node:assert/strict";
import { Types } from "mongoose";
import { CONTENT_STATUS } from "@/enums";
import { Industry } from "@/models/industry.model";
import IndustryRepository from "@/repositories/industry.repository";
import IndustryService from "./industry.service";

const authorId = new Types.ObjectId().toString();
const draftInput = {
  title: "Education",
  slug: "education",
  shortDescription: "Learning platforms and digital learning tools.",
  content: "<p>Owner review required.</p>",
  featuredImage: null,
  gallery: [],
  services: [],
  faqs: [],
  technologies: ["LMS", "Analytics"],
  seo: { metaTitle: "Education | ADM", metaDescription: "Learning platforms and digital learning tools.", keywords: [], canonicalUrl: "", robots: "index,follow" },
};

test("industry CMS creates import-compatible drafts without publishing them", async (context) => {
  let created: Record<string, unknown> | undefined;
  context.mock.method(IndustryRepository, "slugExists", async () => false as never);
  context.mock.method(IndustryRepository, "create", async (data: Record<string, unknown>) => { created = data; return data as never; });
  await IndustryService.createIndustry(draftInput, authorId);
  assert.equal(created?.status, CONTENT_STATUS.DRAFT);
  assert.equal(created?.slug, "education");
  assert.deepEqual(created?.technologies, ["LMS", "Analytics"]);
  assert.equal(created?.isDeleted, false);
});

test("industry CMS lifecycle publishes validated records, unpublishes, soft deletes and restores", async (context) => {
  const document: Record<string, unknown> & { save: () => Promise<void>; toObject: () => Record<string, unknown> } = {
    title: "Education",
    slug: "education",
    shortDescription: "Learning platforms and digital learning tools.",
    content: "<h2>Digital learning</h2><p>Approved industry overview text.</p>",
    technologies: ["LMS", "Analytics"],
    seo: { metaTitle: "Education | ADM", metaDescription: "Learning platforms and digital learning tools." },
    status: CONTENT_STATUS.DRAFT,
    isDeleted: false,
    save: async () => undefined,
    toObject() { return this; },
  };
  context.mock.method(Industry, "findById", async () => document as never);
  await IndustryService.changeStatus("507f1f77bcf86cd799439011", CONTENT_STATUS.PUBLISHED);
  assert.equal(document.status, CONTENT_STATUS.PUBLISHED);
  await IndustryService.updateIndustry("507f1f77bcf86cd799439011", { technologies: ["LMS", "AI"] }, authorId);
  assert.deepEqual(document.technologies, ["LMS", "AI"]);
  await IndustryService.changeStatus("507f1f77bcf86cd799439011", CONTENT_STATUS.DRAFT);
  assert.equal(document.status, CONTENT_STATUS.DRAFT);
  await IndustryService.deleteIndustry("507f1f77bcf86cd799439011");
  assert.equal(document.isDeleted, true);
  await IndustryService.restoreIndustry("507f1f77bcf86cd799439011");
  assert.equal(document.isDeleted, false);
  assert.equal(document.deletedAt, null);
});
