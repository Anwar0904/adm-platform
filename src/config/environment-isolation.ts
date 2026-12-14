type EnvironmentValues = Readonly<Record<string, string | undefined>>;

const VERCEL_SECRET_PLACEHOLDER = "[SENSITIVE]";

function isPresent(value: string | undefined) {
  return Boolean(value?.trim());
}

function isUnreadableSecret(value: string | undefined) {
  return value?.trim() === VERCEL_SECRET_PLACEHOLDER;
}

function differs(previewValue: string | undefined, productionValue: string | undefined): boolean | null {
  const preview = previewValue?.trim();
  const production = productionValue?.trim();
  if (!preview || !production) return null;
  if (isUnreadableSecret(preview) || isUnreadableSecret(production)) return null;
  return preview !== production;
}

export function compareDeploymentEnvironmentIsolation(
  preview: EnvironmentValues,
  production: EnvironmentValues,
) {
  const previewRateLimitKey = preview.AUTH_RATE_LIMIT_KEY_SECRET?.trim();

  return {
    previewMongoUriInPull: isPresent(preview.MONGODB_URI),
    productionMongoUriInPull: isPresent(production.MONGODB_URI),
    previewMongoUriReadable: isPresent(preview.MONGODB_URI) && !isUnreadableSecret(preview.MONGODB_URI),
    productionMongoUriReadable: isPresent(production.MONGODB_URI) && !isUnreadableSecret(production.MONGODB_URI),
    mongoUrisDifferent: differs(preview.MONGODB_URI, production.MONGODB_URI),
    previewMongoDbInPull: isPresent(preview.MONGODB_DB),
    productionMongoDbInPull: isPresent(production.MONGODB_DB),
    mongoDatabaseNamesDifferent: differs(preview.MONGODB_DB, production.MONGODB_DB),
    redisUrlsDifferent: differs(preview.UPSTASH_REDIS_REST_URL, production.UPSTASH_REDIS_REST_URL),
    previewRedisTokenInPull: isPresent(preview.UPSTASH_REDIS_REST_TOKEN),
    productionRedisTokenInPull: isPresent(production.UPSTASH_REDIS_REST_TOKEN),
    previewRedisTokenReadable: isPresent(preview.UPSTASH_REDIS_REST_TOKEN) && !isUnreadableSecret(preview.UPSTASH_REDIS_REST_TOKEN),
    productionRedisTokenReadable: isPresent(production.UPSTASH_REDIS_REST_TOKEN) && !isUnreadableSecret(production.UPSTASH_REDIS_REST_TOKEN),
    redisTokensDifferent: differs(preview.UPSTASH_REDIS_REST_TOKEN, production.UPSTASH_REDIS_REST_TOKEN),
    previewRateLimitKeyInPull: Boolean(previewRateLimitKey),
    productionRateLimitKeyInPull: isPresent(production.AUTH_RATE_LIMIT_KEY_SECRET),
    previewRateLimitKeyReadable: isPresent(previewRateLimitKey) && !isUnreadableSecret(previewRateLimitKey),
    productionRateLimitKeyReadable: isPresent(production.AUTH_RATE_LIMIT_KEY_SECRET) && !isUnreadableSecret(production.AUTH_RATE_LIMIT_KEY_SECRET),
    previewRateLimitKeyAtLeast32Bytes: isUnreadableSecret(previewRateLimitKey)
      ? null
      : Buffer.byteLength(previewRateLimitKey ?? "", "utf8") >= 32,
    productionRateLimitKeyAtLeast32Bytes: isUnreadableSecret(production.AUTH_RATE_LIMIT_KEY_SECRET)
      ? null
      : Buffer.byteLength(production.AUTH_RATE_LIMIT_KEY_SECRET?.trim() ?? "", "utf8") >= 32,
    rateLimitKeysDifferent: differs(preview.AUTH_RATE_LIMIT_KEY_SECRET, production.AUTH_RATE_LIMIT_KEY_SECRET),
    previewBlobTokenInPull: isPresent(preview.BLOB_READ_WRITE_TOKEN),
    productionBlobTokenInPull: isPresent(production.BLOB_READ_WRITE_TOKEN),
    previewBlobTokenReadable: isPresent(preview.BLOB_READ_WRITE_TOKEN) && !isUnreadableSecret(preview.BLOB_READ_WRITE_TOKEN),
    productionBlobTokenReadable: isPresent(production.BLOB_READ_WRITE_TOKEN) && !isUnreadableSecret(production.BLOB_READ_WRITE_TOKEN),
    blobStoreIdsDifferent: differs(preview.BLOB_STORE_ID, production.BLOB_STORE_ID),
    blobTokensDifferent: differs(preview.BLOB_READ_WRITE_TOKEN, production.BLOB_READ_WRITE_TOKEN),
    previewJwtAccessSecretInPull: isPresent(preview.JWT_ACCESS_SECRET),
    productionJwtAccessSecretInPull: isPresent(production.JWT_ACCESS_SECRET),
    previewJwtRefreshSecretInPull: isPresent(preview.JWT_REFRESH_SECRET),
    productionJwtRefreshSecretInPull: isPresent(production.JWT_REFRESH_SECRET),
    previewJwtAccessSecretReadable: isPresent(preview.JWT_ACCESS_SECRET) && !isUnreadableSecret(preview.JWT_ACCESS_SECRET),
    productionJwtAccessSecretReadable: isPresent(production.JWT_ACCESS_SECRET) && !isUnreadableSecret(production.JWT_ACCESS_SECRET),
    previewJwtRefreshSecretReadable: isPresent(preview.JWT_REFRESH_SECRET) && !isUnreadableSecret(preview.JWT_REFRESH_SECRET),
    productionJwtRefreshSecretReadable: isPresent(production.JWT_REFRESH_SECRET) && !isUnreadableSecret(production.JWT_REFRESH_SECRET),
    jwtAccessSecretsDifferent: differs(preview.JWT_ACCESS_SECRET, production.JWT_ACCESS_SECRET),
    jwtRefreshSecretsDifferent: differs(preview.JWT_REFRESH_SECRET, production.JWT_REFRESH_SECRET),
  };
}
