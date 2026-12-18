# ADM deployment environment configuration

Use separate credentials and resources for Development, the `fix/adm-003-media-quality` Preview, and Production. Vercel Preview variables for this release should be scoped to the implementation branch so another Preview branch cannot inherit them. Do not copy Production connection strings, Redis tokens, Blob tokens, JWT secrets, or rate-limit keys into Preview.

## Environment matrix

| Variable | Development | Preview (`fix/adm-003-media-quality`) | Production | Purpose |
| --- | --- | --- | --- | --- |
| `MONGODB_URI` | Optional local URI; code has a localhost development fallback | Required; dedicated Preview database user and URI | Required; restricted Production user and URI | MongoDB connection |
| `MONGODB_DB` | Optional; defaults to `adm-website` | Required; dedicated Preview database name | Required; Production database name, different from Preview | Database selected by Mongoose `dbName` |
| `JWT_ACCESS_SECRET` | Development fallback only | Required; unique Preview secret | Required; unique Production secret | Access-token signing |
| `JWT_REFRESH_SECRET` | Development fallback only | Required; unique Preview secret | Required; unique Production secret | Refresh-token signing |
| `UPSTASH_REDIS_REST_URL` | Optional only when both Redis variables are absent; app then uses in-memory development limits | Required; dedicated Preview Redis URL | Required; Production Redis URL | Distributed auth and public-inquiry limits |
| `UPSTASH_REDIS_REST_TOKEN` | Optional only with the URL absent | Required; Preview-only token | Required; Production-only token | Redis authentication |
| `AUTH_RATE_LIMIT_KEY_SECRET` | Development-only fallback is available | Required; unique, cryptographically random value of at least 32 UTF-8 bytes | Required; unique, cryptographically random value of at least 32 UTF-8 bytes | HMAC-derived rate-limit keys |
| `BLOB_READ_WRITE_TOKEN` | Not needed while local media storage is used | Required; token for the isolated Preview Blob store | Required; Production Blob token | CMS media uploads and deletions |
| `NEXT_PUBLIC_SITE_URL` | Optional; defaults to the Production site origin | Optional; keep it test-safe and do not use it as isolation evidence | Optional; set it to the public Production origin | Public application origin fallback; SEO canonicals, Open Graph and sitemaps use the verified `CANONICAL_SITE_URL` in code |
| `AUTH_EMAIL_PROVIDER`, `RESEND_API_KEY`, `AUTH_EMAIL_FROM`, `AUTH_EMAIL_BASE_URL` | Optional | Needed only for Preview password-reset and verification email flows; use a test-safe provider/configuration | Needed for Production email flows | Authentication email delivery |
| `EMAIL_NOTIFICATIONS_ENABLED`, `EMAIL_FROM`, `EMAIL_REPLY_TO`, `ADMIN_NOTIFICATION_EMAIL`, `EMAIL_PREVIEW_TEST_INBOX`, `CRON_SECRET`, `RESEND_WEBHOOK_SECRET` | Optional; notifications stay disabled unless explicitly enabled | Use a branch-scoped Preview test inbox; all Preview lead emails are redirected there | Owner-approved configuration only; keep sending disabled until sender, recipients and domain are approved | Lead notifications, safe Preview routing, scheduled retries, and optional verified delivery receipts; see [lead email setup](EMAIL_NOTIFICATIONS_SETUP.md) |
| `JWT_ACCESS_EXPIRES`, `BCRYPT_SALT_ROUNDS` | Optional; defaults are `24h` and `10` | Optional | Optional | Tuning values with safe code defaults |
| `AUTH_PUBLIC_SIGNUP_ENABLED`, `ADM_ALLOWED_ORIGINS`, `ADM_TRUSTED_CLIENT_IP_HEADER` | Optional | Optional, only when using the related behavior | Optional; Production trusts Vercel's `x-forwarded-for` header in code | Feature and origin controls |

`BLOB_STORE_ID` is a Vercel resource identifier and is not read by application code. Keep each environment's Blob token attached to its intended store. `VERCEL` and `VERCEL_ENV` are Vercel system variables; do not enter secret values for them. `VERCEL_ENV` must be exposed to the build so Preview noindex protection can be selected.

The application reads `MONGODB_URI`, `MONGODB_DB`, both JWT secrets, both Upstash values, the rate-limit key, and the Blob token in Preview and Production. The `prebuild` validation and server runtime validation check presence and safe format without printing values. They cannot determine whether two separately stored credentials point to the same service; use the comparison command below after each environment change.

Vercel Secret values may be represented by `[SENSITIVE]` in pulled files. The comparison reports these as in-pull but unreadable, with `null` for length or equality checks; `null` is not proof of isolation. `*InPull: true` and `*Readable: false` identifies a redacted value. `*InPull: false` means no value appeared in that pull; verify Vercel's environment and branch scope before calling it missing because the CLI can omit branch-specific or Secret entries. Confirm each unreadable variable's Preview/Production scope in Vercel and, when equality cannot be checked, replace it with an independently generated environment-specific secret.

## Vercel environment setup

1. In Vercel, open project `adm-platform` → **Settings** → **Environment Variables**.
2. Add the Preview database, Redis, JWT, rate-limit, and Blob values with **Preview** selected and the Git branch set to `fix/adm-003-media-quality`.
3. Confirm Preview `MONGODB_URI`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `AUTH_RATE_LIMIT_KEY_SECRET`, and `BLOB_READ_WRITE_TOKEN` are each populated for that branch. Do not select Production for these Preview values.
4. Keep Production variables scoped to **Production**. Generate unique Production JWT and rate-limit keys. Do not edit Production settings as part of this remediation without the owner's explicit approval.
5. Keep Vercel Authentication enabled for Preview. Grant the tester access through project/team Viewer access or approve a named user's deployment access request; do not disable protection or create a public bypass link. Revoke temporary access after testing.
6. Redeploy the Preview branch after the values are corrected. A failed prebuild is expected until required Preview configuration is valid.

## MongoDB Atlas isolation

1. In Atlas, create or select a database dedicated to ADM Preview. Do not use the Production database name.
2. Under **Security → Database Access**, create a separate application user for Preview. Grant only `readWrite` on the Preview database; do not grant `readWriteAnyDatabase`, `readAnyDatabase`, `dbAdminAnyDatabase`, or cluster administration.
3. Keep the Production app user limited to Production. Prefer a separate cluster for Preview where practical; a shared cluster is acceptable only when separate users and database-level roles enforce the boundary.
4. Under **Security → Network Access**, allow only the Vercel egress mechanism available for the account (static egress, private networking, or documented provider ranges). Do not use `0.0.0.0/0` as a convenience setting.
5. Generate the connection string for the Preview user. Ensure its database path names the Preview database, then set `MONGODB_URI` and the matching `MONGODB_DB` in the Vercel Preview environment for `fix/adm-003-media-quality`.
6. Verify the role is scoped to the Preview database in Atlas. After the Preview redeploy and authorized access, run the authenticated, non-mutating Preview `/api/test-db` check. Do not probe Production with writes.

## Upstash Redis isolation

1. Create a separate Upstash Redis database for Preview. Do not reuse or clone Production credentials into it.
2. Set its REST URL and token as branch-scoped Preview variables for `fix/adm-003-media-quality`. Keep the Production Upstash database and token scoped to Production.
3. Generate a unique 32-byte rate-limit key for Preview and a different key for Production. These keys must not be shared even if the Redis services are separate.
4. Re-pull the two environments into ignored temporary files and compare them without displaying values:

   ```powershell
   npx.cmd vercel env pull .env.adm-preview --environment preview --git-branch fix/adm-003-media-quality
   npx.cmd vercel env pull .env.adm-production --environment production
   node --import=tsx scripts/compare-deployment-envs.mjs .env.adm-preview .env.adm-production
   Remove-Item .env.adm-preview, .env.adm-production -Force
   ```

   The report contains booleans only. Require `mongoDatabaseNamesDifferent`, `redisUrlsDifferent`, `redisTokensDifferent`, `rateLimitKeysDifferent`, `blobStoreIdsDifferent`, `blobTokensDifferent`, `jwtAccessSecretsDifferent`, and `jwtRefreshSecretsDifferent` to be `true`. A `null` means equality or length could not be checked because a value is absent from that pull or redacted as a Secret; use the `*InPull` and `*Readable` fields to identify `[SENSITIVE]` placeholders. Do not treat a Secret placeholder as short or equal. MongoDB also requires the Atlas user/role restriction above; a different URI string alone does not prove database authorization is restricted.

5. The Redis integration test requires a third, dedicated non-Production test Redis. Set these variables only in the one-shot test process or an approved local ignored file: `AUTH_RATE_LIMIT_TEST_REDIS_URL`, `AUTH_RATE_LIMIT_TEST_REDIS_TOKEN`, `AUTH_RATE_LIMIT_TEST_REDIS_HOST_CONFIRM`, and `AUTH_RATE_LIMIT_TEST_REDIS_ISOLATED`. The last value must equal `I CONFIRM THIS IS A DEDICATED NON-PRODUCTION TEST REDIS INSTANCE`. The URL must be HTTPS on an approved `*.upstash.io` host with no embedded credentials, query, fragment, or custom path. Never use the Production Redis URL or token. The integration test performs concurrent counter writes and expiry checks.

## Rate-limit key generation and rotation

Generate a different key for each environment in a trusted local PowerShell session. The command below puts the 32-byte random key into the clipboard without echoing it to the terminal; paste it directly into the correct Vercel secret field, then clear the clipboard:

```powershell
$env:ADM_GENERATED_RATE_LIMIT_KEY = node -e "process.stdout.write(require('node:crypto').randomBytes(32).toString('base64url'))"
Set-Clipboard -Value $env:ADM_GENERATED_RATE_LIMIT_KEY
Remove-Item Env:ADM_GENERATED_RATE_LIMIT_KEY
```

Replacing the Production key changes the HMACs used for rate-limit counters. Existing counters are not deleted; new requests address different counter keys, so current lockouts/quotas effectively reset until old counters expire. JWT sessions and passwords are not changed. A valid key of at least 32 bytes allows auth throttling to operate; a missing or short key makes the limiter fail closed and auth routes return an unavailable response. The current Production key needs a separately approved incident change; this repository task does not rotate it.

## Authorized Preview access

Keep **Settings → Deployment Protection → Vercel Authentication** enabled for Preview. Add the tester to the project with the least access needed, or approve a named user's access request from Vercel's Deployment Protection access controls. Vercel Authentication is the supported protected-preview path; do not disable it or use an unapproved bypass. See [Vercel Authentication](https://vercel.com/docs/deployment-protection/methods-to-protect-deployments/vercel-authentication) and [sharing Preview deployments](https://vercel.com/docs/deployments/sharing-deployments).
