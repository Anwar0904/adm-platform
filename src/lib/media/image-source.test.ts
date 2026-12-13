import assert from "node:assert/strict";
import test from "node:test";

import { classifyImageSource } from "./image-source";

test("same-origin media and configured HTTPS hosts can use Next image optimization", () => {
    assert.equal(classifyImageSource("/uploads/media/cover.webp"), "optimized");
    assert.equal(classifyImageSource("https://images.unsplash.com/photo.jpg"), "optimized");
    assert.equal(classifyImageSource("https://store.public.blob.vercel-storage.com/media/cover.png"), "optimized");
});

test("legacy or untrusted HTTP(S) media stays browser-fetched", () => {
    assert.equal(classifyImageSource("https://legacy.example.com/avatar.png"), "native");
    assert.equal(classifyImageSource("http://localhost:3000/uploads/media/cover.png"), "native");
    assert.equal(classifyImageSource("//legacy.example.com/avatar.png"), "native");
    assert.equal(classifyImageSource("https://legacy.example.com/avatar.png#preview"), "native");
});

test("temporary blob and raster data previews stay browser-local", () => {
    assert.equal(classifyImageSource("blob:https://adm.example/preview-id"), "native");
    assert.equal(classifyImageSource("data:image/png;base64,AAAA"), "native");
});

test("empty, script, SVG data, and credentialed sources are rejected", () => {
    assert.equal(classifyImageSource(null), "invalid");
    assert.equal(classifyImageSource("  "), "invalid");
    assert.equal(classifyImageSource("javascript:alert(1)"), "invalid");
    assert.equal(classifyImageSource("data:image/svg+xml;base64,PHN2Zz4="), "invalid");
    assert.equal(classifyImageSource("https://user:pass@images.unsplash.com/photo.jpg"), "invalid");
    assert.equal(classifyImageSource("https://images.unsplash.com/photo.jpg#fragment"), "native");
    assert.equal(classifyImageSource("//user:pass@legacy.example.com/photo.jpg"), "invalid");
});
