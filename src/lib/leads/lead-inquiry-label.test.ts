import assert from "node:assert/strict";
import test from "node:test";

import { leadInquiryLabel } from "./lead-inquiry-label";

test("admin inquiry labels identify consultation requests and contact inquiries", () => {
    assert.equal(leadInquiryLabel("consultation"), "Consultation request");
    assert.equal(leadInquiryLabel("contact"), "Contact inquiry");
    assert.equal(leadInquiryLabel(undefined), "Contact inquiry");
});
