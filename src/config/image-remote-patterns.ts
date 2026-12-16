import type { NextConfig } from "next";

export const imageRemotePatterns = [
    {
        protocol: "https",
        hostname: "encrypted-tbn0.gstatic.com",
        pathname: "/**",
    },
    {
        protocol: "https",
        hostname: "images.unsplash.com",
        pathname: "/**",
    },
    {
        protocol: "https",
        hostname: "randomuser.me",
        pathname: "/**",
    },
    {
        protocol: "https",
        hostname: "**.public.blob.vercel-storage.com",
        pathname: "/**",
    },
] satisfies NonNullable<NonNullable<NextConfig["images"]>["remotePatterns"]>;

export function isConfiguredImageHost(hostname: string): boolean {
    const normalizedHostname = hostname.toLowerCase();

    return imageRemotePatterns.some((pattern) => {
        if (pattern.hostname.startsWith("**.")) {
            const suffix = pattern.hostname.slice(3);
            return normalizedHostname.endsWith(`.${suffix}`) && normalizedHostname.length > suffix.length + 1;
        }

        return normalizedHostname === pattern.hostname;
    });
}
