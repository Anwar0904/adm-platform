import { Types } from "mongoose";

import { ApiError } from "@/lib/api/api-error";
import { connectDB } from "@/lib/db";
import { CONTENT_STATUS, Currency } from "@/enums";
import { Blog } from "@/models/blog.model";
import { FAQ } from "@/models/faq.model";
import { Industry } from "@/models/industry.model";
import { Page } from "@/models/page.model";
import { Portfolio } from "@/models/portfolio.model";
import { Service } from "@/models/service.model";
import { Settings } from "@/models/settings.model";
import { TeamMember } from "@/models/team-member.model";
import type { IMedia } from "@/types/media.types";
import type {
    ISocialLinks,
    IPublicTeamMember,
    TeamGovernanceGroup,
} from "@/types/team-member.types";
import { Testimonial } from "@/models/testimonial.model";
import LeadService from "@/services/lead.service";
import { normalizePublicMediaUrl, normalizePublicUrl, publicProofMongoFilter } from "@/utils/portfolio-public-proof";
import { publicProofVisibility } from "@/config/public-proof-visibility";
import { resolvePublishedServiceTitle } from "@/lib/services/public-service-selection";

const publicFields =
    "-createdBy -updatedBy -isDeleted -deletedAt";

type Pagination = {
    page: number;
    limit: number;
    featured?: boolean;
    search?: string;
    capability?: "technology" | "marketing" | "ai" | "data";
};

type TeamMemberPagination = Pagination & {
    governanceGroup?: TeamGovernanceGroup;
};

type PublicContactInput = {
    fullName: string;
    email: string;
    phone?: string;
    company?: string;
    website?: string;
    serviceInterestLabels: string[];
    budget?: string;
    message: string;
    projectTitle?: string;
    projectType?: string;
    timeline?: string;
    preferredContact?: "email" | "phone" | "video-call";
};

function publicBudget(value?: string) {
    if (!value || value === "custom" || value === "Not decided yet") return null;
    const amounts: Record<string, { min?: number; max?: number }> = {
        "<5000": { max: 4_999 },
        "5000-10000": { min: 5_000, max: 10_000 },
        "10000-25000": { min: 10_000, max: 25_000 },
        "25000+": { min: 25_000 },
        "Under $5,000": { max: 4_999 },
        "$5,000 – $10,000": { min: 5_000, max: 10_000 },
        "$10,000 – $25,000": { min: 10_000, max: 25_000 },
        "$25,000 – $50,000": { min: 25_000, max: 50_000 },
        "$50,000+": { min: 50_000 },
    };
    const range = amounts[value];
    return range ? { ...range, currency: Currency.USD } : null;
}

type PublicPortfolioSource = {
    _id: { toString(): string };
    title?: string;
    slug?: string;
    clientName?: string;
    shortDescription?: string;
    category?: unknown;
    featuredImage?: { url?: string; alt?: string } | null;
    industries?: unknown[];
    technologies?: string[];
    projectUrl?: string;
    publicProof?: { permittedElements?: string[]; classification?: string; capabilities?: string[] };
};

function publicPortfolioRecord(input: unknown) {
    const project = input as PublicPortfolioSource;
    const permitted = new Set(project.publicProof?.permittedElements ?? []);
    const value: Record<string, unknown> = { id: project._id.toString() };

    if (permitted.has("title")) value.title = project.title ?? "";
    if (permitted.has("shortDescription")) value.shortDescription = project.shortDescription ?? "";
    if (permitted.has("classification")) value.classification = project.publicProof?.classification;
    if (permitted.has("clientName")) value.clientName = project.clientName ?? "";
    if (permitted.has("capabilities")) value.capabilities = project.publicProof?.capabilities ?? [];
    if (permitted.has("category")) value.category = project.category ?? null;
    if (permitted.has("visual")) {
        const url = normalizePublicMediaUrl(project.featuredImage?.url);
        value.featuredImage = url
            ? { url, alt: project.featuredImage?.alt || project.title || "Approved project visual" }
            : null;
    }
    if (permitted.has("technologies")) value.technologies = project.technologies ?? [];
    if (permitted.has("industries")) value.industries = project.industries ?? [];
    if (permitted.has("projectUrl")) value.projectUrl = normalizePublicUrl(project.projectUrl);

    // Slugs are needed to resolve the approved detail endpoint and are not private data.
    value.slug = project.slug ?? "";
    return value;
}

function pagination(page: number, limit: number, total: number) {
    return {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
    };
}

function contentFilter(
    query: Pick<Pagination, "featured" | "search">
) {
    const filter: Record<string, unknown> = {
        status: CONTENT_STATUS.PUBLISHED,
        isDeleted: false,
    };

    if (query.featured !== undefined) {
        filter.featured = query.featured;
    }

    if (query.search) {
        filter.$text = { $search: query.search };
    }

    return filter;
}

export function teamMemberPublicFilter(
    query: Pick<Pagination, "featured" | "search"> &
        Pick<TeamMemberPagination, "governanceGroup"> = {}
) {
    const filter: Record<string, unknown> = {
        ...contentFilter(query),
        employmentStatus: "active" as const,
    };

    if (query.governanceGroup) {
        filter.governanceGroup = query.governanceGroup;
    }

    return filter;
}

function publicTeamMemberQuery(
    filter: Record<string, unknown>
) {
    return TeamMember.find(filter)
        .select("name slug designation governanceGroup directorClassification shortBio biography experience avatar skills socialLinks cvUrl")
        .populate<{
            avatar: Pick<IMedia, "url" | "alt"> | null;
        }>({
            path: "avatar",
            select: "url alt",
            match: { isDeleted: false },
        })
        .sort({ sortOrder: 1, createdAt: -1 });
}

type PublicTeamMemberRecords =
    Awaited<ReturnType<typeof publicTeamMemberQuery>>;

function publicSocialLinks(links?: ISocialLinks | null): ISocialLinks {
    const publicLinks: ISocialLinks = {};

    for (const key of [
        "facebook",
        "linkedin",
        "twitter",
        "instagram",
        "github",
        "website",
    ] as const) {
        const value = links?.[key];
        if (typeof value === "string") {
            publicLinks[key] = value;
        }
    }

    return publicLinks;
}

function mapPublicTeamMembers(
    teamMembers: PublicTeamMemberRecords
): IPublicTeamMember[] {
    return teamMembers.map((member) => ({
        id: member._id.toString(),
        name: member.name,
        slug: member.slug,
        designation: member.designation,
        governanceGroup: member.governanceGroup ?? undefined,
        directorClassification: member.directorClassification ?? undefined,
        shortBio: member.shortBio ?? "",
        biography: member.biography ?? "",
        experience: member.experience ?? 0,
        avatar: member.avatar
            ? {
                url: member.avatar.url,
                alt: member.avatar.alt,
            }
            : null,
        skills: (member.skills ?? []).map((skill) => ({
            name: skill.name,
            level: skill.level,
        })),
        socialLinks: publicSocialLinks(member.socialLinks),
        cvUrl: member.cvUrl || undefined,
    }));
}

class PublicContentService {
    async getBlogs(query: Pagination & { category?: string; tag?: string }) {
        const filter = contentFilter(query);

        if (query.category) filter.category = new Types.ObjectId(query.category);
        if (query.tag) filter.tags = { $in: [new Types.ObjectId(query.tag)] };

        const [blogs, total] = await Promise.all([
            Blog.find(filter)
                .select(publicFields)
                .populate("category", "name slug")
                .populate("tags", "name slug color")
                .populate("author", "name avatar")
                .populate("featuredImage")
                .sort({ publishedAt: -1, createdAt: -1 })
                .skip((query.page - 1) * query.limit)
                .limit(query.limit),
            Blog.countDocuments(filter),
        ]);

        return { blogs, pagination: pagination(query.page, query.limit, total) };
    }

    async getBlogBySlug(slug: string, options: { trackView?: boolean } = {}) {
        const blog = await Blog.findOne({ slug, status: CONTENT_STATUS.PUBLISHED, isDeleted: false })
            .select(publicFields)
            .populate("category", "name slug")
            .populate("tags", "name slug color")
            .populate("author", "name avatar")
            .populate("featuredImage")
            .populate("gallery");

        if (!blog) throw new ApiError(404, "Blog not found.");

        if (options.trackView !== false) {
            await Blog.collection.updateOne({ _id: blog._id }, { $inc: { views: 1 } });
            blog.views += 1;
        }
        return blog;
    }

    async getServices(query: Pagination) {
        const filter = contentFilter(query);
        if (query.capability) filter.capability = query.capability;
        const [services, total] = await Promise.all([
            Service.find(filter).select("title slug shortDescription capability featured featuredImage sortOrder status updatedAt seo.robots seo.canonicalUrl").populate({ path: "featuredImage", select: "url alt" }).sort({ sortOrder: 1, createdAt: -1, _id: 1 }).skip((query.page - 1) * query.limit).limit(query.limit),
            Service.countDocuments(filter),
        ]);
        return { services, pagination: pagination(query.page, query.limit, total) };
    }

    async getFeaturedServices(limit = 6) {
        return Service.find({ ...contentFilter({ featured: true }), status: CONTENT_STATUS.PUBLISHED, isDeleted: false })
            .select("title slug shortDescription capability featured featuredImage sortOrder")
            .populate({ path: "featuredImage", select: "url alt", match: { isDeleted: false } })
            .sort({ sortOrder: 1, createdAt: -1, _id: 1 })
            .limit(Math.min(Math.max(limit, 1), 6));
    }

    async getRelatedServices(slug: string, capability?: string, limit = 3) {
        const filter: Record<string, unknown> = {
            status: CONTENT_STATUS.PUBLISHED,
            isDeleted: false,
            slug: { $ne: slug },
        };
        if (capability) filter.capability = capability;
        return Service.find(filter)
            .select("title slug shortDescription capability featuredImage sortOrder")
            .populate({ path: "featuredImage", select: "url alt", match: { isDeleted: false } })
            .sort({ sortOrder: 1, createdAt: -1, _id: 1 })
            .limit(limit);
    }

    async getServiceBySlug(slug: string) {
        const service = await Service.findOne({ slug, status: CONTENT_STATUS.PUBLISHED, isDeleted: false }).select(publicFields).populate("featuredImage").populate("gallery");
        if (!service) throw new ApiError(404, "Service not found.");
        return service;
    }

    async getIndustries(query: Pagination) {
        const filter = contentFilter(query);
        const [industries, total] = await Promise.all([
            Industry.find(filter).select(publicFields).populate({ path: "featuredImage", match: { isDeleted: false } }).populate({ path: "services", select: "title slug featured", match: { status: CONTENT_STATUS.PUBLISHED, isDeleted: false } }).sort({ sortOrder: 1, createdAt: -1, _id: 1 }).skip((query.page - 1) * query.limit).limit(query.limit),
            Industry.countDocuments(filter),
        ]);
        return { industries, pagination: pagination(query.page, query.limit, total) };
    }

    async getIndustryDiscoveryRecords(query: Pagination) {
        const filter = contentFilter(query);
        const [industries, total] = await Promise.all([
            Industry.find(filter)
                  .select("title slug shortDescription featuredImage technologies status updatedAt seo.canonicalUrl seo.robots")
                .populate({ path: "featuredImage", select: "url alt", match: { isDeleted: false } })
                .sort({ sortOrder: 1, createdAt: -1, _id: 1 })
                .skip((query.page - 1) * query.limit)
                .limit(query.limit),
            Industry.countDocuments(filter),
        ]);
        return { industries, pagination: pagination(query.page, query.limit, total) };
    }

    async getIndustryBySlug(slug: string) {
        const industry = await Industry.findOne({ slug, status: CONTENT_STATUS.PUBLISHED, isDeleted: false }).select(publicFields).populate({ path: "featuredImage", match: { isDeleted: false } }).populate({ path: "gallery", match: { isDeleted: false } }).populate({ path: "services", select: "title slug featured", match: { status: CONTENT_STATUS.PUBLISHED, isDeleted: false } });
        if (!industry) throw new ApiError(404, "Industry not found.");
        return industry;
    }

    async getPortfolio(query: Pagination) {
        // Search must not match private CMS fields such as clientName or content.
        const filter = {
            status: CONTENT_STATUS.PUBLISHED,
            isDeleted: false,
            ...publicProofMongoFilter(),
        };
        const [portfolio, total] = await Promise.all([
            Portfolio.find(filter)
                .select("title slug clientName shortDescription category featuredImage industries technologies projectUrl publicProof")
                .populate("category", "name title slug")
                .populate({ path: "featuredImage", select: "url alt", match: { isDeleted: false } })
                .populate("industries", "title slug")
                .sort({ sortOrder: 1, createdAt: -1, _id: 1 })
                .skip((query.page - 1) * query.limit)
                .limit(Math.min(query.limit, 50)),
            Portfolio.countDocuments(filter),
        ]);
        return {
            portfolio,
            pagination: pagination(query.page, Math.min(query.limit, 50), total),
        };
    }

    async getPortfolioBySlug(slug: string) {
        const portfolio = await Portfolio.findOne({ slug, status: CONTENT_STATUS.PUBLISHED, isDeleted: false, ...publicProofMongoFilter() })
            .select("title slug clientName shortDescription category featuredImage industries technologies projectUrl publicProof")
            .populate("category", "name title slug")
            .populate({ path: "featuredImage", select: "url alt", match: { isDeleted: false } })
            .populate("industries", "title slug");
        if (!portfolio) throw new ApiError(404, "Portfolio not found.");
        return publicPortfolioRecord(portfolio);
    }

    async getTeamMembers(query: TeamMemberPagination): Promise<{
        teamMembers: IPublicTeamMember[];
        pagination: ReturnType<typeof pagination>;
    }> {
        const filter = teamMemberPublicFilter(query);
        const [teamMembers, total] = await Promise.all([
            publicTeamMemberQuery(filter)
                .skip((query.page - 1) * query.limit)
                .limit(query.limit),
            TeamMember.countDocuments(filter),
        ]);

        return {
            teamMembers: mapPublicTeamMembers(teamMembers),
            pagination: pagination(query.page, query.limit, total),
        };
    }

    async getAllTeamMembers(): Promise<IPublicTeamMember[]> {
        const teamMembers = await publicTeamMemberQuery(
            teamMemberPublicFilter()
        );

        return mapPublicTeamMembers(teamMembers);
    }

    async getTeamMemberBySlug(slug: string) {
        const teamMember = await TeamMember.findOne({
            slug,
            status: CONTENT_STATUS.PUBLISHED,
            isDeleted: false,
            employmentStatus: "active",
        })
            .select("name slug designation governanceGroup directorClassification shortBio biography experience avatar skills socialLinks cvUrl")
            .populate<{
                avatar: Pick<IMedia, "url" | "alt"> | null;
            }>({
                path: "avatar",
                select: "url alt",
                match: { isDeleted: false },
            });

        if (!teamMember) throw new ApiError(404, "Team member not found.");

        return {
            id: teamMember._id.toString(),
            name: teamMember.name,
            slug: teamMember.slug,
            designation: teamMember.designation,
            governanceGroup: teamMember.governanceGroup ?? undefined,
            directorClassification: teamMember.directorClassification ?? undefined,
            shortBio: teamMember.shortBio ?? "",
            biography: teamMember.biography ?? "",
            experience: teamMember.experience ?? 0,
            avatar: teamMember.avatar
                ? {
                    url: teamMember.avatar.url,
                    alt: teamMember.avatar.alt,
                }
                : null,
            skills: (teamMember.skills ?? []).map((skill) => ({
                name: skill.name,
                level: skill.level,
            })),
            socialLinks: {
                ...(teamMember.socialLinks ?? {}),
            },
            cvUrl: teamMember.cvUrl || undefined,
        } satisfies IPublicTeamMember;
    }

    async getTestimonials(query: Pagination) {
        if (!publicProofVisibility.testimonialEvidence) {
            return { testimonials: [], pagination: pagination(query.page, query.limit, 0) };
        }
        const filter = contentFilter(query);
        const [testimonials, total] = await Promise.all([
            Testimonial.find(filter).select(publicFields).populate("avatar").populate("service", "title slug").sort({ sortOrder: 1, createdAt: -1 }).skip((query.page - 1) * query.limit).limit(query.limit),
            Testimonial.countDocuments(filter),
        ]);
        return { testimonials, pagination: pagination(query.page, query.limit, total) };
    }

    async getFAQs(query: Pick<Pagination, "page" | "limit">) {
        const filter = { status: CONTENT_STATUS.PUBLISHED, isDeleted: false };
        const [faqs, total] = await Promise.all([
            FAQ.find(filter).select(publicFields).sort({ sortOrder: 1, createdAt: 1 }).skip((query.page - 1) * query.limit).limit(query.limit),
            FAQ.countDocuments(filter),
        ]);
        return { faqs, pagination: pagination(query.page, query.limit, total) };
    }

    async getPages(query: Pagination) {
        const filter = {
            status: CONTENT_STATUS.PUBLISHED,
            isDeleted: false,
            isHomePage: { $ne: true },
        };
        const [pages, total] = await Promise.all([
            Page.find(filter)
                .select(publicFields)
                .populate("featuredImage")
                .sort({ publishedAt: -1, createdAt: -1 })
                .skip((query.page - 1) * query.limit)
                .limit(query.limit),
            Page.countDocuments(filter),
        ]);

        return { pages, pagination: pagination(query.page, query.limit, total) };
    }

    async getPageBySlug(slug: string) {
        const page = await Page.findOne({
            slug,
            status: CONTENT_STATUS.PUBLISHED,
            isDeleted: false,
            isHomePage: { $ne: true },
        }).select(publicFields).populate("featuredImage");
        if (!page) throw new ApiError(404, "Page not found.");
        return page;
    }

    async getHomePage() {
        const [
            page,
            services,
            portfolio,
            industries,
            testimonials,
            teamMembers,
            blogs,
            settings,
        ] = await Promise.all([
            Page.findOne({
                isHomePage: true,
                status: CONTENT_STATUS.PUBLISHED,
                isDeleted: false,
            })
                .select(publicFields)
                .populate("featuredImage"),

            Service.find({
                featured: true,
                status: CONTENT_STATUS.PUBLISHED,
                isDeleted: false,
            })
                .select(publicFields)
                .populate("featuredImage")
                .sort({
                    sortOrder: 1,
                })
                .limit(6),

            Portfolio.find({
                featured: true,
                status: CONTENT_STATUS.PUBLISHED,
                isDeleted: false,
                ...publicProofMongoFilter(),
            })
                .select("title slug clientName shortDescription category featuredImage industries technologies projectUrl publicProof")
                .populate("category", "name title slug")
                .populate({ path: "featuredImage", select: "url alt", match: { isDeleted: false } })
                .sort({
                    sortOrder: 1,
                })
                .limit(6),

            Industry.find({
                featured: true,
                status: CONTENT_STATUS.PUBLISHED,
                isDeleted: false,
            })
                .select(publicFields)
                .populate("featuredImage")
                .sort({
                    sortOrder: 1,
                })
                .limit(6),

            publicProofVisibility.homepageTestimonials ? Testimonial.find({
                featured: true,
                status: CONTENT_STATUS.PUBLISHED,
                isDeleted: false,
            })
                .select(publicFields)
                .populate("avatar")
                .sort({
                    sortOrder: 1,
                })
                .limit(6) : Promise.resolve([]),

            TeamMember.find({
                featured: true,
                status: CONTENT_STATUS.PUBLISHED,
                isDeleted: false,
            })
                .select(publicFields)
                .populate("avatar")
                .sort({
                    sortOrder: 1,
                })
                .limit(8),

            Blog.find({
                status: CONTENT_STATUS.PUBLISHED,
                isDeleted: false,
            })
                .select(publicFields)
                .populate("featuredImage")
                .sort({
                    publishedAt: -1,
                    createdAt: -1,
                })
                .limit(3),

            Settings.findOne({
                isDeleted: false,
            })
                .select(
                    "branding contact social seo features"
                )
                .populate(
                    "branding.logo branding.favicon"
                ),
        ]);

        return {
            page,
            services,
            portfolio: portfolio.map((project) => publicPortfolioRecord(project)),
            industries,
            testimonials,
            teamMembers,
            blogs,
            settings,
        };
    }

    async getSettings() {
        const settings = await Settings.findOne({ isDeleted: false })
            .select("branding contact social seo features")
            .populate("branding.logo branding.favicon");
        if (!settings) throw new ApiError(404, "Settings not found.");
        return settings;
    }

    async submitContact(data: PublicContactInput, submissionKey?: string) {
        return this.persistPublicInquiry(data, "contact", submissionKey);
    }

    async submitConsultation(data: PublicContactInput & { projectTitle?: string; projectType?: string; timeline?: string; preferredContact?: "email" | "phone" | "video-call"; serviceSlug?: string }, submissionKey?: string) {
        if (data.serviceSlug) {
            await connectDB();
            const title = await resolvePublishedServiceTitle(data.serviceSlug, async (filter) => Service.findOne(filter).select("title"));
            data.serviceInterestLabels = [...new Set([...data.serviceInterestLabels, title])].slice(0, 12);
        }
        return this.persistPublicInquiry(data, "consultation", submissionKey);
    }

    private async persistPublicInquiry(data: PublicContactInput, inquiryType: "contact" | "consultation", submissionKey?: string) {
        await connectDB();
        return LeadService.createPublicInquiry({
            inquiryType,
            submissionKey,
            fullName: data.fullName,
            email: data.email,
            phone: data.phone,
            company: data.company,
            website: data.website,
            serviceInterestLabels: data.serviceInterestLabels,
            budget: publicBudget(data.budget),
            budgetLabel: data.budget,
            message: data.message,
            projectTitle: data.projectTitle,
            projectType: data.projectType,
            timeline: data.timeline,
            preferredContact: data.preferredContact,
        });
    }

}

const publicContentService = new PublicContentService();
export default publicContentService;
