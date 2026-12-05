import {
    HydratedDocument,
    Model,
    Types,
} from "mongoose";

import { ContentStatus } from "@/enums";
import { ISeo } from "./seo.types";

export const TEAM_GOVERNANCE_GROUPS = [
    "board",
    "executive",
    "management",
] as const;

export type TeamGovernanceGroup =
    (typeof TEAM_GOVERNANCE_GROUPS)[number];

export const TEAM_DIRECTOR_CLASSIFICATIONS = [
    "executive",
    "non_executive",
] as const;

export type TeamDirectorClassification =
    (typeof TEAM_DIRECTOR_CLASSIFICATIONS)[number];

export type TeamMemberEmploymentStatus =
    "active" | "inactive";

export interface ISocialLinks {
    facebook?: string;
    linkedin?: string;
    twitter?: string;
    instagram?: string;
    github?: string;
    website?: string;
}

export interface ISkill {
    name: string;
    level: number;
}

export interface ITeamMember {
    name: string;

    slug: string;

    designation: string;

    governanceGroup?: TeamGovernanceGroup | null;

    directorClassification?: TeamDirectorClassification | null;

    shortBio?: string;

    biography?: string;

    cvUrl?: string;

    email?: string;

    phone?: string;

    avatar?: Types.ObjectId | null;

    gallery: Types.ObjectId[];

    skills: ISkill[];

    experience: number;

    socialLinks: ISocialLinks;

    seo: ISeo;

    featured: boolean;

    status: ContentStatus;

    employmentStatus:
    TeamMemberEmploymentStatus;

    sortOrder: number;

    author: Types.ObjectId;

    createdBy?: Types.ObjectId | null;

    updatedBy?: Types.ObjectId | null;

    isDeleted: boolean;

    deletedAt?: Date | null;
}

export interface IPublicTeamMember {
    id: string;
    name: string;
    slug: string;
    designation: string;
    governanceGroup?: TeamGovernanceGroup;
    directorClassification?: TeamDirectorClassification | null;
    shortBio: string;
    biography: string;
    experience: number;
    avatar: {
        url: string;
        alt?: string;
    } | null;
    skills: ISkill[];
    socialLinks: ISocialLinks;
    cvUrl?: string;
}

export type TeamMemberMethods = Record<never, never>;

export interface TeamMemberStatics {
    findBySlug(
        slug: string
    ): Promise<TeamMemberDocument | null>;

    findPublished(): Promise<
        TeamMemberDocument[]
    >;

    findFeatured(): Promise<
        TeamMemberDocument[]
    >;
}

export type TeamMemberDocument =
    HydratedDocument<
        ITeamMember,
        TeamMemberMethods
    >;

export type TeamMemberModel =
    Model<
        ITeamMember,
        // eslint-disable-next-line @typescript-eslint/no-empty-object-type -- Mongoose uses an empty query-helper type here.
        {},
        TeamMemberMethods
    > &
    TeamMemberStatics;
