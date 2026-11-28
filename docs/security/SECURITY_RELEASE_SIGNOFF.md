# ADM Version 1 security release sign-off

**Evidence review date:** 2026-11-28 (Asia/Karachi)
**Repository / branch / PR:** `Anwar0904/adm-platform` / `security/platform-hardening-review` / [#3](https://github.com/Anwar0904/adm-platform/pull/3)
**PR head before this regression-test implementation:** `ac0d6b442e0dbd6b153649fd6a306262a36b007a`
**Decision:** **NO-GO for merge or Production release**

No Production configuration or data was changed, no Redis state was reset, and PR #3 was not merged. This record separates the operator-reported live results, local automated evidence, source review, and checks that remain unverified.

## Evidence recorded

| Check | Evidence | Status |
| --- | --- | --- |
| PR and prior CI | PR #3 is open, draft, mergeable, and not merged. GitHub Actions Quality gates run #29 (`46034023959`) passed for baseline head `ac0d6b4`; a fresh run is required for this regression-test commit after push. | BASELINE PASS |
| Previously completed Preview checks | Operator reports CI passing; Redis HTTP 429; restricted-user access; unauthorized role creation blocked; session revocation `REVOKED_COUNT=1`, `REMAINING_ACTIVE=0`; fresh staging login successful; and post-logout `/api/auth/me` plus `/api/auth/refresh` returned 401. No tokens or credentials were supplied. These results were not repeated. | OPERATOR-REPORTED PASS |
| Automated foreign-Origin CSRF | Local focused tests passed: auth route handlers for login, refresh, reset-password and verify-email reject cross-site POSTs before parsing; login rejects a Bearer-header bypass; same-origin policy tests reject cross-site cookie mutations, untrusted/malformed origins, spoofed Host and cross-site Fetch Metadata. | PASS, AUTOMATED |
| Automated refresh rotation/replay | Local auth service tests passed: a stale rotated token is rejected with 409 without revoking the active session; concurrent rotations yield one success and one 409; access-only renewal checks the session and does not rotate refresh tokens. | PASS, AUTOMATED, PARTIAL POSITIVE-PATH ASSERTION |
| Final route regression tests | Added route-level foreign-Origin tests for logout and change-password, and a positive refresh route test. They verify 403 before state mutation, successful refresh rotation, replacement cookie attributes, stale-token replay rejection, and continued validity of the replacement fixture. Tests use in-memory state and Next request cookie storage; no MongoDB connection is made. | PASS, AUTOMATED |
| Active-session access authentication | Source review confirms an access JWT must contain a valid session ID and matching user ID; MongoDB lookup requires `isRevoked: false` and unexpired `expiresAt` before loading the user. The focused service test rejects a revoked session before user lookup. This test mocks the repository; no new live MongoDB check was made. | PASS, SOURCE + MOCKED TEST |
| Server-side authorization before writes | Source review confirms protected API write handlers perform server-side `requirePermission`/`requireAuth` checks before invoking mutation services. Focused route tests passed for Users, Roles and Testimonials: insufficient permission returns 403 and mutation service calls stay at zero; user role assignment also requires `ROLE_UPDATE`. Tests use stubs and do not write MongoDB. | PASS, SOURCE + MOCKED ROUTE TESTS |
| Focused automated run | Seven existing/new test files ran with an invocation-only temporary Node `os.userInfo()` shim: 35 passed, 0 failed, 0 skipped. The shim was removed after the run. Plain Node 22 execution on this Windows host still fails before test discovery/assertions with `uv_os_get_passwd ENOMEM`. | PASS WITH LOCAL RUNNER WORKAROUND |
| Typecheck, lint, build | `npm.cmd run typecheck` passed; `npm.cmd run lint` exited 0 with 76 warnings and no errors; `npm.cmd run build` completed successfully. These are local checks before the requested push; fresh GitHub checks for the pushed commit remain to be confirmed. | PASS, LOCAL |

## Unverified checks and coverage gaps

- **Live CSRF:** no controlled foreign-Origin request reached the deployed Preview. Firefox blocked the required request-header setup and Vercel Deployment Protection prevented the test path. Do not report a live CSRF pass.
- **Live refresh replay:** no disposable Preview session was used to rotate once and replay the old refresh cookie. The automated suite now covers a successful route rotation, replacement-cookie attributes, stale replay rejection, and continued validity of the in-memory replacement fixture; live deployed behavior remains unverified.
- **Live write persistence:** no sanitized before/after Preview record snapshot was captured. Automated handler tests prove denied requests do not call the mutation services; they do not prove a deployed database remained unchanged.
- **Runner:** the focused local pass required the temporary invocation shim. The CI run for the exact PR head passed; preserve that CI evidence rather than treating plain local `npm test` as successful.

## Production readiness blockers and final independent-review checklist

Each item below needs evidence or a recorded owner decision before final approval:

1. **Complete the remaining safe Preview checks:** use an approved disposable session and a deployment path that permits a foreign-Origin request; verify one refresh succeeds and the prior token replay is rejected; capture sanitized before/after state for an unauthorized write. Record status codes, deployment SHA and timestamp only. If Vercel Protection remains in the way, provide an authorized staging/test path or a bounded approved bypass; do not expose bypass tokens.
2. **Obtain deployment-owner evidence:** complete [DEPLOYMENT_OWNER_ATTESTATION.md](DEPLOYMENT_OWNER_ATTESTATION.md) with masked comparisons for Preview/Production MongoDB and Redis isolation, secret scopes, Node/runtime settings, trusted proxy IP behavior, cookies/headers, Blob/media controls, backups, monitoring, and rollback ownership. No secret values belong in the document.
3. **Disposition open implementation/configuration findings:** security owner records evidence or explicit accepted risk for the remaining media index/image handling and Blob lifecycle controls, deployed CSP/header plan, and production rate-limit resource/trusted-proxy configuration. Do not represent source controls as deployed verification.
4. **Resolve PR governance:** maintainer decides whether the mixed PR scope is acceptable or authorizes separation; keep PR #3 in Draft as requested; obtain an eligible independent review of the final head. Codex must not self-approve.
5. **Final gate:** confirm required checks are green for the pushed head and maintainer records the release decision. Keep PR #3 unmerged until items 1-4 are closed.

The account session revocation, fresh login, and post-logout 401 results are recorded as operator-reported complete and are not required to be repeated unless the relevant code changes or evidence is disputed. No Production change, Redis reset, merge, or independent approval is recorded here.
