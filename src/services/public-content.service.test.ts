import test from "node:test";
import assert from "node:assert/strict";
import { Types } from "mongoose";
import mongoose from "mongoose";

import { TeamMember } from "@/models/team-member.model";
import { Blog } from "@/models/blog.model";
import { Testimonial } from "@/models/testimonial.model";
import { Page } from "@/models/page.model";
import { Service } from "@/models/service.model";
import { Portfolio } from "@/models/portfolio.model";
import { Industry } from "@/models/industry.model";
import { Settings } from "@/models/settings.model";
import LeadService from "@/services/lead.service";
import PublicContentService from "./public-content.service";
import { teamMemberPublicFilter } from "./public-content.service";

function resolvedQuery<T>(value: T) {
    return {
        select() { return this; },
        populate() { return this; },
        sort() { return this; },
        limit() { return this; },
        then(resolve: (result: T) => unknown, reject?: (reason: unknown) => unknown) {
            return Promise.resolve(value).then(resolve, reject);
        },
    };
}

test("public testimonial API stays empty while testimonial evidence is not approved", async (context) => {
    context.mock.method(Testimonial, "find", () => { throw new Error("Unapproved testimonial records must not be queried for public delivery."); });
    context.mock.method(Testimonial, "countDocuments", () => { throw new Error("Unapproved testimonial totals must not be queried for public delivery."); });

    const result = await PublicContentService.getTestimonials({ page: 1, limit: 10 });
    assert.deepEqual(result, { testimonials: [], pagination: { page: 1, limit: 10, total: 0, totalPages: 0 } });
});

test("homepage API does not query testimonial proof while the homepage proof flag is disabled", async (context) => {
    context.mock.method(Page, "findOne", () => resolvedQuery(null) as never);
    context.mock.method(Service, "find", () => resolvedQuery([]) as never);
    context.mock.method(Portfolio, "find", () => resolvedQuery([]) as never);
    context.mock.method(Industry, "find", () => resolvedQuery([]) as never);
    context.mock.method(TeamMember, "find", () => resolvedQuery([]) as never);
    context.mock.method(Blog, "find", () => resolvedQuery([]) as never);
    context.mock.method(Settings, "findOne", () => resolvedQuery(null) as never);
    const testimonialQuery = context.mock.method(Testimonial, "find", () => { throw new Error("Unapproved homepage testimonials must not be queried."); });

    const result = await PublicContentService.getHomePage();
    assert.deepEqual(result.testimonials, []);
    assert.equal(testimonialQuery.mock.callCount(), 0);
});

test("public blog view increments bypass editorial timestamp middleware", async (context) => {
    const blog = { _id: new Types.ObjectId(), views: 4 };
    const query = {
        select() { return this; },
        populate() { return this; },
        then(resolve: (value: typeof blog) => unknown) { return Promise.resolve(blog).then(resolve); },
    };
    let update: Record<string, unknown> | undefined;
    context.mock.method(Blog, "findOne", () => query as never);
    context.mock.method(Blog.collection, "updateOne", async (_filter: Record<string, unknown>, document: Record<string, unknown>) => { update = document; return { acknowledged: true, matchedCount: 1, modifiedCount: 1 } as never; });

    const result = await PublicContentService.getBlogBySlug("published-article");
    assert.equal(result.views, 5);
    assert.deepEqual(update, { $inc: { views: 1 } });
});

test("public industries query only published non-deleted records and hides non-public related services", async (context) => {
    let filter: Record<string, unknown> | undefined;
    let servicePopulate: Record<string, unknown> | undefined;
    const query = {
        select() { return this; },
        populate(options: Record<string, unknown>) { if (options.path === "services") servicePopulate = options; return this; },
        sort() { return this; }, skip() { return this; }, limit() { return this; },
        then(resolve: (records: unknown[]) => unknown) { return Promise.resolve([{ slug: "healthcare" }]).then(resolve); },
    };
    context.mock.method(Industry, "find", (value: Record<string, unknown>) => { filter = value; return query as never; });
    context.mock.method(Industry, "countDocuments", async () => 1 as never);

    const result = await PublicContentService.getIndustries({ page: 1, limit: 10 });
    assert.deepEqual(filter, { status: "published", isDeleted: false });
    assert.deepEqual(servicePopulate?.match, { status: "published", isDeleted: false });
    assert.equal(result.industries[0].slug, "healthcare");
});

test("industry discovery query selects only directory and sitemap fields", async (context) => {
    let projection = "";
    let filter: Record<string, unknown> | undefined;
    const query = {
        select(value: string) { projection = value; return this; },
        populate() { return this; },
        sort() { return this; }, skip() { return this; }, limit() { return this; },
        then(resolve: (records: unknown[]) => unknown) { return Promise.resolve([{ title: "Approved Industry", slug: "approved-industry" }]).then(resolve); },
    };
    context.mock.method(Industry, "find", (value: Record<string, unknown>) => { filter = value; return query as never; });
    context.mock.method(Industry, "countDocuments", async () => 1 as never);

    const result = await PublicContentService.getIndustryDiscoveryRecords({ page: 1, limit: 100 });
    assert.deepEqual(filter, { status: "published", isDeleted: false });
    assert.equal(projection, "title slug shortDescription featuredImage technologies status updatedAt seo.canonicalUrl seo.robots");
    assert.equal(result.industries[0].slug, "approved-industry");
});

test("unpublished or deleted industries cannot resolve through the public detail lookup", async (context) => {
    let filter: Record<string, unknown> | undefined;
    context.mock.method(Industry, "findOne", (value: Record<string, unknown>) => {
        filter = value;
        return resolvedQuery(null) as never;
    });
    await assert.rejects(PublicContentService.getIndustryBySlug("education"), /Industry not found/);
    assert.deepEqual(filter, { slug: "education", status: "published", isDeleted: false });
});

test("public consultation submissions are persisted as consultation requests", async (context) => {
    const captured: Array<Record<string, unknown>> = [];
    context.mock.method(mongoose, "connect", async (...args: Parameters<typeof mongoose.connect>) => {
        void args;
        return mongoose as never;
    });
    context.mock.method(LeadService, "createPublicInquiry", async (data: Parameters<typeof LeadService.createPublicInquiry>[0]) => {
        captured.push(data as unknown as Record<string, unknown>);
        return {} as never;
    });

    const inquiry = {
        fullName: "Amina Example",
        email: "amina@example.test",
        serviceInterestLabels: ["Web Development"],
        budget: "5000-10000",
        message: "A complete consultation request with project context.",
        projectTitle: "ADM portal",
        projectType: "Web Application",
        timeline: "1-3 months",
        preferredContact: "email" as const,
    };

    await PublicContentService.submitConsultation(inquiry);

    assert.equal(captured.length, 1);
    assert.equal(captured[0].inquiryType, "consultation");
    assert.equal(captured[0].projectTitle, inquiry.projectTitle);
    assert.equal(captured[0].projectType, inquiry.projectType);
    assert.equal(captured[0].timeline, inquiry.timeline);
    assert.equal(captured[0].budgetLabel, inquiry.budget);
    assert.equal(captured[0].preferredContact, inquiry.preferredContact);
    assert.equal(captured[0].message, inquiry.message);
    assert.equal("scheduledAt" in captured[0], false);
});

test("public team member filtering requires published, active, non-deleted records", () => {
    assert.deepEqual(teamMemberPublicFilter(), {
        status: "published",
        isDeleted: false,
        employmentStatus: "active",
    });
});

test("public team member filtering does not require featured status", () => {
    assert.deepEqual(teamMemberPublicFilter(), {
        status: "published",
        isDeleted: false,
        employmentStatus: "active",
    });

    assert.deepEqual(teamMemberPublicFilter({ featured: true }), {
        status: "published",
        isDeleted: false,
        employmentStatus: "active",
        featured: true,
    });
});

test("public team member filtering can target one governance group", () => {
    assert.deepEqual(teamMemberPublicFilter({ governanceGroup: "executive" }), {
        status: "published",
        isDeleted: false,
        employmentStatus: "active",
        governanceGroup: "executive",
    });
});

test("getAllTeamMembers returns more than two records without pagination", async (context) => {
    const records = Array.from({ length: 3 }, (_, index) => ({
        _id: new Types.ObjectId(),
        name: `Team Member ${index + 1}`,
        slug: `team-member-${index + 1}`,
        designation: "Project Manager",
        governanceGroup: index === 0 ? "executive" : undefined,
        shortBio: "",
        biography: "",
        experience: 0,
        avatar: null,
        skills: [],
        socialLinks: {},
        cvUrl: "",
    }));

    const query = {
        select() {
            return this;
        },
        populate() {
            return this;
        },
        sort() {
            return this;
        },
        skip() {
            throw new Error("Unpaginated retrieval must not skip records.");
        },
        limit() {
            throw new Error("Unpaginated retrieval must not limit records.");
        },
        then(resolve: (value: typeof records) => unknown) {
            return Promise.resolve(records).then(resolve);
        },
    };

    context.mock.method(TeamMember, "find", () => query as never);

    const teamMembers = await PublicContentService.getAllTeamMembers();

    assert.equal(teamMembers.length, 3);
    assert.equal(teamMembers[2].name, "Team Member 3");
    assert.equal(teamMembers[0].governanceGroup, "executive");
    assert.equal(teamMembers[1].governanceGroup, undefined);
});

test("public team member mapping tolerates missing optional fields", async (context) => {
    const record = {
        _id: new Types.ObjectId(),
        name: "Team Member",
        slug: "team-member",
        designation: "Project Manager",
        shortBio: undefined,
        biography: undefined,
        avatar: null,
    };

    const query = {
        select() {
            return this;
        },
        populate() {
            return this;
        },
        sort() {
            return this;
        },
        then(resolve: (value: typeof record[]) => unknown) {
            return Promise.resolve([record]).then(resolve);
        },
    };

    context.mock.method(TeamMember, "find", () => query as never);

    const [teamMember] = await PublicContentService.getAllTeamMembers();

    assert.equal(teamMember.experience, 0);
    assert.deepEqual(teamMember.skills, []);
    assert.deepEqual(teamMember.socialLinks, {});
    assert.equal(teamMember.biography, "");
    assert.equal(teamMember.directorClassification, undefined);
});

test("getTeamMembers includes director classification in public board records", async (context) => {
    const record = {
        _id: new Types.ObjectId(),
        name: "Board Director",
        slug: "board-director",
        designation: "Director",
        governanceGroup: "board" as const,
        directorClassification: "executive" as const,
        shortBio: "",
        biography: "",
        avatar: null,
        skills: [],
        socialLinks: {},
    };
    const query = {
        select() {
            return this;
        },
        populate() {
            return this;
        },
        sort() {
            return this;
        },
        skip() {
            return this;
        },
        limit() {
            return this;
        },
        then(resolve: (value: typeof record[]) => unknown) {
            return Promise.resolve([record]).then(resolve);
        },
    };

    context.mock.method(TeamMember, "find", () => query as never);
    context.mock.method(TeamMember, "countDocuments", async () => 1 as never);

    const { teamMembers } = await PublicContentService.getTeamMembers({
        page: 1,
        limit: 10,
        governanceGroup: "board",
    });

    assert.equal(teamMembers[0].directorClassification, "executive");
});

test("getTeamMemberBySlug includes director classification", async (context) => {
    const record = {
        _id: new Types.ObjectId(),
        name: "Board Director",
        slug: "board-director",
        designation: "Director",
        governanceGroup: "board" as const,
        directorClassification: "non_executive" as const,
        shortBio: "",
        biography: "",
        avatar: null,
        skills: [],
        socialLinks: {},
    };
    const query = {
        select() {
            return this;
        },
        populate() {
            return this;
        },
        then(resolve: (value: typeof record) => unknown) {
            return Promise.resolve(record).then(resolve);
        },
    };

    context.mock.method(TeamMember, "findOne", () => query as never);

    const teamMember =
        await PublicContentService.getTeamMemberBySlug(record.slug);

    assert.equal(teamMember.directorClassification, "non_executive");
});

test("public team member mapping excludes non-string social links", async (context) => {
    const record = {
        _id: new Types.ObjectId(),
        name: "Team Member",
        slug: "team-member",
        designation: "Project Manager",
        shortBio: "",
        biography: "",
        avatar: null,
        socialLinks: {
            facebook: "https://facebook.com/example",
            linkedin: Buffer.from("https://linkedin.com/example"),
        },
    };

    const query = {
        select() {
            return this;
        },
        populate() {
            return this;
        },
        sort() {
            return this;
        },
        then(resolve: (value: typeof record[]) => unknown) {
            return Promise.resolve([record]).then(resolve);
        },
    };

    context.mock.method(TeamMember, "find", () => query as never);

    const [teamMember] = await PublicContentService.getAllTeamMembers();

    assert.deepEqual(teamMember.socialLinks, {
        facebook: "https://facebook.com/example",
    });
});
