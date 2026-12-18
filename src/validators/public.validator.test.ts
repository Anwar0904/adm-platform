import test from "node:test";
import assert from "node:assert/strict";

import { PublicConsultationSchema, PublicTeamMemberQuerySchema } from "./public.validator";
import { LeadQuerySchema } from "./lead.validator";

test("public team member query accepts supported governance groups", () => {
    assert.equal(
        PublicTeamMemberQuerySchema.parse({
            governanceGroup: "board",
        }).governanceGroup,
        "board"
    );
});

test("public team member query rejects unsupported governance groups", () => {
    assert.throws(() =>
        PublicTeamMemberQuerySchema.parse({
            governanceGroup: "founder",
        })
    );
});

test("consultation requests can omit optional business and qualification fields", () => {
    const input = PublicConsultationSchema.parse({
        fullName: "Amina Example",
        email: "amina@example.test",
        serviceInterestLabels: [],
        projectTitle: "",
        projectType: "",
        serviceSlug: "",
        budget: "",
        timeline: "",
        message: "We would like to discuss a new website.",
    });

    assert.equal(input.preferredContact, "email");
    assert.equal(input.phone, undefined);
    assert.equal(input.company, undefined);
});

test("lead search filters accept inquiry type and supported source values", () => {
    assert.deepEqual(
        LeadQuerySchema.parse({ inquiryType: "consultation", source: "website" }),
        { page: 1, limit: 10, inquiryType: "consultation", source: "website" }
    );
    assert.throws(() => LeadQuerySchema.parse({ inquiryType: "unknown" }));
});
