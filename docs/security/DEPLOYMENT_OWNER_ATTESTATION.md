# ADM deployment-owner attestation

Complete this form using masked identifiers or yes/no comparisons only. Do not enter secret values, cookies, account addresses, full connection strings, Redis keys, or recovery URLs.

**Application code candidate reviewed:** `1b8f8ae39fca2c1ffe48872ad0a811ac60141199` (SEC-020 local verification recorded in `REMEDIATION_AND_REGRESSION.md`; deployed Preview SHA remains separately unverified)

**Preview deployment SHA/ID:** Vercel success reported for PR head `af31e35950458f27d08edd0657b3b92e26285066`, deployment `6n9AcGc322JCLqTJvcL4aBiVm59s`. This deployment status ties the Preview to the commit; it does not establish Production configuration or Preview database isolation.

**Attesting owner and role:** ____________________
**Date (UTC):** ____________________

Status values: `PASSED`, `FAILED`, `BLOCKED`, `UNVERIFIED`, `OPERATOR-REPORTED`. `OPERATOR-REPORTED` records a statement without completed owner attestation or independent verification. Attach a sanitized screenshot/export reference or owner-controlled evidence location for each passed item.

| Gate | Status | Masked evidence / reference |
| --- | --- | --- |
| Preview MongoDB cluster/project is dedicated or access-isolated from Production | OPERATOR-REPORTED (owner statement in 2026-11-27 task instruction; owner identity/evidence reference not supplied) | ____________________ |
| Preview `MONGODB_DB` is available during build and its cluster/database target is confirmed isolated from Production | OPERATOR-REPORTED build success; target identity and isolation UNVERIFIED | Current Vercel deployment no longer reports the missing-variable build error; no masked database-target evidence supplied |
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
| Backup/restore drill, monitoring/alert owner and incident contact are confirmed | OPERATOR-REPORTED for archive and separate-database restore; monitoring/alert owner and incident contact unverified | See Production rollback evidence below |
| Last-known-good Production deployment/SHA and rollback owner recorded | OPERATOR-REPORTED deployment ID/source SHA and rollback option recorded; named rollback owner and tested procedure unverified | See Production rollback evidence below |
| Rollback procedure and observation window are documented/tested | UNVERIFIED | ____________________ |

## Production rollback evidence — 29 November 2026

The following deployment details are **operator-reported from Vercel screenshots**. The screenshots are not attached here, and the current redeployment's source commit remains unverified. These details do not constitute release authorization.

| Item | Record | Status / evidence |
| --- | --- | --- |
| Vercel project | `adm-platform` | OPERATOR-REPORTED; Vercel screenshots reviewed by maintainer |
| Production domain | `www.arazidigitalmedia.com` | OPERATOR-REPORTED; Vercel screenshots reviewed by maintainer |
| Current Production deployment | `EXqfrckrs` | OPERATOR-REPORTED; Ready / Current |
| Environment and source branch | Production; `main` | OPERATOR-REPORTED |
| Source commit SHA | Pending verification in deployment Source tab | UNVERIFIED; redeployment ID is not a commit SHA |
| Runtime | Node.js `22.x` | OPERATOR-REPORTED |
| Deployment protection | Standard Protection | OPERATOR-REPORTED |
| Previous Production rollback option | Available | OPERATOR-REPORTED; rollback not executed |
| Rollback owner | ADM authorized deployment maintainer | OPERATOR-REPORTED; named owner not recorded |
| Failed deployments before current deployment | Two shown in deployment list | OPERATOR-REPORTED; current deployment is Ready / Current |
| MongoDB backup archive | `D:\ADM-Secure-Backups\adm-test.archive.gz`; 39,172 bytes | OPERATOR-REPORTED; archive creation reported successful |
| Separate-database restore | Restored to `adm_restore_test`; owner reports restored collections and records matched source `adm-website` | OPERATOR-REPORTED; restore result and counts not independently observed here |
| Production database identity | Not confirmed against the deployed Production configuration | UNVERIFIED; the reported source was `adm-website` |
| Backup encryption and protected storage | No encryption or access-control evidence supplied for the archive location | UNVERIFIED |
| Release status | `NO-GO` pending remaining security evidence and authorization | Operator decision; no release authorization implied |

**Next evidence needed:** verify and record the current deployment's source commit SHA from its Source tab, then confirm whether the `.env.local` MongoDB target matches the deployed Production database identity. Do not execute rollback as part of this evidence capture. This was the state recorded on 29 November 2026 and is superseded by the later baseline below.

## Production rollback baseline — 30 November 2026

The following baseline is recorded from Vercel deployment details and the linked GitHub commit screenshot dated 30 November 2026. MongoDB backup and separate-database restore success are operator-reported. The Production rollback itself was not tested. This evidence does not constitute release authorization.

| Item | Record | Status / evidence |
| --- | --- | --- |
| Source branch | `main` | Screenshot evidence; linked GitHub commit |
| Production source commit | `8b924ef` | Screenshot evidence; linked GitHub commit |
| Current Vercel Production deployment | `EXgfrckrs` | Ready / Current; screenshot evidence |
| Production domain | `www.arazidigitalmedia.com` | Screenshot evidence |
| Earlier Production rollback option | Available | Screenshot evidence; rollback not executed |
| Rollback owner | ADM authorized deployment maintainer | Recorded as owner role; named individual not supplied |
| Actual Production rollback test | Not performed | No rollback execution or test claimed |
| MongoDB backup archive | `D:\ADM-Secure-Backups\adm-test.archive.gz`; 39,172 bytes | OPERATOR-REPORTED; archive creation reported successful |
| Separate-database restore | Restored to `adm_restore_test`; owner reports restored collections and records matched source `adm-website` | OPERATOR-REPORTED; restore result and counts not independently observed here |
| Production database identity | Not confirmed against the deployed Production configuration | UNVERIFIED; the reported source was `adm-website` |
| Backup encryption and protected storage | No encryption or access-control evidence supplied for the archive location | UNVERIFIED |

**Remaining evidence:** Production database identity/configuration alignment, backup encryption/protected storage, rollback procedure/observation window, named rollback owner, monitoring owner, and incident contact remain unverified. Do not treat rollback availability or the reported restore as release authorization.

## Redis fault-test authorization

Do not test Redis failure against a shared or Production instance. If fault injection is proposed, separately attest:

- The Preview deployment is disposable and does not serve staging users.
- Its Redis fixture is exclusive to this test and contains no required data.
- The deployment owner explicitly authorizes one bounded failure request and restore.
- A recovery/restore owner and time window are present.

**Fault-test authorization:** `BLOCKED` until all four items are confirmed. No live Redis failure injection has been performed.

**Owner/date:** ____________________
**Evidence reference:** ____________________

## Preview security check status — 30 November 2026

The release owner states that Preview security checks have already been completed and directs that they not be repeated. This statement is recorded as OPERATOR-REPORTED; this update did not rerun Preview checks. The exact results already recorded in `SECURITY_RELEASE_SIGNOFF.md` are: Redis-backed HTTP 429; restricted-user access denied; unauthorized role creation blocked; session revocation `REVOKED_COUNT=1` and `REMAINING_ACTIVE=0`; fresh staging login succeeded; and post-logout `/api/auth/me` and `/api/auth/refresh` returned 401.

The existing sign-off separately records live foreign-Origin CSRF rejection, refresh rotation followed by stale-token replay, unauthorized-write persistence, and the deployed Preview SHA as UNVERIFIED. No result artifact or status code for those items was supplied with the 30 November completion statement. They remain UNVERIFIED here; do not repeat them solely to fill this record. Attach the existing sanitized result/evidence references and deployment SHA when available.

**Latest Preview deployment verified (30 November 2026):** GitHub reported Vercel `success` for PR head `af31e35950458f27d08edd0657b3b92e26285066`, deployment `6n9AcGc322JCLqTJvcL4aBiVm59s`; Quality gates run #39 (`46460653198`) passed all four jobs. This was a documentation-only commit after the successful application Preview on `5382138` and supersedes the failed Vercel status on `dfe9b07`. The successful build does not attest the Preview database target/isolation or the live security checks above.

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
