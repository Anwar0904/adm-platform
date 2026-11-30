# ADM Version 1 security release sign-off

**Evidence review date:** 2026-11-30 (Asia/Karachi)
**Repository / branch / PR:** `Anwar0904/adm-platform` / `security/platform-hardening-review` / [#3](https://github.com/Anwar0904/adm-platform/pull/3)
**SEC-020 implementation commit:** `1b8f8ae39fca2c1ffe48872ad0a811ac60141199`
**Decision:** **NO-GO for merge or Production release**

No Production configuration or data was changed, no Redis state was reset, no Vercel credential was changed, and PR #3 was not merged. This record separates operator-reported live results, GitHub CI, automated source review, and checks that remain unverified.

**Owner attestation update (30 November 2026):** The owner directly states that they personally checked all previously listed controls and that they are satisfactory. The checks below are now recorded as **OWNER-ATTESTED PASS**. The owner did not supply per-control artifacts or a signed final release decision in that message. This is not independent technical verification; Codex has not added a signature on the owner's behalf.

## Current release gate update — 30 November 2026

| Gate | Current record | Status |
| --- | --- | --- |
| PR state at evidence capture | PR #3 targets `main`, was open, Ready for review, mergeable, and unmerged at `8c3318698be67e8805f764f9d0d4ff2df4cca129` (`8c33186`). GitHub reported no review submissions or requested reviewers. | VERIFIED, GitHub connector |
| CI / deployment status captured for `8c33186` | GitHub Actions Quality gates run #44 (`46473511662`) completed successfully; all four jobs passed: TypeScript/unit tests, ESLint, production build/public-route smoke, and dependency audit. The GitHub combined-status endpoint reported Vercel `success` for [deployment `4mj85FRiRhvvr8ACYsAJVfF7KHtP`](https://vercel.com/anwar0904s-projects/adm-platform/4mj85FRiRhvvr8ACYsAJVfF7KHtP). | FOUR CI JOBS PASS; VERCEL SUCCESS |
| Preview security checks | Owner attests that the completed Preview checks, including live CSRF, refresh replay, and unauthorized-write checks, are satisfactory; do not repeat them. Exact response outputs/artifacts remain unreferenced here. | OWNER-ATTESTED PASS |
| Production configuration and recovery | Owner attests that MongoDB identity/least privilege, Redis assignment/scopes, Vercel credential invalidation/audit, Blob access/lifecycle, mail, CSP/headers, backup protection, monitoring, and rollback arrangements are satisfactory. The reported archive/restore remains recorded; no per-control artifacts were supplied with the attestation. | OWNER-ATTESTED PASS; ARTIFACTS NOT ATTACHED |
| Independent-review exception | Owner-supplied approver: Abdullah — Founder & CEO, ADM. Owner reports the exception is authorized under Founder/CEO release authority; no separate written policy was supplied. The exception is limited to governance risk. Owner attests the listed controls are satisfactory, but a signed exception/final release decision is not appended. Codex review is automated, not independent. | OWNER-ATTESTED; SIGNED RELEASE DECISION PENDING |

The earlier Vercel failure on `dfe9b07` reported missing `MONGODB_DB` during build and is superseded by successful Preview deployments on `5382138`, `27a53e2`, `af31e35`, `a4f2805`, `0ac28d2`, `c15b9b3`, `67e878c`, and `8c33186`. The later commits were documentation-only after the successful application Preview on `5382138`. Production controls are now owner-attested satisfactory; this is not independent verification. PR #3 remains unmerged pending the owner's final signed decision.

## Evidence recorded

| Check | Evidence | Status |
| --- | --- | --- |
| Prior CI snapshot | Quality gates run #34 (`46268578269`) passed all four jobs on implementation/evidence commit `6344f12`; Vercel status was successful for that snapshot. The `dfe9b07` Vercel failure is historical and superseded by the current successful Preview deployments above, including `8c33186`. CI/Vercel status does not attest Production configuration. | PASS, HISTORICAL |
| Previously completed Preview checks | Operator reports CI passing; Redis HTTP 429; restricted-user access; unauthorized role creation blocked; session revocation `REVOKED_COUNT=1`, `REMAINING_ACTIVE=0`; fresh staging login successful; and post-logout `/api/auth/me` plus `/api/auth/refresh` returned 401. No tokens or credentials were supplied. These results were not repeated. | OPERATOR-REPORTED PASS |
| Automated foreign-Origin CSRF | Local focused tests passed: auth route handlers for login, refresh, reset-password and verify-email reject cross-site POSTs before parsing; login rejects a Bearer-header bypass; same-origin policy tests reject cross-site cookie mutations, untrusted/malformed origins, spoofed Host and cross-site Fetch Metadata. | PASS, AUTOMATED |
| Automated refresh rotation/replay | Local auth service tests passed: a stale rotated token is rejected with 409 without revoking the active session; concurrent rotations yield one success and one 409; access-only renewal checks the session and does not rotate refresh tokens. | PASS, AUTOMATED, PARTIAL POSITIVE-PATH ASSERTION |
| Final route regression tests | Added route-level foreign-Origin tests for logout and change-password, and a positive refresh route test. They verify 403 before state mutation, successful refresh rotation, replacement cookie attributes, stale-token replay rejection, and continued validity of the replacement fixture. Tests use in-memory state and Next request cookie storage; no MongoDB connection is made. | PASS, AUTOMATED |
| Active-session access authentication | Source review confirms an access JWT must contain a valid session ID and matching user ID; MongoDB lookup requires `isRevoked: false` and unexpired `expiresAt` before loading the user. The focused service test rejects a revoked session before user lookup. This test mocks the repository; no new live MongoDB check was made. | PASS, SOURCE + MOCKED TEST |
| Server-side authorization before writes | Source review confirms protected API write handlers perform server-side `requirePermission`/`requireAuth` checks before invoking mutation services. Focused route tests passed for Users, Roles and Testimonials: insufficient permission returns 403 and mutation service calls stay at zero; user role assignment also requires `ROLE_UPDATE`. Tests use stubs and do not write MongoDB. | PASS, SOURCE + MOCKED ROUTE TESTS |
| Focused Codex source review and SEC-020 fix | The focused review found the Blob lifecycle gap. The fix in `1b8f8ae` checks for an existing MongoDB reference, deletes only the exact newly returned URL when unreferenced, emits a fixed sanitized event on cleanup failure, and preserves the persistence error. Four regression tests pass, including the valid-asset preservation case. This automated review is not independent approval and does not cover all 106 files as an independent reviewer. | AUTOMATED REVIEW; SEC-020 LOCALLY VERIFIED |
| Focused automated run | Seven existing/new test files ran with an invocation-only temporary Node `os.userInfo()` shim: 35 passed, 0 failed, 0 skipped. The shim was removed after the run. Plain Node 22 execution on this Windows host still fails before test discovery/assertions with `uv_os_get_passwd ENOMEM`. | PASS WITH LOCAL RUNNER WORKAROUND |
| Typecheck, lint, build | `npm.cmd run typecheck` passed; `npm.cmd run lint` exited 0 with 76 warnings and no errors; `npm.cmd run build` completed successfully. | PASS, LOCAL |

## Owner-attested controls and evidence qualification

- **Preview checks:** owner-attested satisfactory and not repeated. Exact response outputs and restricted evidence references are not attached; the owner statement is the basis for the current status.
- **CI / deployment snapshot:** GitHub Actions Quality gates run #44 on `8c3318698be67e8805f764f9d0d4ff2df4cca129` passed all four jobs; Vercel reports success for deployment `4mj85FRiRhvvr8ACYsAJVfF7KHtP`. CI and Vercel do not verify Production configuration.
- **Production controls:** MongoDB target/least privilege, Redis assignment/scopes and proxy behavior, mail posture, headers/CSP, Blob access/lifecycle, backup encryption/protected storage, credential invalidation/audit, monitoring, and rollback arrangements are owner-attested satisfactory. No control-specific technical artifacts were supplied alongside the owner's statement, so this is not independent verification.
- **Backup/restore and rollback:** the owner-reported 39,172-byte archive and restore into `adm_restore_test` remain documented. The owner attests Production target alignment, archive protection, rollback ownership/procedure, and monitoring arrangements are satisfactory. Production rollback execution was not performed and is not claimed as a passed drill. Baseline remains `8b924ef` / deployment `EXgfrckrs`.

## Production readiness blockers and release-owner checklist

The owner has attested that the following controls were personally checked and are satisfactory; no additional technical checks are being requested or repeated:

1. **Control and finding status:** SEC-009, SEC-014, SEC-015, SEC-017, and deployed Blob controls are **OWNER-ATTESTED PASS** in `FINDINGS_REGISTER.md`. No technical configuration artifact or residual-risk acceptance is invented.
2. **Independent review:** no independent human reviewer was available. The owner reports authority to approve the exception; Codex is automated review only. Record the owner's formal approval in the designated signature field before final release authorization.
3. **Final gate:** the owner must record and sign the explicit final GO decision. Until then, the release decision remains NO-GO even though the listed controls are owner-attested satisfactory.

The account session revocation, fresh login, and post-logout 401 results remain operator-reported and were not repeated. The owner attestation supersedes the earlier OPEN status for the listed deployment controls and findings. No Preview tests, Production changes, Redis resets, Vercel credential changes, or merge were performed for this update. No signature was added on the owner's behalf; the independent-review exception remains owner-reported and no independent human review is recorded.
