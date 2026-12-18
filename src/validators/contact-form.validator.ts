import { z } from "zod";

export const ContactFormSchema = z.object({
    fullName: z
        .string()
        .trim()
        .min(2, "Full name is required")
        .max(100),

    email: z
        .string()
        .trim()
        .email("Enter a valid email")
        .max(254, "Email address is too long."),

    phone: z.string().trim().max(30, "Phone number is too long.").optional(),

    company: z.string().trim().max(150, "Company name is too long.").optional(),

    website: z
        .string()
        .trim()
        .url("Enter a valid website URL")
        .or(z.literal(""))
        .optional(),

    websiteUrl: z.string().max(200).optional().or(z.literal("")),

    serviceInterestLabels: z
        .array(z.string().trim().min(1).max(100))
        .max(12, "Select no more than 12 services."),

    budget: z.string().optional(),

    message: z
        .string()
        .trim()
        .min(10, "Message must contain at least 10 characters")
        .max(5000),
});

export type ContactFormSchemaType =
    z.infer<typeof ContactFormSchema>;
