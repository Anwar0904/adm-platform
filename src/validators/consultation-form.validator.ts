import { z } from "zod";

export const ConsultationFormSchema = z.object({
    fullName: z
        .string()
        .trim()
        .min(2, "Full name must contain at least 2 characters.")
        .max(100, "Full name cannot exceed 100 characters."),

    email: z
        .string()
        .trim()
        .email("Enter a valid email address."),

    phone: z
        .string()
        .trim()
        .max(30, "Phone number is too long.")
        .optional()
        .or(z.literal("")),

    company: z
        .string()
        .trim()
        .max(120, "Company name is too long.")
        .optional()
        .or(z.literal("")),

    projectType: z
        .string()
        .trim()
        .max(100, "Project type is too long.")
        .optional()
        .or(z.literal("")),

    serviceSlug: z.string().trim().max(180).optional().or(z.literal("")),
    websiteUrl: z.string().max(200).optional().or(z.literal("")),

    budget: z
        .string()
        .max(100)
        .optional()
        .or(z.literal("")),

    timeline: z
        .string()
        .max(100)
        .optional()
        .or(z.literal("")),

    preferredContact: z.enum([
        "email",
        "phone",
        "video-call",
    ]).default("email"),

    projectTitle: z
        .string()
        .trim()
        .max(150, "Project title cannot exceed 150 characters.")
        .optional()
        .or(z.literal("")),

    message: z
        .string()
        .trim()
        .min(10, "Please provide at least 10 characters.")
        .max(5000, "Project description cannot exceed 5000 characters."),
});

export type ConsultationFormValues =
    z.infer<typeof ConsultationFormSchema>;

export type ConsultationFormInput =
    z.input<typeof ConsultationFormSchema>;
