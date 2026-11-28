# Remediation and regression plan

## Implemented in this working tree

- Auth tokens are delivered by an explicit, fixed-host Resend adapter and are never returned in JSON. Mail links put the token in the URL fragment, and the client strips it before API submission.
- Reset and verification use hashed expiring values and atomic one-use MongoDB updates. Reset/change password revoke active sessions.
- Signup is disabled by default; generic anti-enumeration responses, allowlisted user DTO, and same-origin protection were added. Auth throttles now use an atomic Upstash Redis limiter in Production; non-Production local fallback is not a distributed control.
- Change password uses authenticated user identity; API error logs no longer serialize arbitrary exceptions.
- User create/update role assignment requires `ROLE_UPDATE` in addition to user create/update authorization.
- Reset completion has a per-token/IP limiter before password hashing, and Production now requires an explicit `MONGODB_DB` rather than silently selecting `adm-website`.
- Production DB test route is hidden; media uploads are byte-bounded before form parsing, disallow SVG, cap file count, check file signatures, and no longer alter DB indexes at request time.
- Media search is literal, bounded, and capped; obsolete XSS header removed.

## Current candidate verification (2026-11-28)

PR #3 remains open, draft and unmerged at `482632b91c870ea038e237009551908f029cc5b1`. All five check runs passed for this head, including Quality gates run #31 (`46174494198`). Earlier runs #29-30 and candidate `f390cd9` are historical evidence only.

Focused local security tests ran on Node 22.23.5 with an invocation-only temporary `os.userInfo()` shim after plain execution failed before assertions with `uv_os_get_passwd ENOMEM`. The shim was removed. Seven files passed 35 tests with 0 failures and 0 skips: foreign-Origin route and same-origin policy checks; auth session/refresh behavior; and Users, Roles and Testimonials permission handlers. The new logout/change-password CSRF tests and refresh-route rotation/replay/cookie test use isolated in-memory state and do not write MongoDB.

Source and focused tests confirm access-token requests require a matching, active, unexpired MongoDB session; stale refresh replay is rejected with 409; concurrent rotation has one winner; and denied user/role/testimonial handlers do not invoke their mutation services. Live CSRF, refresh replay, and unauthorized-write persistence remain unverified. The operator-reported Preview results and remaining release actions are in [SECURITY_RELEASE_SIGNOFF.md](SECURITY_RELEASE_SIGNOFF.md).

The logout CSRF test exposed that the error path cleared auth cookies for a rejected 403. The route now preserves cookies on 403; the regression test asserts no session mutation or cookie update. Full local typecheck passed; lint exited 0 with 76 warnings and no errors; production build passed. Fresh GitHub checks passed on the current head. The bounded Preview smoke harness was not run because its required exact environment-isolation attestation was not available. The maintainer reports one Upstash database; the planned resource separation is recorded in [DEPLOYMENT_OWNER_ATTESTATION.md](DEPLOYMENT_OWNER_ATTESTATION.md) and remains pending.

Earlier local worktree checks and CI runs below are retained as historical evidence; they do not replace the evidence for the current head.

## Historical checks from the initial implementation pass

| Check | Result |
| --- | --- |
| `npm.cmd run typecheck` | Passed after the auth UI and user-role changes. |
| Targeted ESLint over auth/security/media/error paths | 0 errors; one default-export style warning remains in `auth.service.ts`. |
| `npm.cmd ls --all --json` | Completed successfully; installed graph saved to `docs/cleanup/DEPENDENCY_GRAPH.json`. This is inventory, not an advisory audit. |
| `npm.cmd audit --omit=dev` | Could not reach `https://registry.npmjs.org/-/npm/v1/security/advisories/bulk`; no vulnerability result was obtained. |
| Test suite | Prior invocation under Node 26 failed before assertions because `os.userInfo()` returned `uv_os_get_passwd returned ENOMEM`; run under Node 22. |
| Production DB/seed/deployment | Not accessed or executed. |

## Required regression checks before release

1. Under Node 22, run `npm ci`, `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`, and current `npm audit` in CI; attach results to the release record.
2. Unit tests: token digest and expiry; atomic one-use reset/verification; unknown/known email response equivalence; mail failure cleanup; disabled signup; safe default role; DTO secret exclusion; password change identity; limiter bounds and reset behavior; same-origin/Fetch Metadata cases.
3. Integration tests against disposable MongoDB: reset changes password and revokes every session; verify token is one-use and expired token rejected; failed delivery leaves no usable token; role privilege escalation denied.
4. Upload tests: oversized `Content-Length`, chunked oversize body, malformed multipart, 0/6 files, 10 MB/file boundary, spoofed MIME/signature, SVG, traversal-like filenames, DB failure cleanup, and public storage content type.
5. Staging browser tests: login/refresh/logout, CSRF attempts, reset/verification link token fragment removal, password manager behavior, rate limiting across replicas, CSP report-only compatibility, and every admin route permission.
6. Review user/role lifecycle for role assignment denial without `ROLE_UPDATE`, last-admin protection, self-deactivation, privilege changes, and session revocation; inspect every public mutation for abuse controls.

## Deployment dependencies

- Configure `AUTH_EMAIL_PROVIDER=resend`, `RESEND_API_KEY`, `AUTH_EMAIL_FROM`, `AUTH_EMAIL_BASE_URL`; ensure the base origin matches `SITE_URL` or approved `ADM_ALLOWED_ORIGINS` and the production URL uses HTTPS.
- Keep `AUTH_PUBLIC_SIGNUP_ENABLED` unset/false unless product and security owners approve open signup and the default role has no permissions.
- Attest that Preview and Production have separate Redis resources and correct trusted Vercel proxy headers. The source has a distributed limiter; external configuration and deployed behavior remain unverified.
- Review MongoDB media index state and prepare a separately approved migration if needed; do not run index changes from HTTP requests.
