import { z } from "zod";

import {
    CONTENT_STATUS,
} from "@/enums";
import { ImageSchema } from "./image.validator";
import { FAQSchema } from "./faq.validator";
import { SeoSchema } from "./seo.validator";



export const CreateIndustrySchema =
    z.object({
        slug: z.string()
            .trim()
            .min(1)
            .max(200)
            .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
            .optional(),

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

        icon: ImageSchema
            .nullable()
            .optional(),

        featuredImage: z
            .string()
            .nullable()
            .optional(),

        gallery: z
            .array(z.string())
            .default([]),

        services: z
            .array(z.string())
            .default([]),

        technologies: z.array(z.string().trim().min(1).max(60)).max(30).default([]),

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

// Slugs are immutable after creation so editing a title does not silently
// break existing public URLs. Changing a slug requires an explicit redirect plan.
export const UpdateIndustrySchema =
    CreateIndustrySchema.omit({ slug: true }).partial();

export const IndustryQuerySchema =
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

        featured: z.coerce
            .boolean()
            .optional(),

        author: z
            .string()
            .optional(),

        service: z
            .string()
            .optional(),

        sort: z
            .string()
            .optional(),
    });
