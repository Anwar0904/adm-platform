import { del, put } from "@vercel/blob";

type BlobUploadStore = {
    put: typeof put;
    del: typeof del;
};

type BlobUploadInput<T> = {
    pathname: string;
    body: Buffer;
    contentType: string;
    persist: (url: string) => Promise<T>;
    blobExists: (url: string) => Promise<boolean>;
};

type CleanupFailureEvent = "media-blob-cleanup-failed";

const blobStore: BlobUploadStore = { put, del };

/**
 * Upload a new Blob and persist its reference. When persistence rejects, first
 * check whether MongoDB accepted the write despite an ambiguous error. Delete
 * only the exact newly returned URL, and only when no record references it.
 */
export async function uploadBlobAndPersist<T>(
    input: BlobUploadInput<T>,
    store: BlobUploadStore = blobStore,
    logCleanupFailure: (event: CleanupFailureEvent) => void = (event) => {
        // Never include provider errors or Blob URLs; both may contain secrets.
        console.error(event);
    },
): Promise<{ blobUrl: string; record: T }> {
    const blob = await store.put(input.pathname, input.body, {
        access: "public",
        addRandomSuffix: false,
        contentType: input.contentType,
    });

    try {
        const record = await input.persist(blob.url);
        return { blobUrl: blob.url, record };
    } catch (persistenceError) {
        try {
            const isReferenced = await input.blobExists(blob.url);
            if (!isReferenced) {
                await store.del(blob.url);
            }
        } catch {
            // Keep the original persistence error and emit only a safe event.
            logCleanupFailure("media-blob-cleanup-failed");
        }

        throw persistenceError;
    }
}
