import assert from "node:assert/strict";
import test from "node:test";

import { requestAdminBlogApi } from "./blogs-client";

test("admin blog API helper rejects HTTP errors instead of treating them as empty success", async () => {
    await assert.rejects(
        requestAdminBlogApi(
            "/api/blogs?limit=100",
            undefined,
            async () => Response.json(
                { success: false, message: "You do not have permission to read blogs." },
                { status: 403 },
            ),
        ),
        /permission to read blogs/,
    );
});

test("admin blog API helper rejects API-level failures with successful HTTP status", async () => {
    await assert.rejects(
        requestAdminBlogApi(
            "/api/blogs/123/status",
            { method: "PATCH" },
            async () => Response.json({ success: false, message: "The blog is unavailable." }),
        ),
        /blog is unavailable/,
    );
});

test("admin blog API helper accepts JSON success and 204 delete responses", async () => {
    const result = await requestAdminBlogApi<{ success: boolean }>(
        "/api/blogs",
        undefined,
        async () => Response.json({ success: true }),
    );
    assert.deepEqual(result, { success: true });

    const deleted = await requestAdminBlogApi<null>(
        "/api/blogs/123",
        { method: "DELETE" },
        async () => new Response(null, { status: 204 }),
    );
    assert.equal(deleted, null);
});
