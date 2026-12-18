import assert from "node:assert/strict";
import test from "node:test";
import { Types } from "mongoose";
import { Service } from "@/models/service.model";
import { TeamMember } from "@/models/team-member.model";
import ServiceService from "./service.service";
import TeamMemberService from "./team-member.service";

test("editing an already published service rejects placeholder content before save", async (context) => {
    const id = new Types.ObjectId().toString();
    const userId = new Types.ObjectId().toString();
    let saved = false;
    const record = {
        isDeleted: false,
        status: "published",
        title: "Web service",
        shortDescription: "A published description.",
        content: "Existing approved service content.",
        seo: { metaTitle: "Service title", metaDescription: "Service description." },
        toObject() { return this; },
        async save() { saved = true; },
    };
    context.mock.method(Service, "findById", async () => record as never);

    await assert.rejects(
        ServiceService.updateService(id, { content: "This is dummy data for checking an API so please don't mind." }, userId),
        (error: unknown) => error instanceof Error && error.message.includes("content"),
    );
    assert.equal(saved, false);
});

test("editing an already published leadership profile rejects placeholder biography before save", async (context) => {
    const id = new Types.ObjectId().toString();
    const userId = new Types.ObjectId().toString();
    let saved = false;
    const record = {
        isDeleted: false,
        status: "published",
        name: "A Person",
        designation: "Director",
        governanceGroup: "board",
        employmentStatus: "active",
        shortBio: "Approved short bio.",
        biography: "Existing approved biography.",
        toObject() { return this; },
        async save() { saved = true; },
    };
    context.mock.method(TeamMember, "findById", async () => record as never);

    await assert.rejects(
        TeamMemberService.updateTeamMember(id, { biography: "[TODO: insert approved biography]" }, userId),
        (error: unknown) => error instanceof Error && error.message.includes("biography"),
    );
    assert.equal(saved, false);
});
