import { z } from "zod";
import { TEAM_GOVERNANCE_GROUPS } from "@/types/team-member.types";

export const PublicPaginationSchema = z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10),
    featured: z.coerce.boolean().optional(),
});

export const PublicContentQuerySchema =
    PublicPaginationSchema.extend({
        search: z.string().trim().min(1).optional(),
    });

export const PublicTeamMemberQuerySchema =
    PublicContentQuerySchema.extend({
        governanceGroup: z.enum(TEAM_GOVERNANCE_GROUPS).optional(),
    });

export const PublicBlogQuerySchema =
    PublicContentQuerySchema.extend({
        category: z.string().regex(/^[a-f\d]{24}$/i).optional(),
        tag: z.string().regex(/^[a-f\d]{24}$/i).optional(),
    });

export const PublicSlugSchema = z.object({
    slug: z.string().trim().min(1).max(200),
});

const optionalText = (max: number) => z.string().trim().max(max).optional().or(z.literal(""));
const budgetChoice = z.enum([
    "<5000", "5000-10000", "10000-25000", "25000+", "custom",
    "Under $5,000", "$5,000 – $10,000", "$10,000 – $25,000", "$25,000 – $50,000", "$50,000+", "Not decided yet",
]);

const publicInquiryBase = {
    fullName: z.string().trim().min(2).max(100),
    email: z.string().trim().email().max(254),
    phone: optionalText(30),
    company: optionalText(150),
    website: z.string().trim().url().max(2048).optional().or(z.literal("")),
    serviceInterestLabels: z.array(z.string().trim().min(1).max(100)).max(12).default([]),
    budget: budgetChoice.optional().or(z.literal("")),
    message: z.string().trim().min(10).max(5000),
    websiteUrl: optionalText(200),
};

export const PublicContactSchema = z.object(publicInquiryBase).strict();

export const PublicConsultationSchema = z.object({
    ...publicInquiryBase,
    projectTitle: z.string().trim().max(150).optional().or(z.literal("")),
    projectType: optionalText(100),
    serviceSlug: z.string().trim().max(180).optional().or(z.literal("")),
    timeline: optionalText(100),
    preferredContact: z.enum(["email", "phone", "video-call"]).default("email"),
}).strict();
