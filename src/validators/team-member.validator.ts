import { z } from "zod";

import {
    CONTENT_STATUS,
    TEAM_MEMBER_TEMPLATES,
} from "@/enums";
import { findEditorialPlaceholder } from "@/lib/content/publication-readiness";

import { SeoSchema } from "./seo.validator";
import { SocialLinkSchema } from "./social-link.validator";
import { SkillSchema } from "./skill.validator";
import {
    TEAM_DIRECTOR_CLASSIFICATIONS,
    TEAM_GOVERNANCE_GROUPS,
} from "@/types/team-member.types";

export const TEAM_MEMBER_EMPLOYMENT_STATUS = {
    ACTIVE: "active",
    INACTIVE: "inactive",
} as const;

export type TeamMemberEmploymentStatus =
    typeof TEAM_MEMBER_EMPLOYMENT_STATUS[
    keyof typeof TEAM_MEMBER_EMPLOYMENT_STATUS
    ];

const CreateTeamMemberBase =
    z.object({
        name: z
            .string()
            .min(2)
            .max(120),

        designation: z
            .string()
            .min(2)
            .max(120)
            .default("Team Member"),

        governanceGroup: z
            .enum(TEAM_GOVERNANCE_GROUPS)
            .nullable()
            .optional(),

        directorClassification: z
            .enum(TEAM_DIRECTOR_CLASSIFICATIONS)
            .nullable()
            .optional(),

        slug: z
            .string()
            .optional(),

        shortBio: z
            .string()
            .max(500)
            .default(""),

        biography: z
            .string()
            .default(""),

        cvUrl: z
            .string()
            .refine(
                (value) => {
                    if (
                        value === "" ||
                        /^\/uploads\/media\/[A-Za-z0-9._-]+$/.test(value)
                    ) {
                        return true;
                    }

                    try {
                        const url = new URL(value);
                        return url.protocol === "https:" || url.protocol === "http:";
                    } catch {
                        return false;
                    }
                },
                "CV URL must be an HTTP(S) URL or an uploaded media path."
            )
            .optional(),

        avatar: z
            .string()
            .nullable()
            .optional(),

        gallery: z
            .array(z.string())
            .default([]),

        email: z
            .string()
            .email()
            .optional()
            .or(z.literal("")),

        phone: z
            .string()
            .default(""),

        experience: z
            .coerce
            .number()
            .min(0)
            .default(0),

        skills: z
            .array(SkillSchema)
            .default([]),

        socialLinks:
            SocialLinkSchema.default({}),

        seo:
            SeoSchema.default({
                metaTitle: "Team Member",
                metaDescription:
                    "Team Member profile and biography.",
                keywords: [],
            }),

        template: z
            .enum(TEAM_MEMBER_TEMPLATES)
            .optional(),

        /*
         * Publishing status
         */
        status: z
            .enum(CONTENT_STATUS)
            .default(
                CONTENT_STATUS.DRAFT
            ),

        /*
         * Employment status
         */
        employmentStatus: z
            .enum(
                TEAM_MEMBER_EMPLOYMENT_STATUS
            )
            .default(
                TEAM_MEMBER_EMPLOYMENT_STATUS.ACTIVE
            ),

        featured: z
            .boolean()
            .default(false),

        sortOrder: z
            .coerce
            .number()
            .min(0)
            .default(0),
    });

export const CreateTeamMemberSchema = CreateTeamMemberBase.superRefine((profile, context) => {
        if (profile.status !== CONTENT_STATUS.PUBLISHED) return;
        if (profile.shortBio !== undefined && !profile.shortBio.trim()) context.addIssue({ code: "custom", path: ["shortBio"], message: "Published profiles require an approved short biography." });
        if (profile.biography !== undefined && !profile.biography.trim()) context.addIssue({ code: "custom", path: ["biography"], message: "Published profiles require a biography." });
        if (!profile.governanceGroup) context.addIssue({ code: "custom", path: ["governanceGroup"], message: "Published leadership profiles require a governance group." });
        for (const field of ["name", "designation", "shortBio", "biography"] as const) {
            const message = findEditorialPlaceholder(profile[field]);
            if (message) context.addIssue({ code: "custom", path: [field], message });
        }
    });

export const UpdateTeamMemberSchema = CreateTeamMemberBase.partial();

export const TeamMemberQuerySchema =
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

        featured: z.coerce
            .boolean()
            .optional(),

        status: z
            .enum(CONTENT_STATUS)
            .optional(),

        employmentStatus: z
            .enum(
                TEAM_MEMBER_EMPLOYMENT_STATUS
            )
            .optional(),

        author: z
            .string()
            .optional(),

        sort: z
            .string()
            .optional(),
    });
