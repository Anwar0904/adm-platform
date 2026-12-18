import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import test from "node:test";
import { verifyResendWebhookSignature } from "./resend-webhook-signature";

test("Resend webhook verification requires fresh valid signatures over the raw body", () => {
  const rawBody = '{"type":"email.delivered","data":{"email_id":"resend-id"}}';
  const now = 1_797_580_800_000;
  const id = "msg_123";
  const timestamp = String(Math.floor(now / 1000));
  const secret = `whsec_${Buffer.from("isolated-test-signing-secret").toString("base64")}`;
  const key = Buffer.from(secret.slice("whsec_".length), "base64");
  const signature = createHmac("sha256", key).update(`${id}.${timestamp}.${rawBody}`).digest("base64");
  const headers = new Headers({ "svix-id": id, "svix-timestamp": timestamp, "svix-signature": `v1,${signature}` });

  assert.equal(verifyResendWebhookSignature(rawBody, headers, secret, now), true);
  assert.equal(verifyResendWebhookSignature(`${rawBody} `, headers, secret, now), false);
  assert.equal(verifyResendWebhookSignature(rawBody, headers, secret, now + 301_000), false);
  assert.equal(verifyResendWebhookSignature(rawBody, new Headers(), secret, now), false);
});
