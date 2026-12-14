import { existsSync } from "node:fs";
import { config as loadDotenv } from "dotenv";

import { validateDeploymentEnvironment } from "../src/config/env-validation";

// Match Next.js production-file precedence while preserving Vercel/CI shell values.
for (const path of [".env.production.local", ".env.local", ".env.production", ".env"]) {
  if (existsSync(path)) loadDotenv({ path, override: false, quiet: true });
}

const issues = validateDeploymentEnvironment(process.env);
if (issues.length > 0) {
  console.error("Deployment environment validation failed:");
  for (const issue of issues) console.error(`- ${issue}`);
  process.exitCode = 1;
} else {
  console.log("Deployment environment validation passed; no values were logged.");
}
