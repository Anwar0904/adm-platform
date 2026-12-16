type AdminBlogApiEnvelope = {
    success?: boolean;
    message?: string;
};

/** Make CMS list and mutation requests fail on HTTP or API-level errors. */
export async function requestAdminBlogApi<T>(
    input: RequestInfo | URL,
    init?: RequestInit,
    fetcher: typeof fetch = fetch,
): Promise<T> {
    const response = await fetcher(input, init);
    const payload = response.status === 204
        ? null
        : await response.json().catch(() => null) as AdminBlogApiEnvelope | null;

    if (!response.ok || payload?.success === false) {
        throw new Error(
            typeof payload?.message === "string" && payload.message.trim()
                ? payload.message
                : "The blog request could not be completed. Please try again.",
        );
    }

    return payload as T;
}
