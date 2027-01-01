import assert from "node:assert/strict";
import test from "node:test";

import { resolveMongoDbName, validateDeploymentEnvironment } from "./env-validation";

test("requires an explicit MongoDB database name in production", () => {
  assert.throws(
    () => resolveMongoDbName(undefined, "production"),
    /Missing required environment variable: MONGODB_DB/,
  );
  assert.throws(
    () => resolveMongoDbName("   ", "production"),
    /Missing required environment variable: MONGODB_DB/,
  );
});

test("keeps a development fallback while trimming explicit database names", () => {
  assert.equal(resolveMongoDbName(undefined, "development"), "adm-website");
  assert.equal(resolveMongoDbName(" staging-adm ", "production"), "staging-adm");
});

const validDeploymentEnvironment = {
  MONGODB_URI: "mongodb+srv://adm:fixture@cluster.example.mongodb.net/adm-preview",
  MONGODB_DB: "adm-preview",
  JWT_ACCESS_SECRET: "fixture-access-secret-with-no-production-value",
  JWT_REFRESH_SECRET: "fixture-refresh-secret-with-no-production-value",
  UPSTASH_REDIS_REST_URL: "https://adm-preview.upstash.io",
  UPSTASH_REDIS_REST_TOKEN: "fixture-redis-token",
  AUTH_RATE_LIMIT_KEY_SECRET: "0123456789abcdef0123456789abcdef",
  BLOB_READ_WRITE_TOKEN: "fixture-blob-token",
  VERCEL: "1",
  VERCEL_ENV: "preview",
} as const;

test("accepts complete deployment configuration without connecting to services", () => {
  assert.deepEqual(validateDeploymentEnvironment(validDeploymentEnvironment), []);
});

test("reports missing deployment variables by name without exposing values", () => {
  const incomplete: Record<string, string | undefined> = { ...validDeploymentEnvironment };
  delete incomplete.MONGODB_URI;
  delete incomplete.UPSTASH_REDIS_REST_TOKEN;
  const issues = validateDeploymentEnvironment(incomplete);

  assert.ok(issues.some((issue) => issue.includes("MONGODB_URI")));
  assert.ok(issues.some((issue) => issue.includes("UPSTASH_REDIS_REST_TOKEN")));
  assert.ok(issues.every((issue) => !issue.includes("fixture")));
});

test("rejects loopback MongoDB, insecure Redis, and a short rate-limit key", () => {
  const issues = validateDeploymentEnvironment({
    ...validDeploymentEnvironment,
    MONGODB_URI: "mongodb://127.0.0.1:27017/adm-preview",
    UPSTASH_REDIS_REST_URL: "http://adm-preview.upstash.io",
    AUTH_RATE_LIMIT_KEY_SECRET: "short",
  });

  assert.ok(issues.some((issue) => issue.includes("loopback MongoDB")));
  assert.ok(issues.some((issue) => issue.includes("UPSTASH_REDIS_REST_URL")));
  assert.ok(issues.some((issue) => issue.includes("at least 32 UTF-8 bytes")));
});

test("allows loopback MongoDB only for the explicit isolated production Lighthouse fixture", () => {
  const issues = validateDeploymentEnvironment({
    ...validDeploymentEnvironment,
    MONGODB_URI: "mongodb://127.0.0.1:27018/adm-lighthouse-fixtures",
    MONGODB_DB: "adm-lighthouse-fixtures",
    ADM_LIGHTHOUSE_FIXTURES: "1",
    NODE_ENV: "production",
    VERCEL: undefined,
    VERCEL_ENV: undefined,
  });

  assert.ok(!issues.some((issue) => issue.includes("loopback MongoDB")));
});

test("requires Vercel to expose its deployment environment for Preview protections", () => {
  const issues = validateDeploymentEnvironment({
    ...validDeploymentEnvironment,
    VERCEL_ENV: undefined,
  });

  assert.ok(issues.some((issue) => issue.includes("VERCEL_ENV")));
});
