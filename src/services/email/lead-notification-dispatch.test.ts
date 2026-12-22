import assert from "node:assert/strict";
import test from "node:test";
import { scheduleLeadNotification, type DeferredTaskScheduler } from "./lead-notification-dispatch";

test("schedules lead notification work after persistence without awaiting delivery", async () => {
  let scheduled: (() => Promise<void>) | undefined;
  let processedLeadId = "";
  const schedule: DeferredTaskScheduler = (task) => { scheduled = task; };
  scheduleLeadNotification({ _id: "isolated-lead-1" }, schedule, async (id) => { processedLeadId = id; }, () => assert.fail("unexpected dispatch failure"));
  assert.equal(processedLeadId, "");
  assert.ok(scheduled);
  await scheduled();
  assert.equal(processedLeadId, "isolated-lead-1");
});

test("handles deferred failures without exposing lead details", async () => {
  let scheduled: (() => Promise<void>) | undefined;
  let failureReported = false;
  const schedule: DeferredTaskScheduler = (task) => { scheduled = task; };
  scheduleLeadNotification({ _id: "isolated-lead-2" }, schedule, async () => { throw new Error("private lead or provider data"); }, () => { failureReported = true; });
  await scheduled?.();
  assert.equal(failureReported, true);
});
