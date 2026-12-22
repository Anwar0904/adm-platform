import assert from "node:assert/strict";
import test from "node:test";
import { createLeadNotificationProcessor, EmailProviderError, notificationConfiguration, notificationSuppressionReason, renderLeadEmail, type LeadLike } from "./lead-notification-core";

const baseLead: LeadLike = {
  _id: "lead-123",
  fullName: "<img src=x onerror=alert(1)>",
  email: "customer@example.test",
  phone: "+1 555 0100",
  company: "Example Co",
  website: "https://example.test",
  projectTitle: "Project",
  projectType: "Website",
  timeline: "Soon",
  preferredContact: "email",
  serviceInterestLabels: ["Web design"],
  budgetLabel: "$5,000",
  message: "<script>alert('x')</script> User message",
  inquiryType: "contact",
  createdAt: new Date("2026-12-18T00:00:00Z"),
  emailNotifications: { admin: { status: "pending", attempts: 0 }, customer: { status: "pending", attempts: 0 } },
};

const enabled = {
  EMAIL_NOTIFICATIONS_ENABLED: "true",
  RESEND_API_KEY: "mock-api-key",
  EMAIL_FROM: "ADM <leads@example.test>",
  EMAIL_REPLY_TO: "hello@example.test",
  ADMIN_NOTIFICATION_EMAIL: "ops@example.test",
  VERCEL_ENV: "production",
};

function createProcessor(overrides: { env?: Record<string, string | undefined>; send?: (message: Parameters<Parameters<typeof createLeadNotificationProcessor>[0]["send"]>[0], key: string) => Promise<{ id?: string }>; claim?: () => Promise<boolean> } = {}) {
  const updates: Array<Record<string, unknown>> = [];
  const sent: Array<{ message: Parameters<Parameters<typeof createLeadNotificationProcessor>[0]["send"]>[0]; key: string }> = [];
  const processor = createLeadNotificationProcessor({
    env: overrides.env ?? enabled,
    send: async (message, key) => { sent.push({ message, key }); return overrides.send ? overrides.send(message, key) : { id: "resend-id" }; },
    claim: overrides.claim ?? (async () => true),
    update: async (_id, kind, patch) => { updates.push({ kind, ...patch }); },
    now: () => new Date("2026-12-18T01:00:00Z"),
  });
  return { processor, sent, updates };
}

test("sends a branded customer acknowledgement without echoing their message", async () => {
  const { processor, sent, updates } = createProcessor();
  await processor(baseLead, "customer");
  assert.equal(sent.length, 1);
  assert.deepEqual(sent[0]?.message.to, [baseLead.email]);
  assert.equal(sent[0]?.message.html.includes("&lt;img src=x onerror=alert(1)&gt;"), true);
  assert.equal(sent[0]?.message.text.includes(baseLead.message), false);
  assert.equal(sent[0]?.message.text.includes("confirmed appointment"), true);
  assert.equal(updates.at(-1)?.status, "accepted");
  assert.equal(updates.at(-1)?.providerId, "resend-id");
});

test("administrator notification escapes untrusted fields and includes reference and dashboard link", async () => {
  const { processor, sent } = createProcessor();
  await processor(baseLead, "admin");
  assert.equal(sent[0]?.message.to[0], "ops@example.test");
  assert.equal(sent[0]?.message.html.includes("&lt;script&gt;"), true);
  assert.equal(sent[0]?.message.html.includes("/admin/consultations?leadId=lead-123"), true);
  assert.match(sent[0]?.key ?? "", /^adm-[a-f0-9]{64}$/);
});

test("accepts the production ADM display-name sender and does not require webhook configuration to send", async () => {
  const env = { ...enabled, EMAIL_NOTIFICATIONS_ENABLED: " TRUE ", EMAIL_FROM: "Arazi Digital Media <notifications@arazidigitalmedia.com>", RESEND_WEBHOOK_SECRET: undefined };
  assert.equal(notificationConfiguration(env).configured, true);
  const { processor, sent } = createProcessor({ env });
  await processor(baseLead, "admin");
  assert.equal(sent.length, 1);
  assert.equal(sent[0]?.message.from, "Arazi Digital Media <notifications@arazidigitalmedia.com>");
});

test("only an explicit true value enables delivery", async () => {
  for (const value of [undefined, "false", "1", "yes", "enabled"]) {
    assert.equal(notificationConfiguration({ ...enabled, EMAIL_NOTIFICATIONS_ENABLED: value }).enabled, false);
  }
  assert.equal(notificationConfiguration({ ...enabled, EMAIL_NOTIFICATIONS_ENABLED: " TrUe " }).enabled, true);
});

test("disabled configuration suppresses delivery by default", async () => {
  const { processor, sent, updates } = createProcessor({ env: { ...enabled, EMAIL_NOTIFICATIONS_ENABLED: undefined } });
  await processor(baseLead, "admin");
  assert.equal(sent.length, 0);
  assert.equal(updates[0]?.status, "suppressed");
  assert.equal(updates[0]?.lastErrorCode, "NOTIFICATIONS_DISABLED");
});

test("Preview sends only to the explicit safe test inbox", async () => {
  const { processor, sent } = createProcessor({ env: { ...enabled, VERCEL_ENV: "preview", EMAIL_PREVIEW_TEST_INBOX: "qa@example.test" } });
  await processor(baseLead, "customer");
  assert.deepEqual(sent[0]?.message.to, ["qa@example.test"]);
});

test("missing deployment markers are treated as Preview and never use a submitted recipient", async () => {
  const { processor, sent } = createProcessor({ env: { ...enabled, VERCEL_ENV: undefined, VERCEL: "1", EMAIL_PREVIEW_TEST_INBOX: "safe-qa@example.test" } });
  await processor(baseLead, "customer");
  assert.deepEqual(sent[0]?.message.to, ["safe-qa@example.test"]);
});

test("missing Preview test inbox and invalid live recipient are suppressed", async () => {
  const preview = createProcessor({ env: { ...enabled, VERCEL_ENV: "preview" } });
  await preview.processor(baseLead, "admin");
  assert.equal(preview.sent.length, 0);
  assert.equal(preview.updates[0]?.status, "suppressed");
  assert.equal(preview.updates[0]?.lastErrorCode, "MISSING_PREVIEW_INBOX");

  const invalid = createProcessor();
  await invalid.processor({ ...baseLead, email: "victim@example.test\r\nBcc:evil@example.test" }, "customer");
  assert.equal(invalid.sent.length, 0);
  assert.equal(invalid.updates[0]?.lastErrorCode, "RECIPIENT_SUPPRESSED");
});

test("suppression diagnostics use sanitized reason codes for supported configuration failures", () => {
  assert.equal(notificationSuppressionReason({ ...enabled, RESEND_API_KEY: " " }, "admin", "ops@example.test"), "MISSING_PROVIDER_CONFIGURATION");
  assert.equal(notificationSuppressionReason({ ...enabled, EMAIL_FROM: "not an address" }, "admin", "ops@example.test"), "INVALID_SENDER");
  assert.equal(notificationSuppressionReason({ ...enabled, EMAIL_REPLY_TO: "reply@example.test\r\nBcc:evil@example.test" }, "admin", "ops@example.test"), "INVALID_REPLY_TO");
  assert.equal(notificationSuppressionReason({ ...enabled, ADMIN_NOTIFICATION_EMAIL: "bad-address" }, "admin", "bad-address"), "INVALID_ADMIN_RECIPIENT");
  assert.equal(notificationSuppressionReason({ ...enabled, VERCEL_ENV: "preview", EMAIL_PREVIEW_TEST_INBOX: undefined }, "customer", "customer@example.test"), "MISSING_PREVIEW_INBOX");
  assert.equal(notificationSuppressionReason({ ...enabled, VERCEL_ENV: "preview", EMAIL_PREVIEW_TEST_INBOX: "bad-address" }, "customer", "customer@example.test"), "INVALID_PREVIEW_INBOX");
  assert.equal(notificationSuppressionReason({ ...enabled, VERCEL_ENV: "preview", EMAIL_PREVIEW_TEST_INBOX: "qa@example.test" }, "customer", "qa@example.test"), null);
});

test("temporary failures receive bounded durable retries and stable idempotency keys", async () => {
  const keys: string[] = [];
  const failing = createProcessor({ send: async (_message, key) => { keys.push(key); throw new EmailProviderError("provider-http-503", true); } });
  const first = { ...baseLead, emailNotifications: { ...baseLead.emailNotifications!, customer: { status: "pending" as const, attempts: 0 } } };
  await failing.processor(first, "customer");
  assert.equal(failing.updates.at(-1)?.status, "pending");
  assert.equal(failing.updates.at(-1)?.attempts, 1);
  assert.equal((failing.updates.at(-1)?.nextAttemptAt as Date).getTime(), Date.parse("2026-12-18T01:01:00Z"));

  const second = { ...first, emailNotifications: { ...first.emailNotifications!, customer: { status: "pending" as const, attempts: 1 } } };
  await failing.processor(second, "customer");
  assert.equal(failing.updates.at(-1)?.status, "pending");
  assert.equal((failing.updates.at(-1)?.nextAttemptAt as Date).getTime(), Date.parse("2026-12-18T01:05:00Z"));
  const third = { ...first, emailNotifications: { ...first.emailNotifications!, customer: { status: "pending" as const, attempts: 2 } } };
  await failing.processor(third, "customer");
  assert.equal(failing.updates.at(-1)?.status, "failed");
  assert.equal(failing.updates.at(-1)?.attempts, 3);
  assert.deepEqual(new Set(keys).size, 1);
});

test("duplicate dispatch is suppressed by the durable claim", async () => {
  const duplicate = createProcessor({ claim: async () => false });
  await duplicate.processor(baseLead, "customer");
  assert.equal(duplicate.sent.length, 0);
  assert.equal(duplicate.updates.length, 0);
});

test("sender and recipient validators reject header injection and configuration stays server-only", () => {
  assert.equal(notificationConfiguration({ ...enabled, EMAIL_FROM: "ADM\r\nBcc:evil <sender@example.test>" }).configured, false);
  assert.equal(notificationConfiguration({ ...enabled, EMAIL_REPLY_TO: "reply@example.test\nBcc:evil@example.test" }).configured, false);
  assert.equal(renderLeadEmail("customer", baseLead, enabled).text.includes(baseLead.message), false);
  assert.equal(renderLeadEmail("admin", baseLead, enabled).text.includes(baseLead.message), true);
  assert.equal("RESEND_API_KEY" in renderLeadEmail("customer", baseLead, enabled), false);
});
