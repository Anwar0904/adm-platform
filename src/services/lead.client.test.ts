import assert from "node:assert/strict";
import { test } from "node:test";
import { createLead, type CreateLeadPayload } from "./lead.client";

const payload: CreateLeadPayload = {
  submissionKey: "stable-contact-submission-key",
  fullName: "Test Contact",
  email: "contact@example.test",
  serviceInterestLabels: ["Technology"],
  message: "An isolated test inquiry.",
};

test("contact submission keeps its idempotency key and JSON contract", async () => {
  const originalFetch = globalThis.fetch;
  let request: Request | undefined;
  globalThis.fetch = async (input, init) => {
    request = new Request(new URL(String(input), "http://localhost"), init);
    return Response.json({ success: true, data: { reference: "fixture-reference" } });
  };

  try {
    const result = await createLead(payload) as { success: boolean };
    assert.equal(result.success, true);
    assert.equal(request?.method, "POST");
    assert.equal(request?.headers.get("Idempotency-Key"), payload.submissionKey);
    assert.deepEqual(await request?.json(), {
      fullName: payload.fullName,
      email: payload.email,
      serviceInterestLabels: payload.serviceInterestLabels,
      message: payload.message,
    });
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("contact submission rejects provider and non-JSON failures for form recovery", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response("<html>temporary error</html>", {
    status: 503,
    headers: { "Content-Type": "text/html" },
  });

  try {
    await assert.rejects(createLead(payload), /unexpected response/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
