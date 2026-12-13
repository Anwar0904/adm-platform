import assert from "node:assert/strict";
import test from "node:test";

import { imageRemotePatterns, isConfiguredImageHost } from "./image-remote-patterns";

test("Next image hosts remain limited to the configured HTTPS origins", () => {
    assert.deepEqual(
        imageRemotePatterns.map(({ hostname }) => hostname),
        [
            "encrypted-tbn0.gstatic.com",
            "images.unsplash.com",
            "randomuser.me",
            "**.public.blob.vercel-storage.com",
        ],
    );
    assert.equal(isConfiguredImageHost("images.unsplash.com"), true);
    assert.equal(isConfiguredImageHost("store.public.blob.vercel-storage.com"), true);
    assert.equal(isConfiguredImageHost("public.blob.vercel-storage.com"), false);
    assert.equal(isConfiguredImageHost("evilpublic.blob.vercel-storage.com"), false);
    assert.equal(isConfiguredImageHost("images.example.com"), false);
});
