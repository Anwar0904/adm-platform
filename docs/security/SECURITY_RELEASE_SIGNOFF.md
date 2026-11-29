# ADM Version 1 security release sign-off

**Evidence review date:** 2026-11-29 (Asia/Karachi)
**Repository / branch / PR:** `Anwar0904/adm-platform` / `security/platform-hardening-review` / [#3](https://github.com/Anwar0904/adm-platform/pull/3)
**SEC-020 implementation commit:** `1b8f8ae39fca2c1ffe48872ad0a811ac60141199`
**Decision:** **NO-GO for merge or Production release**

No Production configuration or data was changed, no Redis state was reset, no Vercel credential was changed, and PR #3 was not merged. This record separates operator-reported live results, GitHub CI, automated source review, and checks that remain unverified.

## Evidence recorded

| Check | Evidence | Status |
| --- | --- | --- |
| PR and CI baseline | At the last GitHub check, PR #3 was open, draft, mergeable, and unmerged at baseline head `533c15d`; no review submissions or requested reviewers were present. Quality gates run #33 (`46176557776`) passed that baseline's four jobs. SEC-020 implementation commit `1b8f8ae` passed local focused tests, typecheck, lint, and build. GitHub checks for the pushed implementation/doc updates must be confirmed separately. The previously observed Vercel status does not attest the deployed Preview SHA or its configuration. | BASELINE CI PASS; UPDATED-HEAD CHECKS PENDING |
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

- **Live CSRF:** no controlled foreign-Origin request reached the deployed Preview. The previously attempted Firefox path was blocked by browser header restrictions and Vercel Deployment Protection; no authorized test session/path was available to this task. Do not report a live CSRF pass.
- **Live refresh replay:** no disposable Preview session was used to rotate once and replay the old refresh cookie. The automated suite now covers a successful route rotation, replacement-cookie attributes, stale replay rejection, and continued validity of the in-memory replacement fixture; live deployed behavior remains unverified.
- **Live write persistence:** no sanitized before/after Preview record snapshot was captured. Automated handler tests prove denied requests do not call the mutation services; they do not prove a deployed database remained unchanged.
- **Runner:** the focused local pass required the temporary invocation shim. The CI run for the exact PR head passed; preserve that CI evidence rather than treating plain local `npm test` as successful.
- **Deployment-owner evidence:** Preview/Production MongoDB and Redis isolation, Vercel scopes/runtime/proxy behavior, mail configuration, deployed Blob access/lifecycle, backups, monitoring, and rollback were not attested in this task. The owner-reported single Upstash resource remains a blocker to claiming environment separation.
- **Vercel access revocation:** the requested access revocation/rotation and token-use audit are unverified. No Vercel credential was supplied or changed.
- **Rollback:** no last-known-good Production SHA, rollback owner, or tested rollback evidence was supplied.

## Production readiness blockers and release-owner checklist

Each item below needs evidence or a recorded owner decision before final approval:

1. **Complete the remaining safe Preview checks:** use an approved disposable session and path to verify foreign-Origin rejection and refresh/replay; capture sanitized before/after state for an unauthorized write. Record status codes, deployment SHA, and timestamp only.
2. **Complete owner operations:** attest MongoDB and Redis isolation, environment scopes, Node/runtime, trusted proxy behavior, mail, headers/CSP, Blob controls, and backup/monitoring. Revoke or rotate any exposed Vercel access and audit usage. Record the last-known-good Production SHA, rollback owner, and tested rollback path. No secrets belong in the document.
3. **Disposition findings:** resolve or explicitly accept remaining risks through the security owner for SEC-009, SEC-014, SEC-015, and SEC-017. SEC-020's application-code fix is locally verified; deployed Blob access/lifecycle remains an owner-attestation item.
4. **Governance exception:** independent review is deferred per maintainer instruction. Record whether policy allows this exception and the authorized security owner's rationale. Codex review must not be recorded as independent approval. Keep PR #3 in Draft.
5. **Final gate:** confirm required checks are green for the pushed head and record the maintainer's release decision. Keep PR #3 unmerged until items 1-4 are closed.

The account session revocation, fresh login, and post-logout 401 results are recorded as operator-reported complete and are not required to be repeated unless the relevant code changes or evidence is disputed. No Production change, Redis reset, Vercel credential change, merge, owner risk acceptance, or independent approval is recorded here.
