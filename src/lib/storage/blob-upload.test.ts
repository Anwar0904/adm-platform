import assert from "node:assert/strict";
import test from "node:test";
import type { del, put } from "@vercel/blob";

import { uploadBlobAndPersist } from "@/lib/storage/blob-upload";

const blobUrl = "https://store.public.blob.vercel-storage.com/media/new-file-123.png";
const putFake = async () => ({ url: blobUrl }) as Awaited<ReturnType<typeof put>>;

test("Blob upload remains available after successful record persistence", async () => {
    let storedUrl: string | undefined;
    let deleteCalls = 0;
    const result = await uploadBlobAndPersist(
        {
            pathname: "media/new-file.png",
            body: Buffer.from("image"),
            contentType: "image/png",
            persist: async (url) => {
                storedUrl = url;
                return { id: "media-record" };
            },
            blobExists: async () => false,
        },
        {
            put: putFake as typeof put,
            del: (async () => { deleteCalls += 1; }) as typeof del,
        },
    );

    assert.equal(result.blobUrl, blobUrl);
    assert.deepEqual(result.record, { id: "media-record" });
    assert.equal(storedUrl, blobUrl);
    assert.equal(deleteCalls, 0, "success must never delete the uploaded asset");
});

test("failed persistence deletes only the newly uploaded unreferenced Blob", async () => {
    const persistenceError = new Error("database insert failed");
    const deletedUrls: string[] = [];
    await assert.rejects(
        uploadBlobAndPersist(
            {
                pathname: "media/new-file.png",
                body: Buffer.from("image"),
                contentType: "image/png",
                persist: async () => { throw persistenceError; },
                blobExists: async (url) => {
                    assert.equal(url, blobUrl);
                    return false;
                },
            },
            {
                put: putFake as typeof put,
                del: (async (url) => {
                    assert.equal(typeof url, "string", "cleanup must target one Blob URL");
                    if (typeof url === "string") deletedUrls.push(url);
                }) as typeof del,
            },
        ),
        (error) => error === persistenceError,
    );

    assert.deepEqual(deletedUrls, [blobUrl]);
});

test("cleanup failure is sanitized and does not replace the persistence error", async () => {
    const persistenceError = new Error("database insert failed");
    const cleanupError = new Error(`provider failure for ${blobUrl}?token=secret`);
    const events: string[] = [];
    await assert.rejects(
        uploadBlobAndPersist(
            {
                pathname: "media/new-file.png",
                body: Buffer.from("image"),
                contentType: "image/png",
                persist: async () => { throw persistenceError; },
                blobExists: async () => false,
            },
            {
                put: putFake as typeof put,
                del: (async () => { throw cleanupError; }) as typeof del,
            },
            (event) => events.push(event),
        ),
        (error) => error === persistenceError,
    );

    assert.deepEqual(events, ["media-blob-cleanup-failed"]);
    assert.equal(events.join(" ").includes("secret"), false);
});

test("ambiguous persistence error preserves a Blob already referenced by a record", async () => {
    const persistenceError = new Error("database acknowledgment lost");
    let deleteCalls = 0;
    await assert.rejects(
        uploadBlobAndPersist(
            {
                pathname: "media/new-file.png",
                body: Buffer.from("image"),
                contentType: "image/png",
                persist: async () => { throw persistenceError; },
                blobExists: async () => true,
            },
            {
                put: putFake as typeof put,
                del: (async () => { deleteCalls += 1; }) as typeof del,
            },
        ),
        (error) => error === persistenceError,
    );

    assert.equal(deleteCalls, 0, "an asset referenced by MongoDB must remain available");
});
