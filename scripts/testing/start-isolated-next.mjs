import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const windows = process.platform === "win32";
const inherited = process.env;
const startProduction = inherited.ADM_ISOLATED_NEXT_MODE === "start";
const distDir = inherited.ADM_NEXT_DIST_DIR;
const port = startProduction ? "3103" : "3102";
const allowedSystemVariables = windows
  ? ["SystemRoot", "WINDIR", "TEMP", "TMP", "PATH", "PATHEXT", "COMSPEC", "USERPROFILE", "APPDATA", "LOCALAPPDATA"]
  : ["PATH", "HOME", "TMPDIR", "LANG"];
const env = Object.fromEntries(
  allowedSystemVariables.flatMap((key) => inherited[key] ? [[key, inherited[key]]] : []),
);

Object.assign(env, {
  NODE_ENV: startProduction ? "production" : "development",
  NEXT_TELEMETRY_DISABLED: "1",
  NEXT_PUBLIC_SITE_URL: startProduction ? "https://www.arazidigitalmedia.com" : "https://adm-responsive-test.invalid",
  MONGODB_URI: startProduction
    ? "mongodb://192.0.2.1:27017/adm-ux-build?serverSelectionTimeoutMS=500"
    : "mongodb://127.0.0.1:27018/adm-ux-test?serverSelectionTimeoutMS=500",
  MONGODB_DB: startProduction ? "adm-ux-build" : "adm-ux-test",
  JWT_ACCESS_SECRET: "local-responsive-ux-access-secret-not-for-deployment",
  JWT_REFRESH_SECRET: "local-responsive-ux-refresh-secret-not-for-deployment",
  UPSTASH_REDIS_REST_URL: "https://redis-responsive-test.invalid",
  UPSTASH_REDIS_REST_TOKEN: "local-responsive-ux-token",
  AUTH_RATE_LIMIT_KEY_SECRET: "local-responsive-ux-key-secret-at-least-thirty-two-bytes",
  BLOB_READ_WRITE_TOKEN: "local-responsive-ux-blob-token",
  EMAIL_NOTIFICATIONS_ENABLED: "false",
  VERCEL_ENV: startProduction ? "" : "preview",
  PORT: port,
});

if (typeof distDir === "string" && /^\.next-[a-z0-9-]+$/.test(distDir)) {
  env.ADM_NEXT_DIST_DIR = distDir;
}

const nextBin = fileURLToPath(new URL("../../node_modules/next/dist/bin/next", import.meta.url));
const child = spawn(process.execPath, [
  nextBin,
  startProduction ? "start" : "dev",
  "--hostname",
  startProduction ? "127.0.0.1" : "localhost",
  "--port",
  port,
], {
  cwd: fileURLToPath(new URL("../../", import.meta.url)),
  env,
  stdio: "inherit",
});

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => child.kill(signal));
}

child.on("exit", (code, signal) => {
  process.exitCode = code ?? (signal ? 1 : 0);
});
