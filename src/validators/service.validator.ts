import { z } from "zod";

import {
    CONTENT_STATUS,
} from "@/enums";
import { ImageSchema } from "./image.validator";
import { FeatureSchema } from "./feature.validator";
import { FAQSchema } from "./faq.validator";
import { SeoSchema } from "./seo.validator";
import { findEditorialPlaceholder } from "@/lib/content/publication-readiness";

export const SERVICE_CAPABILITIES = ["technology", "marketing", "ai", "data"] as const;
export const RESERVED_SERVICE_SLUGS = new Set<string>(SERVICE_CAPABILITIES);

function normalizedSlug(value: string) {
    return value.toLowerCase().trim().replace(/[^a-z0-9\s-]/g, "").replace(/\s+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");
}


const CreateServiceBase =
    z.object({
        title: z
            .string()
            .min(3)
            .max(150),

        slug: z.string().trim().min(1).max(180).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and hyphens in the service slug.").optional(),

        capability: z.enum(SERVICE_CAPABILITIES).nullable().optional(),

        shortDescription: z
            .string()
            .max(300)
            .optional()
            .default(""),

        content: z
            .string()
            .optional()
            .default(""),

        icon:
            ImageSchema.optional(),

        featuredImage: z
            .string()
            .optional()
            .nullable(),

        gallery: z
            .array(z.string())
            .default([]),

        features: z
            .array(FeatureSchema)
            .default([]),

        faqs: z
            .array(FAQSchema)
            .default([]),

        seo: SeoSchema.optional(),

        status: z
            .enum(CONTENT_STATUS)
            .optional(),

        featured: z
            .boolean()
            .optional(),

        sortOrder: z
            .number()
            .min(0)
            .optional(),
    });

export const CreateServiceSchema = CreateServiceBase.superRefine((service, context) => {
        const slug = normalizedSlug(service.slug ?? service.title);
        if (RESERVED_SERVICE_SLUGS.has(slug)) context.addIssue({ code: "custom", path: ["slug"], message: "This slug is reserved for a corporate capability page." });
        if (service.status !== CONTENT_STATUS.PUBLISHED) return;
        if ((service.shortDescription?.trim().length ?? 0) < 10) context.addIssue({ code: "custom", path: ["shortDescription"], message: "Published services require a short description of at least 10 characters." });
        if ((service.content?.replace(/<[^>]*>/g, " ").trim().length ?? 0) < 20) context.addIssue({ code: "custom", path: ["content"], message: "Published services require substantive content of at least 20 characters." });
        if (service.shortDescription !== undefined && !service.shortDescription.trim()) context.addIssue({ code: "custom", path: ["shortDescription"], message: "Published services require an approved short description." });
        if (service.content !== undefined && !service.content.replace(/<[^>]*>/g, " ").trim()) context.addIssue({ code: "custom", path: ["content"], message: "Published services require service content." });
        if (service.seo && (!service.seo.metaTitle?.trim() || !service.seo.metaDescription?.trim())) context.addIssue({ code: "custom", path: ["seo"], message: "Published services require complete SEO title and description." });
        for (const field of ["title", "shortDescription", "content"] as const) {
            const message = findEditorialPlaceholder(service[field]);
            if (message) context.addIssue({ code: "custom", path: [field], message });
        }
    });

export const UpdateServiceSchema = CreateServiceBase.partial().superRefine((service, context) => {
    if (service.slug && RESERVED_SERVICE_SLUGS.has(normalizedSlug(service.slug))) {
        context.addIssue({ code: "custom", path: ["slug"], message: "This slug is reserved for a corporate capability page." });
    }
});

export const ServiceQuerySchema =
    z.object({
        page: z.coerce
            .number()
            .min(1)
            .default(1),

        limit: z.coerce
            .number()
            .min(1)
            .max(100)
            .default(10),

        search: z
            .string()
            .optional(),

        status: z
            .enum(CONTENT_STATUS)
            .optional(),

        featured: z
            .coerce
            .boolean()
            .optional(),

        capability: z.enum(SERVICE_CAPABILITIES).optional(),

        author: z
            .string()
            .optional(),

        sort: z
            .string()
            .optional(),
    });
