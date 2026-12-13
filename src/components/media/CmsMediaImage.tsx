/* eslint-disable @next/next/no-img-element -- Arbitrary legacy URLs and browser-local blob/data previews must bypass the server image optimizer. */
import Image from "next/image";
import type { ImageProps } from "next/image";

import { classifyImageSource } from "@/lib/media/image-source";

type CmsMediaImageProps = {
    src: string;
    alt: string;
    className?: string;
    width?: number;
    height?: number;
    fill?: boolean;
    sizes?: string;
    loading?: ImageProps["loading"];
    fetchPriority?: ImageProps["fetchPriority"];
};

export function CmsMediaImage({
    src,
    alt,
    className,
    width,
    height,
    fill = false,
    sizes,
    loading,
    fetchPriority,
}: CmsMediaImageProps) {
    const rendering = classifyImageSource(src);
    if (rendering === "invalid") return null;

    if (rendering === "optimized" && (fill || (width && height))) {
        return fill ? (
            <Image
                src={src}
                alt={alt}
                fill
                sizes={sizes}
                loading={loading}
                fetchPriority={fetchPriority}
                className={className}
            />
        ) : (
            <Image
                src={src}
                alt={alt}
                width={width}
                height={height}
                sizes={sizes}
                loading={loading}
                fetchPriority={fetchPriority}
                className={className}
            />
        );
    }

    return (
        <img
            src={src}
            alt={alt}
            className={className}
            width={fill ? undefined : width}
            height={fill ? undefined : height}
            sizes={sizes}
            loading={loading}
            fetchPriority={fetchPriority}
            style={fill ? { position: "absolute", inset: 0, width: "100%", height: "100%" } : undefined}
        />
    );
}
