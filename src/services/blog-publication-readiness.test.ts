import assert from "node:assert/strict";
import test from "node:test";
import { Types } from "mongoose";

import BlogRepository from "@/repositories/blog.repository";
import type { IBlog } from "@/types/blog.types";
import BlogService from "./blog.service";

test("publishing a complete draft assigns a publication date when absent", async (context) => {
    const id = new Types.ObjectId().toString();
    const blog = {
        _id: new Types.ObjectId(id),
        isDeleted: false,
        title: "ADM Preview QA article",
        excerpt: "Temporary QA excerpt for publication validation.",
        content: "ADM preview QA article body. ".repeat(5),
        publishedAt: null,
        seo: { metaTitle: "ADM QA article", metaDescription: "Temporary QA article for isolated Preview testing." },
    };
    let captured: Record<string, unknown> | undefined;
    context.mock.method(BlogRepository, "findById", async () => blog as never);
    context.mock.method(BlogRepository, "update", async (_id: string, data: Partial<IBlog>) => {
        captured = data as Record<string, unknown>;
        return { ...blog, ...data } as never;
    });

    await BlogService.changeStatus(id, "published");

    assert.equal(captured?.status, "published");
    assert.ok(captured?.publishedAt instanceof Date);
});

test("publishing an incomplete draft is rejected before persistence", async (context) => {
    const id = new Types.ObjectId().toString();
    const blog = {
        _id: new Types.ObjectId(id),
        isDeleted: false,
        title: "ADM Preview QA article",
        excerpt: "Temporary QA excerpt.",
        content: "Too short to publish.",
        publishedAt: null,
        seo: { metaTitle: "ADM QA article", metaDescription: "Temporary QA article." },
    };
    context.mock.method(BlogRepository, "findById", async () => blog as never);
    const update = context.mock.method(BlogRepository, "update", async () => { throw new Error("Must not persist an incomplete publication."); });

    await assert.rejects(
        BlogService.changeStatus(id, "published"),
        (error: unknown) => typeof error === "object" && error !== null && "statusCode" in error && error.statusCode === 400,
    );
    assert.equal(update.mock.callCount(), 0);
});
