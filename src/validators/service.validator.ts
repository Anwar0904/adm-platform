import { z } from "zod";

import {
    CONTENT_STATUS,
} from "@/enums";
import { ImageSchema } from "./image.validator";
import { FeatureSchema } from "./feature.validator";
import { FAQSchema } from "./faq.validator";
import { SeoSchema } from "./seo.validator";
import { findEditorialPlaceholder } from "@/lib/content/publication-readiness";


const CreateServiceBase =
    z.object({
        title: z
            .string()
            .min(3)
            .max(150),

        shortDescription: z
            .string()
            .min(10)
            .max(300),

        content: z
            .string()
            .min(20),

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

        seo: SeoSchema,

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
        if (service.status !== CONTENT_STATUS.PUBLISHED) return;
        if (service.shortDescription !== undefined && !service.shortDescription.trim()) context.addIssue({ code: "custom", path: ["shortDescription"], message: "Published services require an approved short description." });
        if (service.content !== undefined && !service.content.replace(/<[^>]*>/g, " ").trim()) context.addIssue({ code: "custom", path: ["content"], message: "Published services require service content." });
        if (service.seo && (!service.seo.metaTitle?.trim() || !service.seo.metaDescription?.trim())) context.addIssue({ code: "custom", path: ["seo"], message: "Published services require complete SEO title and description." });
        for (const field of ["title", "shortDescription", "content"] as const) {
            const message = findEditorialPlaceholder(service[field]);
            if (message) context.addIssue({ code: "custom", path: [field], message });
        }
    });

export const UpdateServiceSchema = CreateServiceBase.partial();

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

        author: z
            .string()
            .optional(),

        sort: z
            .string()
            .optional(),
    });
