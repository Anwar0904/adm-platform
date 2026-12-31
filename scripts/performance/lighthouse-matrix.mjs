import { spawnSync } from "node:child_process";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

const routes = ["/", "/services", "/industries", "/blogs", "/contact"];
const metrics = [
  ["performance", (report) => report.categories.performance.score * 100],
  ["accessibility", (report) => report.categories.accessibility.score * 100],
  ["bestPractices", (report) => report.categories["best-practices"].score * 100],
  ["seo", (report) => report.categories.seo.score * 100],
  ["fcpMs", (report) => report.audits["first-contentful-paint"].numericValue],
  ["lcpMs", (report) => report.audits["largest-contentful-paint"].numericValue],
  ["tbtMs", (report) => report.audits["total-blocking-time"].numericValue],
  ["cls", (report) => report.audits["cumulative-layout-shift"].numericValue],
  ["speedIndexMs", (report) => report.audits["speed-index"].numericValue],
  ["scriptTransferBytes", (report) => {
    const requests = report.audits["network-requests"].details.items;
    return requests
      .filter((item) => String(item.resourceType).toLowerCase() === "script")
      .reduce((sum, item) => sum + (item.transferSize ?? 0), 0);
  }],
];

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[middle - 1] + sorted[middle]) / 2
    : sorted[middle];
}

function parseArguments(args) {
  const options = {
    baseUrl: process.env.ADM_LIGHTHOUSE_BASE_URL ?? "https://www.arazidigitalmedia.com",
    runs: 3,
    outDir: join(tmpdir(), `adm-lighthouse-${new Date().toISOString().replaceAll(":", "-")}`),
    extraHeadersFile: null,
  };

  for (const arg of args) {
    if (arg === "--help" || arg === "-h") return { help: true };
    const [key, value] = arg.split("=", 2);
    if (key === "--base-url" && value) options.baseUrl = value;
    else if (key === "--runs" && value) options.runs = Number(value);
    else if (key === "--out-dir" && value) options.outDir = value;
    else if (key === "--extra-headers-file" && value) options.extraHeadersFile = value;
    else throw new Error(`Unsupported argument: ${arg}`);
  }

  const base = new URL(options.baseUrl);
  if (base.protocol !== "https:" && base.hostname !== "localhost" && base.hostname !== "127.0.0.1") {
    throw new Error("The benchmark base URL must use HTTPS, localhost, or 127.0.0.1.");
  }
  if (!Number.isInteger(options.runs) || options.runs < 1 || options.runs > 5) {
    throw new Error("--runs must be an integer from 1 through 5.");
  }
  return { ...options, baseUrl: base.origin };
}

const help = `Usage: npm run performance:audit -- [options]

Runs Lighthouse 13.6.0 sequentially for the five priority routes,
three mobile and three desktop times per route. Full JSON reports and
median summaries are written outside the repository by default.

Options:
  --base-url=https://host   HTTPS site or localhost production server
  --runs=3                  1 to 5 sequential runs per route and device
  --out-dir=PATH            Report directory (defaults to OS temp)
  --extra-headers-file=PATH Local JSON headers file for protected Preview

The benchmark does not submit forms or modify site data. Protected
Preview runs can pass an owner-managed header file; keep that file and
generated reports local because they may contain session information.
`;

try {
  const options = parseArguments(process.argv.slice(2));
  if (options.help) {
    process.stdout.write(help);
    process.exit(0);
  }

  await mkdir(options.outDir, { recursive: true });
  const summaries = [];
  const npx = process.platform === "win32" ? "npx.cmd" : "npx";
  const extraHeadersFlag = options.extraHeadersFile
    ? `--extra-headers=${options.extraHeadersFile}`
    : null;

  if (options.extraHeadersFile) {
    const headerValues = JSON.parse(await readFile(options.extraHeadersFile, "utf8"));
    if (!headerValues || typeof headerValues !== "object" || Array.isArray(headerValues)) {
      throw new Error("The extra headers file must contain a JSON object.");
    }
  }

  for (const route of routes) {
    for (const device of ["mobile", "desktop"]) {
      const observations = [];
      const url = new URL(route, options.baseUrl).href;

      for (let run = 1; run <= options.runs; run += 1) {
        const reportPath = join(options.outDir, `${route === "/" ? "home" : route.slice(1).replaceAll("/", "-")}-${device}-${run}.json`);
        process.stdout.write(`[${route}] ${device} run ${run}/${options.runs}\n`);
        const deviceFlags = device === "desktop"
          ? ["--preset=desktop"]
          : ["--form-factor=mobile"];
        const result = spawnSync(npx, [
          "--yes",
          "lighthouse@13.6.0",
          url,
          ...deviceFlags,
          "--output=json",
          `--output-path=${reportPath}`,
          ...(extraHeadersFlag ? [extraHeadersFlag] : []),
          "--quiet",
        ], { encoding: "utf8", maxBuffer: 20 * 1024 * 1024 });

        if (result.error || result.status !== 0) {
          const detail = result.error?.message ?? result.stderr?.trim() ?? `exit ${result.status}`;
          throw new Error(`Lighthouse failed for ${url} (${device}, run ${run}): ${detail}`);
        }

        const report = JSON.parse(await readFile(reportPath, "utf8"));
        const observation = { route, device, run, lighthouseVersion: report.lighthouseVersion };
        for (const [name, readMetric] of metrics) observation[name] = readMetric(report);
        observations.push(observation);
      }

      summaries.push({
        route,
        device,
        runs: observations,
        median: Object.fromEntries(metrics.map(([name]) => [name, median(observations.map((run) => run[name]))])),
      });
    }
  }

  const output = { baseUrl: options.baseUrl, runsPerRouteAndDevice: options.runs, results: summaries };
  const summaryPath = join(options.outDir, "summary.json");
  await writeFile(summaryPath, `${JSON.stringify(output, null, 2)}\n`);
  process.stdout.write(`${JSON.stringify(output, null, 2)}\nReports: ${options.outDir}\nSummary: ${summaryPath}\n`);
} catch (error) {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 1;
}
