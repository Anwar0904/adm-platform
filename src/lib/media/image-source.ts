import { isConfiguredImageHost } from "@/config/image-remote-patterns";

export type ImageSourceRendering = "optimized" | "native" | "invalid";

const RASTER_DATA_IMAGE_PATTERN = /^data:image\/(?:avif|gif|jpeg|png|webp);base64,/i;

export function classifyImageSource(value: unknown): ImageSourceRendering {
    if (typeof value !== "string" || !value.trim()) {
        return "invalid";
    }

    const source = value.trim();

    if (
        source.startsWith("/") &&
        !source.startsWith("//") &&
        !source.startsWith("/\\") &&
        !source.includes("\\")
    ) {
        return "optimized";
    }

    if (/^blob:/i.test(source) || RASTER_DATA_IMAGE_PATTERN.test(source)) {
        return "native";
    }

    if (/^\/\/[^/\\]/.test(source)) {
        try {
            const url = new URL(`https:${source}`);
            return url.username || url.password ? "invalid" : "native";
        } catch {
            return "invalid";
        }
    }

    let url: URL;
    try {
        url = new URL(source);
    } catch {
        return "invalid";
    }

    if (url.username || url.password) {
        return "invalid";
    }

    if (url.protocol === "https:" && isConfiguredImageHost(url.hostname) && !url.port && !url.hash) {
        return "optimized";
    }

    if (url.protocol === "https:" || url.protocol === "http:") {
        return "native";
    }

    return "invalid";
}
