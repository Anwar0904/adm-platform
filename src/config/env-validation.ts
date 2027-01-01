import { isIP } from "node:net";

type EnvironmentValues = Readonly<Record<string, string | undefined>>;

function getValue(values: EnvironmentValues, key: string) {
  return values[key]?.trim() ?? "";
}

function getMongoHosts(value: string): string[] | null {
  const match = /^mongodb(?:\+srv)?:\/\/(.+)$/i.exec(value);
  if (!match) return null;

  const authority = match[1].split(/[/?#]/, 1)[0];
  if (!authority) return null;

  const hosts = authority.slice(authority.lastIndexOf("@") + 1).split(",");
  if (hosts.some((host) => !host.trim())) return null;

  return hosts.map((hostPort) => {
    const host = hostPort.trim();
    if (host.startsWith("[")) {
      const closingBracket = host.indexOf("]");
      return closingBracket > 0 ? host.slice(1, closingBracket).toLowerCase() : "";
    }
    return host.split(":", 1)[0].toLowerCase();
  });
}

function isLoopbackHost(host: string) {
  return host === "localhost" ||
    host.endsWith(".localhost") ||
    (isIP(host) === 4 && host.startsWith("127.")) ||
    (isIP(host) === 6 && host === "::1");
}

function isSecureRedisRestUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" &&
      !url.username &&
      !url.password &&
      !url.search &&
      !url.hash &&
      (url.pathname === "" || url.pathname === "/");
  } catch {
    return false;
  }
}

function isSecureApplicationUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" &&
      !url.username &&
      !url.password &&
      !url.search &&
      !url.hash;
  } catch {
    return false;
  }
}

/**
 * Validate values needed by production-mode ADM deployments, including Vercel
 * Preview builds. Error strings contain variable names and requirements only.
 */
export function validateDeploymentEnvironment(values: EnvironmentValues): string[] {
  const issues: string[] = [];
  const required = [
    "MONGODB_URI",
    "MONGODB_DB",
    "JWT_ACCESS_SECRET",
    "JWT_REFRESH_SECRET",
    "UPSTASH_REDIS_REST_URL",
    "UPSTASH_REDIS_REST_TOKEN",
    "AUTH_RATE_LIMIT_KEY_SECRET",
    "BLOB_READ_WRITE_TOKEN",
  ];

  for (const key of required) {
    if (!getValue(values, key)) issues.push(`${key} is required for Preview and Production deployments.`);
  }

  const mongoUri = getValue(values, "MONGODB_URI");
  const mongoHosts = mongoUri ? getMongoHosts(mongoUri) : null;
  const isolatedLighthouseFixtures = values.ADM_LIGHTHOUSE_FIXTURES === "1" &&
    getValue(values, "MONGODB_DB") === "adm-lighthouse-fixtures" &&
    getValue(values, "NODE_ENV") === "production" &&
    !getValue(values, "VERCEL") &&
    !getValue(values, "VERCEL_ENV");
  if (mongoUri && !mongoHosts) {
    issues.push("MONGODB_URI must use a valid mongodb:// or mongodb+srv:// connection string.");
  } else if (mongoHosts?.some(isLoopbackHost) && !isolatedLighthouseFixtures) {
    issues.push("MONGODB_URI must not use a loopback MongoDB host in Preview or Production.");
  }

  const jwtDefaults = {
    JWT_ACCESS_SECRET: "dev-access-secret-change-me",
    JWT_REFRESH_SECRET: "dev-refresh-secret-change-me",
  } as const;
  for (const key of Object.keys(jwtDefaults) as Array<keyof typeof jwtDefaults>) {
    const value = getValue(values, key);
    if (value && value === jwtDefaults[key]) {
      issues.push(`${key} must not use the development default in Preview or Production.`);
    }
  }

  const redisUrl = getValue(values, "UPSTASH_REDIS_REST_URL");
  if (redisUrl && !isSecureRedisRestUrl(redisUrl)) {
    issues.push("UPSTASH_REDIS_REST_URL must be HTTPS without embedded credentials, query, fragment or custom path.");
  }

  const rateLimitKey = getValue(values, "AUTH_RATE_LIMIT_KEY_SECRET");
  if (rateLimitKey && Buffer.byteLength(rateLimitKey, "utf8") < 32) {
    issues.push("AUTH_RATE_LIMIT_KEY_SECRET must contain at least 32 UTF-8 bytes.");
  }

  const siteUrl = getValue(values, "NEXT_PUBLIC_SITE_URL");
  if (siteUrl && !isSecureApplicationUrl(siteUrl)) {
    issues.push("NEXT_PUBLIC_SITE_URL must be an HTTPS URL without credentials, query or fragment.");
  }

  if (values.VERCEL === "1" && !["preview", "production"].includes(getValue(values, "VERCEL_ENV"))) {
    issues.push("VERCEL_ENV must identify the Vercel Preview or Production deployment.");
  }

  return issues;
}

export function assertDeploymentEnvironment(values: EnvironmentValues) {
  const issues = validateDeploymentEnvironment(values);
  if (issues.length > 0) {
    throw new Error(`Invalid deployment environment: ${issues.join(" ")}`);
  }
}

export function resolveMongoDbName(
  configuredValue: string | undefined,
  nodeEnv: string | undefined,
) {
  const value = configuredValue?.trim();
  if (value) return value;
  if (nodeEnv === "production") {
    throw new Error("Missing required environment variable: MONGODB_DB");
  }
  return "adm-website";
}
