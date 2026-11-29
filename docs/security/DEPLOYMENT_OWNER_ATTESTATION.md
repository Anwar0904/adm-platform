# ADM deployment-owner attestation

Complete this form using masked identifiers or yes/no comparisons only. Do not enter secret values, cookies, account addresses, full connection strings, Redis keys, or recovery URLs.

**Application code candidate reviewed:** `1b8f8ae39fca2c1ffe48872ad0a811ac60141199` (SEC-020 local verification recorded in `REMEDIATION_AND_REGRESSION.md`; deployed Preview SHA remains separately unverified)

**Preview deployment SHA/ID:** UNVERIFIED for the current PR head. CI success does not establish the deployed SHA or configuration.

**Attesting owner and role:** ____________________
**Date (UTC):** ____________________

Status values: `PASSED`, `FAILED`, `BLOCKED`, `UNVERIFIED`, `OPERATOR-REPORTED`. `OPERATOR-REPORTED` records a statement without completed owner attestation or independent verification. Attach a sanitized screenshot/export reference or owner-controlled evidence location for each passed item.

| Gate | Status | Masked evidence / reference |
| --- | --- | --- |
| Preview MongoDB cluster/project is dedicated or access-isolated from Production | OPERATOR-REPORTED (owner statement in 2026-11-27 task instruction; owner identity/evidence reference not supplied) | ____________________ |
| Preview `MONGODB_DB` is explicitly set and its cluster/database target is confirmed isolated from Production | UNVERIFIED | ____________________ |
| Preview DB credential cannot read/write Production | UNVERIFIED | ____________________ |
| Production MongoDB target and least-privilege access are correct | UNVERIFIED | ____________________ |
| Preview and Production Redis are distinct databases/resources | BLOCKED: maintainer reports one Upstash database is currently available; which Vercel environment uses it is not attested. The separation migration below is a plan, not completed isolation. | ____________________ |
| Preview and Production Redis tokens and HMAC secrets are separately scoped | UNVERIFIED | ____________________ |
| Redis variables are present in the intended scopes (presence only) | UNVERIFIED | ____________________ |
| Trusted Vercel client-IP header is overwritten by the trusted edge | UNVERIFIED | ____________________ |
| Preview mail goes only to the controlled sink/test recipients | UNVERIFIED | ____________________ |
| Production mail sender/provider are Production-scoped; domain/DNS verified | UNVERIFIED | ____________________ |
| JWT signing secrets are distinct, strong, scoped and rotation state is known (no values) | UNVERIFIED | ____________________ |
| Preview and Production use Node 22 and `NODE_ENV=production` | UNVERIFIED | ____________________ |
| Preview/Production JWT, Mongo, Redis, mail and origin settings are scoped separately | UNVERIFIED | ____________________ |
| HTTPS, Secure/HttpOnly/SameSite cookies, deployed response headers and CSP plan checked | UNVERIFIED | ____________________ |
| Blob token scope, access policy, lifecycle, media edge/body limits and content checks are verified | UNVERIFIED | ____________________ |
| Any exposed Vercel access credential has been revoked/rotated and credential use audited | UNVERIFIED | ____________________ |
| Existing MongoDB media index state reviewed on staging/backup; any migration is separately approved | UNVERIFIED | ____________________ |
| Backup/restore drill, monitoring/alert owner and incident contact are confirmed | UNVERIFIED | ____________________ |
| Last-known-good Production deployment/SHA and rollback owner recorded | UNVERIFIED | ____________________ |
| Rollback procedure and observation window are documented/tested | UNVERIFIED | ____________________ |

## Redis fault-test authorization

Do not test Redis failure against a shared or Production instance. If fault injection is proposed, separately attest:

- The Preview deployment is disposable and does not serve staging users.
- Its Redis fixture is exclusive to this test and contains no required data.
- The deployment owner explicitly authorizes one bounded failure request and restore.
- A recovery/restore owner and time window are present.

**Fault-test authorization:** `BLOCKED` until all four items are confirmed. No live Redis failure injection has been performed.

**Owner/date:** ____________________
**Evidence reference:** ____________________

## Preview-to-Production Redis separation plan

**Current state (operator-reported 2026-11-28):** one Upstash Redis database is available. Preview/Production resource separation and the current Vercel scope assignment are not verified. Do not claim both environments have dedicated Redis resources, and do not redirect Production to an unverified Preview database.

1. Deployment owner inventories the masked Upstash database identity and Vercel variable scope for Preview and Production; record presence and scope only, never values.
2. Provision a second Upstash database so Preview and Production each have an isolated resource. Keep the existing resource assigned to the environment the owner confirms currently uses it; do not reuse one resource across both environments during cutover.
3. Create separate environment-scoped Redis credentials and rate-limit HMAC secrets. Set Production variables only after verifying the new Production database identity and access policy; retain the Preview configuration and test state.
4. Deploy the Production configuration through the normal release process, run one bounded authorized rate-limit check with a disposable identifier, and confirm expected status/monitoring. Do not reset or flush either database.
5. Record the Production deployment ID, masked resource comparison, verification result, monitoring owner and rollback owner. If verification fails, restore the prior Production variable assignment and redeploy; preserve Preview state.

**Plan status:** PENDING OWNER APPROVAL / IMPLEMENTATION. No Redis resource, token, HMAC secret, Vercel variable, or deployment was changed in this task.

## Sign-off

Unverified gates remain open. This attestation does not approve Production configuration changes or release by itself.

**Owner decision:** `PENDING`
**Unresolved items / accepted risks:** ____________________
