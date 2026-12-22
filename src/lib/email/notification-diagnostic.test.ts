import assert from "node:assert/strict";
import test from "node:test";

import { emailNotificationDiagnosticLabel } from "./notification-diagnostic";

test("authorized email diagnostics map known suppression codes to safe descriptions", () => {
  assert.equal(emailNotificationDiagnosticLabel("suppressed", "NOTIFICATIONS_DISABLED"), "notifications are disabled");
  assert.equal(emailNotificationDiagnosticLabel("suppressed", "MISSING_PREVIEW_INBOX"), "Preview test inbox is not configured");
  assert.equal(emailNotificationDiagnosticLabel("suppressed", "recipient-invalid"), "recipient is invalid or suppressed");
});

test("email diagnostics never expose unknown provider error details or report reasons for healthy states", () => {
  assert.equal(emailNotificationDiagnosticLabel("failed", "provider-response-included-secret"), "delivery failed; review provider configuration and retry state");
  assert.equal(emailNotificationDiagnosticLabel("suppressed", "unexpected-sensitive-value"), "delivery was suppressed; review notification configuration");
  assert.equal(emailNotificationDiagnosticLabel("accepted", ""), "");
  assert.equal(emailNotificationDiagnosticLabel("delivered", ""), "");
});

test("known delivery error codes become safe owner actions without exposing provider response text", () => {
  assert.equal(emailNotificationDiagnosticLabel("failed", "provider-http-401"), "provider rejected authentication; review the server-side API key");
  assert.equal(emailNotificationDiagnosticLabel("pending", "provider-http-429"), "provider rate limit reached; retry state is recorded");
  assert.equal(emailNotificationDiagnosticLabel("failed", "provider response contained secret and recipient@example.invalid"), "delivery failed; review provider configuration and retry state");
});
