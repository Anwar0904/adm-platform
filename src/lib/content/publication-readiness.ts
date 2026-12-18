import { CONTENT_STATUS } from "@/enums";

/**
 * Detects only explicit editorial scaffolding. Terms such as API, testing,
 * dummy datasets, or prototype are intentionally not rejected by themselves.
 */
const placeholderPatterns: Array<[RegExp, string]> = [
    [/\blorem\s+ipsum\s+dolor\s+sit\s+amet\b/i, "Replace Lorem ipsum placeholder text."],
    [/\badd\s+enough\s+words?\b.{0,120}\breading[ -]?time\b/i, "Remove reading-time test instructions."],
    [/\brepeat\s+this\s+sentence\s+(?:several|multiple)\s+times\b/i, "Remove repeated-content instructions."],
    [/\bdummy\s+data\s+for\s+checking\s+an\s+api\b.{0,160}\b(?:please\s+don't\s+mind|please\s+ignore|testing\s+only)\b/i, "Replace the API-checking test content with owner-approved copy."],
    [/\b(?:for testing purposes only|temporary qa content|developer test record|test record for preview)\b/i, "Remove temporary test content before publication."],
    [/\[(?:insert|add|replace|todo|placeholder)\b[^\]]{0,160}\]/i, "Replace bracketed editorial instructions before publication."],
    [/\b(?:insert|replace)\s+(?:your|the|a|an)?\s*(?:title|heading|description|text|content|copy|name|date|link|image|client|company|service|role)\s+here\b/i, "Replace editorial instructions with approved content."],
];

function htmlToText(value: string): string {
    return value
        .replace(/<\/(?:p|div|li|h[1-6]|br|section|article)>/gi, " ")
        .replace(/<[^>]*>/g, " ")
        .replace(/&nbsp;|&#160;/gi, " ")
        .replace(/&amp;/gi, "&")
        .replace(/&lt;/gi, "<")
        .replace(/&gt;/gi, ">")
        .replace(/&quot;|&#34;/gi, '"')
        .replace(/&#39;|&apos;/gi, "'")
        .replace(/\s+/g, " ")
        .trim();
}

export function hasEditorialText(value: unknown): boolean {
    return typeof value === "string" && htmlToText(value).length > 0;
}

export function findEditorialPlaceholder(value: unknown): string | undefined {
    if (typeof value !== "string" || !value.trim()) return undefined;
    const text = htmlToText(value);
    return placeholderPatterns.find(([pattern]) => pattern.test(text))?.[1];
}

export function validatePublishedContent<T extends Record<string, unknown>>(
    record: T,
    fields: Array<keyof T>,
): Partial<Record<keyof T, string>> {
    const errors: Partial<Record<keyof T, string>> = {};
    for (const field of fields) {
        const issue = findEditorialPlaceholder(record[field]);
        if (issue) errors[field] = issue;
    }
    return errors;
}

export function isPublished(status: unknown): boolean {
    return status === CONTENT_STATUS.PUBLISHED;
}
