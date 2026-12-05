import test from "node:test";
import assert from "node:assert/strict";
import { Types } from "mongoose";

import { TeamMember } from "./team-member.model";

const requiredMemberFields = {
    name: "Board Member",
    designation: "Director",
    seo: {
        metaTitle: "Board Member",
        metaDescription: "Board member profile.",
        keywords: [],
    },
    author: new Types.ObjectId(),
};

test("director classification is optional and defaults to null", async () => {
    const member = new TeamMember(requiredMemberFields);

    assert.equal(member.directorClassification, null);
    await member.validate();
});

test("director classification accepts only the supported values", async () => {
    for (const directorClassification of [
        "executive",
        "non_executive",
    ] as const) {
        const member = new TeamMember({
            ...requiredMemberFields,
            directorClassification,
        });

        await member.validate();
    }

    const member = new TeamMember(requiredMemberFields);
    member.set("directorClassification", "chairman");

    await assert.rejects(
        member.validate(),
        (error: unknown) =>
            error instanceof Error &&
            "errors" in error &&
            typeof error.errors === "object" &&
            error.errors !== null &&
            "directorClassification" in error.errors
    );
});
