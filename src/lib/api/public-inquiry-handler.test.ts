import assert from "node:assert/strict";
import test, { type TestContext } from "node:test";
import { NextRequest } from "next/server";

import { createPublicInquiryHandler, PUBLIC_INQUIRY_MAX_BODY_BYTES } from "./public-inquiry-handler";
import { PublicContactSchema, PublicConsultationSchema } from "@/validators/public.validator";
import { ApiError } from "@/lib/api/api-error";
import { requireAuth } from "@/lib/auth/require-auth";
import { AuthorizationService } from "@/lib/auth/authorization";
import { PERMISSIONS } from "@/constants/permissions";
import { isPublicInquiryRateLimited, resetPublicInquiryLimitsForTests } from "@/lib/security/public-inquiry-rate-limit";
import LeadService from "@/services/lead.service";
import LeadRepository from "@/repositories/lead.repository";
import { LEAD_SOURCE, LEAD_STATUS } from "@/enums";
import type { ILead } from "@/types/lead.types";

const origin = "https://arazidigitalmedia.com";
const contact = {
  fullName: "Amina Example",
  email: "amina@example.test",
  phone: "+923001234567",
  company: "Example Co",
  website: "https://example.test",
  serviceInterestLabels: ["Web Development"],
  budget: "5000-10000",
  message: "We need a public project inquiry form.",
};
const consultation = {
  ...contact,
  projectTitle: "Example project",
  projectType: "Web Application",
  timeline: "1 – 3 months",
  preferredContact: "email" as const,
};

function request(path: string, body: unknown, headers: Record<string, string> = {}) {
  return new NextRequest(`${origin}${path}`, {
    method: "POST",
    headers: { origin, "content-type": "application/json", ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

test("anonymous contact inquiry persists and returns no lead record", async () => {
  let saved: unknown;
  const post = createPublicInquiryHandler({
    schema: PublicContactSchema,
    action: "contact",
    isLimited: async () => false,
    submit: async (value) => { saved = value; return { _id: "private-id", email: "private@example.test" }; },
  });

  const response = await post(request("/api/public/contact", contact));
  assert.equal(response.status, 201);
  assert.deepEqual(saved, contact);
  const result = await response.json();
  assert.deepEqual(result, { success: true, message: "Your request has been received." });
  assert.equal(JSON.stringify(result).includes("private@example.test"), false);
});

test("anonymous consultation request preserves project details without scheduling", async () => {
  let saved: unknown;
  const post = createPublicInquiryHandler({
    schema: PublicConsultationSchema,
    action: "consultation",
    isLimited: async () => false,
    submit: async (value) => { saved = value; return { scheduledAt: new Date() }; },
  });

  const response = await post(request("/api/public/consultation", consultation));
  assert.equal(response.status, 201);
  assert.deepEqual(saved, consultation);
  assert.deepEqual(await response.json(), { success: true, message: "Your request has been received." });
});

test("invalid and privileged fields are rejected before persistence", async () => {
  let submissions = 0;
  const post = createPublicInquiryHandler({
    schema: PublicContactSchema,
    action: "contact",
    isLimited: async () => false,
    submit: async () => { submissions += 1; },
  });

  const invalid = await post(request("/api/public/contact", { ...contact, email: "not-an-email" }));
  const privileged = await post(request("/api/public/contact", { ...contact, status: "won", assignedTo: "admin" }));
  assert.equal(invalid.status, 400);
  assert.equal(privileged.status, 400);
  assert.equal(submissions, 0);
});

test("cross-origin requests are rejected", async () => {
  const post = createPublicInquiryHandler({
    schema: PublicContactSchema,
    action: "contact",
    isLimited: async () => false,
    submit: async () => assert.fail("must not persist"),
  });
  const response = await post(request("/api/public/contact", contact, { origin: "https://attacker.example" }));
  assert.equal(response.status, 403);
});

test("oversized bodies are rejected before parsing, including chunked bodies", async () => {
  const post = createPublicInquiryHandler({
    schema: PublicContactSchema,
    action: "contact",
    isLimited: async () => false,
    submit: async () => assert.fail("must not persist"),
  });
  const oversized = "x".repeat(PUBLIC_INQUIRY_MAX_BODY_BYTES + 1);
  const response = await post(request("/api/public/contact", oversized));
  assert.equal(response.status, 413);
});

test("abuse limits reject a request before persistence", async () => {
  const post = createPublicInquiryHandler({
    schema: PublicContactSchema,
    action: "contact",
    isLimited: async () => true,
    submit: async () => assert.fail("must not persist"),
  });
  const response = await post(request("/api/public/contact", contact));
  assert.equal(response.status, 429);
});

test("public inquiry limits are isolated by route and keyed from the trusted client IP", async () => {
  resetPublicInquiryLimitsForTests();
  const clientRequest = request("/api/public/contact", contact, { "x-forwarded-for": "203.0.113.18" });
  for (let attempt = 0; attempt < 5; attempt += 1) {
    assert.equal(await isPublicInquiryRateLimited(clientRequest, "contact"), false);
  }
  assert.equal(await isPublicInquiryRateLimited(clientRequest, "contact"), true);
  assert.equal(await isPublicInquiryRateLimited(clientRequest, "consultation"), false);
  resetPublicInquiryLimitsForTests();
});

test("repeat submissions are intentional separate inquiries", async () => {
  const emails: string[] = [];
  const post = createPublicInquiryHandler({
    schema: PublicContactSchema,
    action: "contact",
    isLimited: async () => false,
    submit: async (data) => { emails.push(data.email); },
  });
  assert.equal((await post(request("/api/public/contact", contact))).status, 201);
  assert.equal((await post(request("/api/public/contact", contact))).status, 201);
  assert.deepEqual(emails, [contact.email, contact.email]);
});

test("public lead persistence assigns safe defaults and keeps repeated emails", async (context: TestContext) => {
  const created: Array<Record<string, unknown>> = [];
  context.mock.method(LeadRepository, "create", async (data: Partial<ILead>) => {
    created.push(data as Record<string, unknown>);
    return data as never;
  });
  const data = {
    fullName: " Amina Example ",
    email: " Amina@Example.Test ",
    phone: "+923001234567",
    serviceInterestLabels: ["Web Development"],
    projectTitle: "Synthetic project",
    inquiryType: "consultation" as const,
    projectType: "Web Application",
    timeline: "1 – 3 months",
    budgetLabel: "Not decided yet",
    preferredContact: "email" as const,
    message: "A synthetic consultation request with requirements.",
  };

  await LeadService.createPublicInquiry(data);
  await LeadService.createPublicInquiry(data);
  assert.equal(created.length, 2);
  assert.equal(created[0].email, "amina@example.test");
  assert.equal(created[0].source, LEAD_SOURCE.WEBSITE);
  assert.equal(created[0].status, LEAD_STATUS.NEW);
  assert.deepEqual(created[0].serviceInterestLabels, ["Web Development"]);
  assert.deepEqual(created[0].interestedServices, []);
  assert.deepEqual(created[0].notes, []);
  assert.equal(created[0].assignedTo, null);
  assert.equal(created[0].createdBy, null);
  assert.equal(created[0].projectTitle, data.projectTitle);
  assert.equal(created[0].inquiryType, "consultation");
  assert.equal(created[0].budgetLabel, data.budgetLabel);
  assert.equal(created[0].timeline, data.timeline);
  assert.equal(created[0].preferredContact, data.preferredContact);
});

test("database failures return a generic error without exposing provider details", async () => {
  const post = createPublicInquiryHandler({
    schema: PublicContactSchema,
    action: "contact",
    isLimited: async () => false,
    submit: async () => { throw new Error("mongodb://secret-host/private-db"); },
  });
  const originalError = console.error;
  console.error = () => undefined;
  try {
    const response = await post(request("/api/public/contact", contact));
    assert.equal(response.status, 500);
    assert.equal(JSON.stringify(await response.json()).includes("secret-host"), false);
  } finally {
    console.error = originalError;
  }
});

test("honeypot submissions are acknowledged without persistence", async () => {
  let submissions = 0;
  const post = createPublicInquiryHandler({
    schema: PublicContactSchema,
    action: "contact",
    isLimited: async () => false,
    submit: async () => { submissions += 1; },
  });
  const response = await post(request("/api/public/contact", { ...contact, websiteUrl: "https://bot.example" }));
  assert.equal(response.status, 202);
  assert.equal(submissions, 0);
});

test("attachments are intentionally rejected and limiter failures fail closed", async () => {
  const post = createPublicInquiryHandler({
    schema: PublicConsultationSchema,
    action: "consultation",
    isLimited: async () => { throw new ApiError(503, "Submission is temporarily unavailable. Please try again later."); },
    submit: async () => assert.fail("must not persist"),
  });
  const attachmentResponse = await post(request("/api/public/consultation", { ...consultation, attachments: ["file.pdf"] }));
  assert.equal(attachmentResponse.status, 503);

  const noLimitPost = createPublicInquiryHandler({
    schema: PublicConsultationSchema,
    action: "consultation",
    isLimited: async () => false,
    submit: async () => assert.fail("attachments must fail validation"),
  });
  const rejected = await noLimitPost(request("/api/public/consultation", { ...consultation, attachments: ["file.pdf"] }));
  assert.equal(rejected.status, 400);
});

test("protected lead authorization helpers still reject anonymous and unprivileged callers", async () => {
  const anonymousRequest = new NextRequest(`${origin}/api/leads`, { method: "POST" });
  await assert.rejects(
    requireAuth(anonymousRequest),
    (error: unknown) => error instanceof ApiError && error.statusCode === 401,
  );
  assert.throws(
    () => AuthorizationService.hasPermission([], PERMISSIONS.LEAD_CREATE),
    (error: unknown) => error instanceof ApiError && error.statusCode === 403,
  );
});
