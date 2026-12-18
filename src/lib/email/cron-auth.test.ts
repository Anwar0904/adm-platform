import assert from "node:assert/strict";
import test from "node:test";
import { hasValidCronAuthorization } from "./cron-auth";

test("cron email retry route requires its configured bearer secret", () => {
  assert.equal(hasValidCronAuthorization(null, "secret"), false);
  assert.equal(hasValidCronAuthorization("Bearer secret", undefined), false);
  assert.equal(hasValidCronAuthorization("Bearer wrong", "secret"), false);
  assert.equal(hasValidCronAuthorization("Bearer secret-extra", "secret"), false);
  assert.equal(hasValidCronAuthorization("Bearer secret", " secret "), true);
});
