import { Redis } from "@upstash/redis";
import type { NextRequest } from "next/server";

import {
  createAuthRequestLimiter,
  createInMemoryAuthRateLimitStore,
  createRedisAuthRateLimitStore,
  createAuthRateLimitAbortSignal,
} from "@/lib/security/auth-request-limit";
import type { AuthRateLimitStore } from "@/lib/security/auth-request-limit";
import { ApiError } from "@/lib/api/api-error";

const KEY_NAMESPACE = "adm:public-inquiry-rate-limit:v1";
const UNAVAILABLE_MESSAGE = "Submission is temporarily unavailable. Please try again later.";
const LIMITS = { identifierLimit: 10_000, ipLimit: 5, windowMs: 15 * 60_000 } as const;
const LOCAL_KEY = "adm-local-public-inquiry-key-not-for-production";

let localStore: AuthRateLimitStore = createInMemoryAuthRateLimitStore();
let redisStore: AuthRateLimitStore | undefined;
let redisConfigKey: string | undefined;

function getLimiter() {
  const production = process.env.NODE_ENV === "production";
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  const keySecret = process.env.AUTH_RATE_LIMIT_KEY_SECRET?.trim();
  const trustedIpHeader = production
    ? "x-forwarded-for"
    : process.env.ADM_TRUSTED_CLIENT_IP_HEADER?.trim() || "x-forwarded-for";

  if (!production && !url && !token) {
    return createAuthRequestLimiter({
      store: localStore,
      keySecret: keySecret || LOCAL_KEY,
      trustedIpHeader,
    });
  }

  if (!url || !token || !keySecret || Buffer.byteLength(keySecret, "utf8") < 32) {
    throw new ApiError(503, UNAVAILABLE_MESSAGE);
  }

  const currentConfigKey = `${url}\0${token}\0${keySecret}`;
  if (!redisStore || redisConfigKey !== currentConfigKey) {
    const redis = new Redis({
      url,
      token,
      enableTelemetry: false,
      retry: false,
      signal: () => createAuthRateLimitAbortSignal(),
    });
    redisStore = createRedisAuthRateLimitStore(redis, KEY_NAMESPACE);
    redisConfigKey = currentConfigKey;
  }

  return createAuthRequestLimiter({
    store: redisStore,
    keySecret,
    trustedIpHeader,
    requireTrustedIp: production,
  });
}

export async function isPublicInquiryRateLimited(request: NextRequest, action: "contact" | "consultation") {
  const limiter = getLimiter();
  const trustedIpHeader = process.env.NODE_ENV === "production"
    ? "x-forwarded-for"
    : process.env.ADM_TRUSTED_CLIENT_IP_HEADER?.trim() || "x-forwarded-for";
  const trustedAddress = trustedIpHeader ? request.headers.get(trustedIpHeader) : null;
  // The identifier counter is derived from the same trusted address and HMACed by the shared limiter.
  return limiter(request, `public-${action}`, trustedAddress || "anonymous", LIMITS);
}

export function resetPublicInquiryLimitsForTests() {
  localStore = createInMemoryAuthRateLimitStore();
}
