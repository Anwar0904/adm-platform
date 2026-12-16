import { readFile } from "node:fs/promises";
import dotenv from "dotenv";

import { compareDeploymentEnvironmentIsolation } from "../src/config/environment-isolation.ts";

const [previewPath, productionPath] = process.argv.slice(2);
if (!previewPath || !productionPath) {
  console.error("Usage: node --import=tsx scripts/compare-deployment-envs.mjs <preview-env-file> <production-env-file>");
  process.exitCode = 2;
} else {
  try {
    const [previewText, productionText] = await Promise.all([
      readFile(previewPath, "utf8"),
      readFile(productionPath, "utf8"),
    ]);
    const report = compareDeploymentEnvironmentIsolation(
      dotenv.parse(previewText),
      dotenv.parse(productionText),
    );
    console.log(JSON.stringify(report, null, 2));
  } catch {
    console.error("Unable to compare environment files; no environment values were displayed.");
    process.exitCode = 1;
  }
}
