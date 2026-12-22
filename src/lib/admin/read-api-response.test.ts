import assert from "node:assert/strict";
import test from "node:test";
import { readAdminApiResponse } from "./read-api-response";

test("reads a successful JSON API envelope", async () => {
  const response = Response.json({ success: true, data: { id: "fixture-1" } });
  assert.deepEqual(await readAdminApiResponse(response, "Request failed."), { success: true, data: { id: "fixture-1" } });
});

test("turns non-JSON authentication, missing-route, and server responses into actionable safe errors", async () => {
  await assert.rejects(readAdminApiResponse(new Response("<html>login</html>", { status: 200, headers: { "content-type": "text/html" } }), "Could not load leads."), /session or API route may be unavailable/);
  await assert.rejects(readAdminApiResponse(new Response("login", { status: 401, headers: { "content-type": "text/html" } }), "Could not load leads."), /session may have expired/);
  await assert.rejects(readAdminApiResponse(new Response("404", { status: 404, headers: { "content-type": "text/html" } }), "Could not load leads."), /API route was not found/);
});

test("does not expose non-JSON response bodies or secrets in diagnostics", async () => {
  await assert.rejects(readAdminApiResponse(new Response("private-token@example.invalid", { status: 502, headers: { "content-type": "text/html" } }), "Save failed."), (error: Error) => {
    assert.match(error.message, /non-JSON response/);
    assert.equal(error.message.includes("private-token"), false);
    assert.equal(error.message.includes("example.invalid"), false);
    return true;
  });
});
