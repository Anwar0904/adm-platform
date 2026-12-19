import { defineConfig, devices } from "@playwright/test";
import { tmpdir } from "node:os";
import { join } from "node:path";

export default defineConfig({
  testDir: "./tests/browser",
  fullyParallel: false,
  retries: 0,
  reporter: process.env.CI ? "github" : "list",
  outputDir: process.env.ADM_UX_ARTIFACTS_DIR ?? join(tmpdir(), "adm-ux-playwright-results"),
  use: {
    baseURL: "http://localhost:3102",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    ...devices["Desktop Chrome"],
    launchOptions: process.env.CI ? undefined : { channel: "msedge" },
  },
  webServer: {
    command: "node scripts/testing/start-isolated-next.mjs",
    url: "http://localhost:3102",
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
    stdout: "pipe",
    stderr: "pipe",
  },
});
