import assert from "node:assert/strict";
import test from "node:test";

import { compareDeploymentEnvironmentIsolation } from "./environment-isolation";

test("reports environment isolation as booleans without returning configured values", () => {
  const preview = {
    MONGODB_URI: "mongodb+srv://preview-user:preview-secret@cluster.example.net/preview",
    MONGODB_DB: "adm-preview",
    UPSTASH_REDIS_REST_URL: "https://preview.upstash.io",
    UPSTASH_REDIS_REST_TOKEN: "preview-redis-secret",
    AUTH_RATE_LIMIT_KEY_SECRET: "preview-key-that-is-at-least-thirty-two-bytes",
    BLOB_STORE_ID: "preview-store-id",
    BLOB_READ_WRITE_TOKEN: "preview-blob-secret",
    JWT_ACCESS_SECRET: "preview-access-secret",
    JWT_REFRESH_SECRET: "preview-refresh-secret",
  };
  const production = {
    MONGODB_URI: "mongodb+srv://production-user:production-secret@cluster.example.net/production",
    MONGODB_DB: "adm-production",
    UPSTASH_REDIS_REST_URL: "https://production.upstash.io",
    UPSTASH_REDIS_REST_TOKEN: "production-redis-secret",
    AUTH_RATE_LIMIT_KEY_SECRET: "production-key-that-is-at-least-thirty-two-bytes",
    BLOB_STORE_ID: "production-store-id",
    BLOB_READ_WRITE_TOKEN: "production-blob-secret",
    JWT_ACCESS_SECRET: "production-access-secret",
    JWT_REFRESH_SECRET: "production-refresh-secret",
  };

  const report = compareDeploymentEnvironmentIsolation(preview, production);
  assert.ok(Object.values(report).every((value) => typeof value === "boolean" || value === null));
  assert.equal(report.mongoUrisDifferent, true);
  assert.equal(report.mongoDatabaseNamesDifferent, true);
  assert.equal(report.redisUrlsDifferent, true);
  assert.equal(report.redisTokensDifferent, true);
  assert.equal(report.previewRateLimitKeyAtLeast32Bytes, true);
  assert.equal(report.rateLimitKeysDifferent, true);
  assert.equal(report.blobStoreIdsDifferent, true);
  assert.equal(report.blobTokensDifferent, true);
  assert.equal(JSON.stringify(report).includes("secret"), false);
});

test("uses null for equality checks when either environment is missing a value", () => {
  const report = compareDeploymentEnvironmentIsolation({}, {});
  assert.equal(report.mongoUrisDifferent, null);
  assert.equal(report.redisUrlsDifferent, null);
  assert.equal(report.blobTokensDifferent, null);
  assert.equal(report.previewRateLimitKeyAtLeast32Bytes, false);
});
