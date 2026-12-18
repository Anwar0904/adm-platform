import assert from "node:assert/strict";
import test from "node:test";
import { findEditorialPlaceholder, validatePublishedContent } from "./publication-readiness";

test("publication guard detects explicit scaffold and developer test copy", () => {
    assert.match(findEditorialPlaceholder("<p>Add enough words here so reading time is calculated properly.</p>") ?? "", /reading-time/);
    assert.match(findEditorialPlaceholder("This is dummy data for checking an API so please don't mind if you see it") ?? "", /API-checking/);
    assert.match(findEditorialPlaceholder("[TODO: insert approved copy]") ?? "", /bracketed/);
});

test("publication guard permits legitimate technical discussion and ordinary drafts", () => {
    assert.equal(findEditorialPlaceholder("We test API pagination using dummy datasets and automated test fixtures."), undefined);
    assert.equal(findEditorialPlaceholder("A draft can mention Lorem ipsum in a discussion about document layout, without using it as filler."), undefined);
    assert.equal(findEditorialPlaceholder("Lorem ipsum dolor sit amet, consectetur adipiscing elit."), "Replace Lorem ipsum placeholder text.");
});

test("field validation reports only offending publication fields", () => {
    assert.deepEqual(
        validatePublishedContent({ title: "A valid technical article", content: "Repeat this sentence several times." }, ["title", "content"]),
        { content: "Remove repeated-content instructions." },
    );
});
