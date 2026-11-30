# ADM Version 1 security release sign-off

**Evidence review date:** 2026-11-30 (Asia/Karachi)
**Repository / branch / PR:** `Anwar0904/adm-platform` / `security/platform-hardening-review` / [#3](https://github.com/Anwar0904/adm-platform/pull/3)
**SEC-020 implementation commit:** `1b8f8ae39fca2c1ffe48872ad0a811ac60141199`
**Decision:** **NO-GO for merge or Production release**

No Production configuration or data was changed, no Redis state was reset, no Vercel credential was changed, and PR #3 was not merged. This record separates operator-reported live results, GitHub CI, automated source review, and checks that remain unverified.

## Current release gate update — 30 November 2026

| Gate | Current record | Status |
| --- | --- | --- |
| Latest pushed PR head | `dfe9b079c680c8518f3f01b735a4459c1285a72a` (`dfe9b07`); PR #3 is open, Draft, mergeable, and unmerged. GitHub reports no review submissions or requested reviewers. | VERIFIED, GitHub connector |
| CI / deployment status for latest head | GitHub Actions Quality gates run #36 (`46424818137`) completed successfully on `dfe9b07`; all four jobs passed: TypeScript/unit tests, ESLint, production build/public-route smoke, and dependency audit. The GitHub combined-status endpoint separately reports Vercel `failure` for [deployment `FyP4VF1aSFryBGRxR1j3JF6Qjvii`](https://vercel.com/anwar0904s-projects/adm-platform/FyP4VF1aSFryBGRxR1j3JF6Qjvii). This conflicts with the release owner's report of five passing checks; resolve the Vercel failure before treating all required checks as green. | FOUR CI JOBS PASS; VERCEL FAILURE |
| Preview security checks | Release owner says the Preview checks are complete and must not be repeated. Previously recorded operator results remain as listed below. Exact results/artifacts for live foreign-Origin rejection, stale refresh replay, unauthorized-write persistence, and deployed Preview SHA are absent from this evidence set. | OPERATOR-REPORTED COMPLETION; specified items UNVERIFIED |
| Production MongoDB, Redis, Vercel credential, Blob and backup storage configuration | No new environment evidence was supplied. MongoDB Production target/least privilege, Redis resource and scope separation, Vercel credential invalidation/audit, Blob access/lifecycle, and backup storage identity/encryption remain unverified. The 30 November rollback baseline and reported separate-database restore remain documented in `DEPLOYMENT_OWNER_ATTESTATION.md`; neither is repeated here. | OPEN |
| Independent-review exception | Release owner states no human reviewer is available. Codex's review is automated and is not independent approval. Company policy permitting the exception has not been supplied or verified; no authorized security owner approval is recorded. | PENDING POLICY AND OWNER APPROVAL |

PR #3 must remain Draft and unmerged until these gates and the findings below are closed or explicitly dispositioned by an authorized owner.

## Evidence recorded

| Check | Evidence | Status |
| --- | --- | --- |
| PR and prior CI snapshot | Quality gates run #34 (`46268578269`) passed all four jobs on implementation/evidence commit `6344f12`; Vercel status was successful for that snapshot. This is historical and does not supersede the latest-head Vercel failure above. It does not attest the deployed Preview SHA or its configuration. | PASS, HISTORICAL CI / VERCEL SNAPSHOT |
| Previously completed Preview checks | Operator reports CI passing; Redis HTTP 429; restricted-user access; unauthorized role creation blocked; session revocation `REVOKED_COUNT=1`, `REMAINING_ACTIVE=0`; fresh staging login successful; and post-logout `/api/auth/me` plus `/api/auth/refresh` returned 401. No tokens or credentials were supplied. These results were not repeated. | OPERATOR-REPORTED PASS |
| Automated foreign-Origin CSRF | Local focused tests passed: auth route handlers for login, refresh, reset-password and verify-email reject cross-site POSTs before parsing; login rejects a Bearer-header bypass; same-origin policy tests reject cross-site cookie mutations, untrusted/malformed origins, spoofed Host and cross-site Fetch Metadata. | PASS, AUTOMATED |
| Automated refresh rotation/replay | Local auth service tests passed: a stale rotated token is rejected with 409 without revoking the active session; concurrent rotations yield one success and one 409; access-only renewal checks the session and does not rotate refresh tokens. | PASS, AUTOMATED, PARTIAL POSITIVE-PATH ASSERTION |
| Final route regression tests | Added route-level foreign-Origin tests for logout and change-password, and a positive refresh route test. They verify 403 before state mutation, successful refresh rotation, replacement cookie attributes, stale-token replay rejection, and continued validity of the replacement fixture. Tests use in-memory state and Next request cookie storage; no MongoDB connection is made. | PASS, AUTOMATED |
| Active-session access authentication | Source review confirms an access JWT must contain a valid session ID and matching user ID; MongoDB lookup requires `isRevoked: false` and unexpired `expiresAt` before loading the user. The focused service test rejects a revoked session before user lookup. This test mocks the repository; no new live MongoDB check was made. | PASS, SOURCE + MOCKED TEST |
| Server-side authorization before writes | Source review confirms protected API write handlers perform server-side `requirePermission`/`requireAuth` checks before invoking mutation services. Focused route tests passed for Users, Roles and Testimonials: insufficient permission returns 403 and mutation service calls stay at zero; user role assignment also requires `ROLE_UPDATE`. Tests use stubs and do not write MongoDB. | PASS, SOURCE + MOCKED ROUTE TESTS |
| Focused Codex source review and SEC-020 fix | The focused review found the Blob lifecycle gap. The fix in `1b8f8ae` checks for an existing MongoDB reference, deletes only the exact newly returned URL when unreferenced, emits a fixed sanitized event on cleanup failure, and preserves the persistence error. Four regression tests pass, including the valid-asset preservation case. This automated review is not independent approval and does not cover all 106 files as an independent reviewer. | AUTOMATED REVIEW; SEC-020 LOCALLY VERIFIED |
| Focused automated run | Seven existing/new test files ran with an invocation-only temporary Node `os.userInfo()` shim: 35 passed, 0 failed, 0 skipped. The shim was removed after the run. Plain Node 22 execution on this Windows host still fails before test discovery/assertions with `uv_os_get_passwd ENOMEM`. | PASS WITH LOCAL RUNNER WORKAROUND |
| Typecheck, lint, build | `npm.cmd run typecheck` passed; `npm.cmd run lint` exited 0 with 76 warnings and no errors; `npm.cmd run build` completed successfully. | PASS, LOCAL |

## Unverified checks and coverage gaps

- **Previously outstanding Preview evidence:** live foreign-Origin rejection, live refresh rotation followed by stale-token replay, and no persistence after an unauthorized write were explicitly unverified in the prior evidence. The release owner now says Preview checks are complete, but supplied no exact results/artifacts for these items. Do not repeat the Preview checks; retain UNVERIFIED status until the existing evidence is attached or referenced.
- **Runner:** the focused local pass required the temporary invocation shim. GitHub Actions run #36 on the exact PR head passed all four jobs; the separate Vercel status is failing. Preserve the CI evidence rather than treating plain local `npm test` as successful.
- **Production configuration:** MongoDB target/least privilege and Preview isolation, separate Redis resources/scopes and trusted proxy behavior, mail sender/domain/provider, deployed headers/CSP, Blob token/access/lifecycle, and production backup-storage identity and protection remain unverified. The previously reported single Upstash resource remains a blocker to claiming environment separation.
- **Vercel access revocation:** invalidation/rotation of the previously exposed credential and token-use audit are unverified. No evidence of invalidation was supplied.
- **Rollback:** the 30 November baseline records source commit `8b924ef`, deployment `EXgfrckrs`, an available earlier Production rollback, owner role, and operator-reported separate-database restore. An actual Production rollback test was not performed. Production database identity, backup-storage identity, named owner, monitoring/incident contact, and tested rollback procedure/observation window remain unverified.

## Production readiness blockers and release-owner checklist

Each item below needs evidence or a recorded owner decision before final approval:

1. **Attach existing Preview evidence:** do not repeat Preview checks. Supply sanitized references/results and the deployed Preview SHA for the previously outstanding live CSRF, stale-refresh replay, and unauthorized-write persistence items. Keep each UNVERIFIED until its actual result is documented.
2. **Complete owner operations:** provide masked evidence for Production MongoDB target/least privilege, isolated Redis resources and scopes, trusted proxy/runtime/headers, mail/DNS, Blob access/lifecycle, backup destination/protection, monitoring and incident contact. Confirm the exposed Vercel credential was invalidated/rotated and usage audited. The recorded rollback baseline and restore drill need not be repeated; confirm Production database and backup storage identity alignment and document rollback procedure/observation window.
3. **Disposition findings:** resolve or obtain authorized risk acceptance for remaining SEC-009 media index/image validation, SEC-014 Redis/proxy configuration, SEC-015 mail configuration, SEC-017 CSP/deployed headers, and SEC-020 deployed Blob access/lifecycle. Do not mark Production configuration findings resolved based on source fixes alone.
4. **Governance exception:** record the applicable policy that permits deferring independent review and obtain the authorized security owner's explicit approval. The owner's approval is not present; Codex review remains automated, not independent. Keep PR #3 in Draft.
5. **Final gate:** reconcile the owner's report of five passing checks with GitHub's Vercel failure status for `dfe9b07`, confirm all required checks are green for the latest pushed head, and record the authorized maintainer's explicit GO decision. Keep PR #3 unmerged until items 1-4 are closed.

The account session revocation, fresh login, and post-logout 401 results are recorded as operator-reported complete and are not required to be repeated unless the relevant code changes or evidence is disputed. No Preview tests were repeated for this update. No Production change, Redis reset, Vercel credential change, merge, owner risk acceptance, policy exception approval, or independent approval is recorded here.
