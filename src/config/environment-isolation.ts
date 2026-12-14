type EnvironmentValues = Readonly<Record<string, string | undefined>>;

function differs(previewValue: string | undefined, productionValue: string | undefined): boolean | null {
  if (!previewValue?.trim() || !productionValue?.trim()) return null;
  return previewValue.trim() !== productionValue.trim();
}

export function compareDeploymentEnvironmentIsolation(
  preview: EnvironmentValues,
  production: EnvironmentValues,
) {
  const previewRateLimitKey = preview.AUTH_RATE_LIMIT_KEY_SECRET?.trim();

  return {
    previewMongoUriPresent: Boolean(preview.MONGODB_URI?.trim()),
    productionMongoUriPresent: Boolean(production.MONGODB_URI?.trim()),
    mongoUrisDifferent: differs(preview.MONGODB_URI, production.MONGODB_URI),
    previewMongoDbPresent: Boolean(preview.MONGODB_DB?.trim()),
    productionMongoDbPresent: Boolean(production.MONGODB_DB?.trim()),
    mongoDatabaseNamesDifferent: differs(preview.MONGODB_DB, production.MONGODB_DB),
    redisUrlsDifferent: differs(preview.UPSTASH_REDIS_REST_URL, production.UPSTASH_REDIS_REST_URL),
    redisTokensDifferent: differs(preview.UPSTASH_REDIS_REST_TOKEN, production.UPSTASH_REDIS_REST_TOKEN),
    previewRateLimitKeyPresent: Boolean(previewRateLimitKey),
    previewRateLimitKeyAtLeast32Bytes: Buffer.byteLength(previewRateLimitKey ?? "", "utf8") >= 32,
    rateLimitKeysDifferent: differs(preview.AUTH_RATE_LIMIT_KEY_SECRET, production.AUTH_RATE_LIMIT_KEY_SECRET),
    blobStoreIdsDifferent: differs(preview.BLOB_STORE_ID, production.BLOB_STORE_ID),
    blobTokensDifferent: differs(preview.BLOB_READ_WRITE_TOKEN, production.BLOB_READ_WRITE_TOKEN),
    jwtAccessSecretsDifferent: differs(preview.JWT_ACCESS_SECRET, production.JWT_ACCESS_SECRET),
    jwtRefreshSecretsDifferent: differs(preview.JWT_REFRESH_SECRET, production.JWT_REFRESH_SECRET),
  };
}
