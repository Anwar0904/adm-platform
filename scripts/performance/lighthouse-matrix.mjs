import { spawnSync } from "node:child_process";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

const routes = ["/", "/services", "/industries", "/blogs", "/contact"];
const routeTextMinimums = new Map([
  ["/", 500],
  ["/services", 500],
  ["/industries", 300],
  ["/blogs", 500],
  ["/contact", 400],
]);
const fixtureMarkers = new Map([
  ["/", "adm lighthouse fixture service"],
  ["/services", "adm lighthouse fixture service"],
  ["/industries", "adm lighthouse fixture industry"],
  ["/blogs", "adm lighthouse fixture insight"],
]);
const fallbackVersion = "13.9.1";

function sumDetails(report, auditId, getValue) {
  const items = report.audits[auditId]?.details?.items ?? [];
  return items.reduce((sum, item) => sum + (getValue(item) ?? 0), 0);
}

function metric(report) {
  const audit = (id) => report.audits[id]?.numericValue ?? null;
  const imageAuditIds = ["uses-optimized-images", "modern-image-formats", "uses-responsive-images", "offscreen-images"];
  const imageItems = imageAuditIds.flatMap((id) => report.audits[id]?.details?.items ?? []);
  const imageWastedBytes = imageItems.reduce((sum, item) => sum + (item.wastedBytes ?? 0), 0);
  const threadItems = report.audits["mainthread-work-breakdown"]?.details?.items ?? [];
  const longTaskItems = report.audits["long-tasks"]?.details?.items ?? [];

  return {
    performance: report.categories.performance.score * 100,
    accessibility: report.categories.accessibility.score * 100,
    bestPractices: report.categories["best-practices"].score * 100,
    seo: report.categories.seo.score * 100,
    fcpMs: audit("first-contentful-paint"),
    lcpMs: audit("largest-contentful-paint"),
    tbtMs: audit("total-blocking-time"),
    cls: audit("cumulative-layout-shift"),
    speedIndexMs: audit("speed-index"),
    jsExecutionMs: audit("bootup-time"),
    mainThreadMs: threadItems.reduce((sum, item) => sum + (item.duration ?? 0), 0),
    jsTransferBytes: sumDetails(report, "network-requests", (item) =>
      String(item.resourceType).toLowerCase() === "script" ? item.transferSize : 0),
    unusedJsBytes: sumDetails(report, "unused-javascript", (item) => item.wastedBytes),
    renderBlockingCount: report.audits["render-blocking-resources"]?.details?.items?.length ?? 0,
    renderBlockingMs: sumDetails(report, "render-blocking-resources", (item) => item.wastedMs ?? item.estimatedWastedMs),
    renderBlockingBytes: sumDetails(report, "render-blocking-resources", (item) => item.wastedBytes),
    longTaskCount: longTaskItems.length,
    longTaskMs: longTaskItems.reduce((sum, item) => sum + (item.duration ?? item.durationMs ?? 0), 0),
    imageOpportunityCount: imageItems.length,
    imageWastedBytes,
  };
}

function median(values) {
  const sorted = values.filter(Number.isFinite).sort((a, b) => a - b);
  if (!sorted.length) return null;
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[middle - 1] + sorted[middle]) / 2 : sorted[middle];
}

function parseArguments(args) {
  const options = {
    baseUrl: process.env.ADM_LIGHTHOUSE_BASE_URL ?? "https://www.arazidigitalmedia.com",
    runs: 3,
    lighthouseVersion: "13.6.0",
    outDir: join(tmpdir(), "adm-024-lighthouse-reports"),
    extraHeadersFile: null,
  };

  for (const arg of args) {
    if (arg === "--help" || arg === "-h") return { help: true };
    const [key, value] = arg.split("=", 2);
    if (key === "--base-url" && value) options.baseUrl = value;
    else if (key === "--runs" && value) options.runs = Number(value);
    else if (key === "--lighthouse-version" && value) options.lighthouseVersion = value;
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
  if (!/^\d+\.\d+\.\d+$/.test(options.lighthouseVersion)) {
    throw new Error("--lighthouse-version must be a pinned semantic version.");
  }
  return { ...options, baseUrl: base.origin };
}

const help = `Usage: npm run performance:audit -- [options]

Runs sequential Lighthouse mobile and desktop audits for /, /services,
/industries, /blogs, and /contact. The first report is Contact mobile to
validate the pipeline. Each route/device gets three valid reports by default.

Options:
  --base-url=https://host       Preview or Production origin
  --runs=3                      1 to 5 sequential runs per route and device
  --lighthouse-version=13.6.0   Pinned CLI version (13.9.1 is cached here)
  --out-dir=PATH                Report directory (stable OS-temp default)
  --extra-headers-file=PATH     Owner-managed local JSON headers for Preview
  ADM_LIGHTHOUSE_CHROME_FLAGS   Optional flags for the isolated benchmark browser
  ADM_LIGHTHOUSE_REQUIRE_FIXTURES=1 rejects empty CMS fallback pages

The runner validates that each route is an ADM page before measuring. It
retries failed browser runs up to three times and reuses valid reports in
the output directory. Reports and auth header files stay local.
`;

function commandResult(binary, args) {
  const executable = process.platform === "win32" ? `${binary}.cmd` : binary;
  return spawnSync(executable, args, { encoding: "utf8", maxBuffer: 20 * 1024 * 1024 });
}

function resolveLighthouseVersion(preferred) {
  const args = ["--yes", "--offline", `--package=lighthouse@${preferred}`, "--", "lighthouse", "--version"];
  const result = commandResult("npx", args);
  if (result.status === 0) return { version: result.stdout.trim(), usedFallback: false };

  if (preferred !== fallbackVersion) {
    const cachedArgs = ["--yes", "--offline", `--package=lighthouse@${fallbackVersion}`, "--", "lighthouse", "--version"];
    const cached = commandResult("npx", cachedArgs);
    if (cached.status === 0) return { version: cached.stdout.trim(), usedFallback: true };
  }

  const detail = result.error?.message ?? result.stderr?.trim() ?? `exit ${result.status}`;
  throw new Error(`Lighthouse ${preferred} is not available from the local npm cache: ${detail}`);
}

function validatePageHtml({ route, responseUrl, status, html, baseUrl }) {
  const finalUrl = new URL(responseUrl);
  const title = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.replace(/\s+/g, " ").trim() ?? "";
  const mainHtml = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1] ?? "";
  const visibleText = mainHtml
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&(?:nbsp|amp|lt|gt|quot|#39);/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (status !== 200) throw new Error(`${route} returned HTTP ${status}.`);
  if (finalUrl.origin !== baseUrl) throw new Error(`${route} redirected away from the Preview origin.`);
  if (!title || /vercel|login|authentication required|deployment protection/i.test(title)) {
    throw new Error(`${route} did not render an ADM document title; refusing to measure a protection or error page.`);
  }
  if (!/Arazi|ADM/i.test(title)) throw new Error(`${route} title does not identify the ADM site.`);
  if (!/<h1\b/i.test(mainHtml)) throw new Error(`${route} has no main heading.`);
  if (visibleText.length < (routeTextMinimums.get(route) ?? 300)) {
    throw new Error(`${route} has only ${visibleText.length} characters of main content; refusing a sparse/fallback measurement.`);
  }
  const marker = fixtureMarkers.get(route);
  if (process.env.ADM_LIGHTHOUSE_REQUIRE_FIXTURES === "1" && marker && !visibleText.toLowerCase().includes(marker)) {
    throw new Error(`${route} did not render the expected isolated CMS fixture marker; refusing an empty fallback measurement.`);
  }

  return { route, status, title, mainTextCharacters: visibleText.length, finalPath: finalUrl.pathname };
}

async function loadHeaders(path) {
  if (!path) return {};
  const value = JSON.parse(await readFile(path, "utf8"));
  if (!value || typeof value !== "object" || Array.isArray(value) ||
      Object.values(value).some((header) => typeof header !== "string")) {
    throw new Error("The extra headers file must contain a JSON object with string values.");
  }
  return value;
}

async function preflight(options, headers) {
  const results = [];
  for (const route of routes) {
    const url = new URL(route, options.baseUrl);
    const response = await fetch(url, { headers, redirect: "follow", signal: AbortSignal.timeout(20_000) });
    const html = await response.text();
    results.push(validatePageHtml({ route, responseUrl: response.url, status: response.status, html, baseUrl: options.baseUrl }));
  }
  await writeFile(join(options.outDir, "preflight.json"), `${JSON.stringify(results, null, 2)}\n`);
  return results;
}

function reportMatches(report, url, origin) {
  if (!report || !report.categories?.performance || report.requestedUrl !== url) return false;
  try {
    return new URL(report.finalDisplayedUrl).origin === origin;
  } catch {
    return false;
  }
}

async function readValidReport(path, url, origin) {
  try {
    const report = JSON.parse(await readFile(path, "utf8"));
    return reportMatches(report, url, origin) ? report : null;
  } catch {
    return null;
  }
}

async function runMeasurement({ options, lighthouseVersion, route, device, run }) {
  const url = new URL(route, options.baseUrl).href;
  const reportPath = join(options.outDir, `${route === "/" ? "home" : route.slice(1).replaceAll("/", "-")}-${device}-${run}.json`);
  const existing = await readValidReport(reportPath, url, options.baseUrl);
  if (existing) {
    process.stdout.write(`[resume] ${route} ${device} run ${run} already has a valid report.\n`);
    return { route, device, run, version: existing.lighthouseVersion, reportPath, metrics: metric(existing) };
  }

  const extraHeadersFile = options.extraHeadersFile;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    const attemptPath = `${reportPath}.attempt-${attempt}.json`;
    const flags = device === "desktop" ? ["--preset=desktop"] : ["--form-factor=mobile"];
    const args = [
      "--yes",
      "--offline",
      `--package=lighthouse@${lighthouseVersion}`,
      "--",
      "lighthouse",
      url,
      ...flags,
      "--output=json",
      `--output-path=${attemptPath}`,
      "--save-assets",
      "--quiet",
      ...(process.env.ADM_LIGHTHOUSE_CHROME_FLAGS ? [`--chrome-flags=${process.env.ADM_LIGHTHOUSE_CHROME_FLAGS}`] : []),
      ...(extraHeadersFile ? [`--extra-headers=${extraHeadersFile}`] : []),
    ];

    process.stdout.write(`[${route}] ${device} run ${run}/${options.runs}, attempt ${attempt}/3\n`);
    const result = commandResult("npx", args);
    if (result.status === 0) {
      const report = await readValidReport(attemptPath, url, options.baseUrl);
      if (report) {
        await writeFile(reportPath, `${JSON.stringify(report)}\n`);
        return { route, device, run, version: report.lighthouseVersion, reportPath, metrics: metric(report) };
      }
    }

    if (attempt === 3) {
      const detail = result.error?.message ?? result.stderr?.trim() ?? `exit ${result.status}`;
      throw new Error(`Lighthouse failed for ${url} (${device}, run ${run}) after 3 attempts: ${detail}`);
    }
  }
  throw new Error(`Lighthouse failed for ${url} (${device}, run ${run}).`);
}

try {
  const options = parseArguments(process.argv.slice(2));
  if (options.help) {
    process.stdout.write(help);
    process.exit(0);
  }

  await mkdir(options.outDir, { recursive: true });
  const headers = await loadHeaders(options.extraHeadersFile);
  const preflightResults = await preflight(options, headers);
  process.stdout.write(`Validated ADM page content for ${preflightResults.length} routes.\n`);

  const resolved = resolveLighthouseVersion(options.lighthouseVersion);
  process.stdout.write(`Using Lighthouse ${resolved.version}${resolved.usedFallback ? ` (fallback from ${options.lighthouseVersion})` : ""}.\n`);

  const tasks = [{ route: "/contact", device: "mobile", run: 1 }];
  for (const route of routes) {
    for (const device of ["mobile", "desktop"]) {
      for (let run = 1; run <= options.runs; run += 1) {
        if (route === "/contact" && device === "mobile" && run === 1) continue;
        tasks.push({ route, device, run });
      }
    }
  }

  const observations = [];
  for (const task of tasks) {
    observations.push(await runMeasurement({ options, lighthouseVersion: resolved.version, ...task }));
  }

  const results = [];
  for (const route of routes) {
    for (const device of ["mobile", "desktop"]) {
      const runs = observations.filter((item) => item.route === route && item.device === device);
      results.push({
        route,
        device,
        runs: runs.map(({ run, version, reportPath, metrics: values }) => ({ run, version, reportPath, ...values })),
        median: Object.fromEntries(Object.keys(runs[0].metrics).map((key) => [
          key,
          median(runs.map((item) => item.metrics[key])),
        ])),
      });
    }
  }

  const summaryPath = join(options.outDir, "summary.json");
  const output = {
    baseUrl: options.baseUrl,
    lighthouseVersion: resolved.version,
    runsPerRouteAndDevice: options.runs,
    preflight: preflightResults,
    results,
  };
  await writeFile(summaryPath, `${JSON.stringify(output, null, 2)}\n`);
  process.stdout.write(`Completed ${observations.length} valid Lighthouse reports.\n`);
  process.stdout.write(`Summary: ${summaryPath}\nReports: ${options.outDir}\n`);
} catch (error) {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 1;
}
