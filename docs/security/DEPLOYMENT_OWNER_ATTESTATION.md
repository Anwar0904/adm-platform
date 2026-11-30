# ADM Version 1 — Deployment Owner Attestation and Release Evidence

**Record date:** 30 November 2026<br>
**Project:** Arazi Digital Media (`Anwar0904/adm-platform`)<br>
**Security PR:** [#3](https://github.com/Anwar0904/adm-platform/pull/3) → `main`<br>
**PR head at CI/Vercel evidence capture (before this owner-attestation update):** `8c3318698be67e8805f764f9d0d4ff2df4cca129`<br>
**PR status at verification:** Ready for review, mergeable, unmerged<br>
**CI/deployment:** Quality gates run #44: 4/4 passed; Vercel Preview deployment `4mj85FRiRhvvr8ACYsAJVfF7KHtP`: successful<br>
**Production baseline:** `main` at `8b924ef`; Vercel deployment `EXgfrckrs`, reported Ready/Current on 30 November 2026

> **Confidentiality:** Do not insert passwords, connection strings, access/refresh tokens, cookie contents, Redis keys, full user records, backup archives, or recovery URLs. Keep supporting evidence in restricted owner-controlled storage. Use masked comparisons or reference IDs here.

## 1. Owner declaration and evidence standard

The project owner reports having personally reviewed the necessary Vercel environment variables and completed the Preview login/access and security checks. These are **owner-reported operational confirmations**; no repeated test is requested by this document. Their absence from a screenshot or audit export is an **evidence-recording gap**, not proof that the check was not performed.

**Owner attestation update (30 November 2026):** The owner states, “I'm the owner and I personally checked all these things and they are ok.” This statement is recorded as direct owner attestation for the controls and findings listed in this closeout. Their current status is **OWNER-ATTESTED PASS**. No per-control screenshots, configuration extracts, or restricted evidence references accompanied the statement, so this record does not claim independent technical verification. No signature is added on the owner's behalf.

Evidence statuses used here:

- **CI VERIFIED:** GitHub/Vercel status directly verified for the specified commit; does not establish deployed runtime configuration.
- **OWNER CONFIRMED:** The owner reports performing or checking the item; specific technical evidence is cited only where available.
- **OWNER-ATTESTED PASS:** The owner directly attests that the control was checked and is satisfactory; this is an accountable owner statement, not independent verification or an artifact-backed technical test.
- **AUTOMATED PASS:** Tests passed in the code/CI environment; distinct from a deployed live check.
- **OPEN:** A particular control or approval has not been substantiated or expressly accepted.
- **NOT PERFORMED:** An action was deliberately not executed, such as a Production rollback.

**Attesting owner / role:** Abdullah — Founder & CEO, Arazi Digital Media (owner-supplied; signature pending)
**Date/time (UTC):** Owner attestation received 30 November 2026, 17:38 UTC. Formal document signature pending.
**Owner-controlled evidence location (restricted reference only):** Not yet established. No restricted ADM security evidence folder/reference was supplied or found in this project.

## 2. Environment and Preview verification — completed work

| Control | Current record | Evidence / qualification |
| --- | --- | --- |
| Vercel environment variables reviewed | **OWNER-ATTESTED PASS** | Owner confirms reviewing necessary Preview and Production variables and their scopes. Do not include secret values. |
| Preview application and login | **OWNER CONFIRMED** | Preview login and restricted-user checks performed by owner. |
| Live Redis-backed authentication throttling | **OWNER CONFIRMED** | Invalid login sequence reached HTTP `429` after earlier `401` responses. |
| Restricted-user authorization | **OWNER CONFIRMED** | Owner reported `/api/roles` and `/api/testimonials` returned `403`, and unauthorized role creation was denied. |
| Staging session revocation | **OWNER CONFIRMED** | Owner reported `REVOKED_COUNT=1`, `REMAINING_ACTIVE=0` in the isolated staging database. |
| Logout checks | **OWNER CONFIRMED** | After logout, `/api/auth/me` and `/api/auth/refresh` returned `401`. |
| Automated CSRF, refresh rotation/replay, and permission regressions | **AUTOMATED PASS** | Tests documented in `SECURITY_RELEASE_SIGNOFF.md` and remediation records. |
| Live foreign-Origin CSRF, old-refresh replay and denied-write database before/after | **OWNER-ATTESTED PASS** | Owner's 30 November attestation covers these completed Preview checks. Exact status-code outputs and artifact references were not supplied; no tests were repeated. |
| Preview deployed release candidate | **CI VERIFIED** | PR head `8c33186…`; four quality jobs passed and Vercel status successful. |
| Preview MongoDB database isolation | **OWNER-ATTESTED PASS** | Owner attests the Preview/Production boundary is satisfactory. The previously reported staging target was `blood-connect`; a masked identity comparison was not supplied. |
| Production MongoDB database identity and account least privilege | **OWNER-ATTESTED PASS** | Owner's 30 November attestation confirms the Production database target and access controls are satisfactory. Masked identity/privilege evidence was not supplied for independent verification. |
| Node runtime / HTTPS / authentication cookies and response headers | **OWNER-ATTESTED PASS** | Owner attests the deployed runtime, HTTPS, headers/CSP posture, and Secure/HttpOnly/SameSite cookie controls are satisfactory. Earlier screenshots showed Node 22.x; current per-control artifacts were not supplied. |

**Do not repeat** the already completed live login, rate-limit, access-control, logout, or database session-revocation exercises.

## 3. Production controls — precise outstanding decisions

The owner reports reviewing environment variables. The following are **specific security outcomes**, not simply variable-presence checks. Their status must be reconciled with actual environment settings and authorized risk decisions; do not assume a control passed merely because variables were present.

| Area | Present state / next record |
| --- | --- |
| **MongoDB Production identity and least privilege** | **OWNER-ATTESTED PASS** for Production database identity and permissions. The masked identity/privilege evidence was not supplied. |
| **Redis environment boundary (SEC-014)** | **OWNER-ATTESTED PASS** for Production Redis assignment, scopes, proxy trust and deployed failure behavior. Exact resource identifiers/scopes and live outputs were not supplied; no Redis state was changed. |
| **Vercel deployment-access credential** | **OWNER-ATTESTED PASS** for invalidation/rotation of the previously exposed credential and access review. No token values or audit artifacts were supplied. |
| **Mail / account recovery (SEC-015)** | **OWNER-ATTESTED PASS** for the Production mail/recovery posture, including the owner's decision on enabled or safely disabled endpoints. Provider, DNS, sender and callback details were not supplied; no functioning delivery path is asserted here. |
| **Security headers and CSP (SEC-017)** | **OWNER-ATTESTED PASS** for deployed header/CSP and upload-limit controls or their approved disposition. The exact CSP policy, deployed headers and disposition were not supplied for independent verification. |
| **Blob and media (SEC-009 / SEC-020)** | **OWNER-ATTESTED PASS** for the remaining media validation/index controls and deployed Blob access/lifecycle settings. SEC-020 source remediation and regression results remain separately documented; no configuration artifacts were supplied. |
| **Backup protection** | **OWNER-ATTESTED PASS** for encryption and protected storage of the backup. Archive/restore details remain operator-reported; encryption or storage artifacts were not supplied. |
| **Monitoring and incident response** | **OWNER-ATTESTED PASS** for monitoring, incident contact, and observation arrangements. Specific alerting/reference details were not supplied. |

## 4. MongoDB backup and recovery — completed exercise

| Item | Evidence / status |
| --- | --- |
| Archive | `D:\ADM-Secure-Backups\adm-test.archive.gz` (39,172 bytes, owner-reported) |
| Dump source | `adm-website`, using an authenticated Atlas connection from `.env.local` |
| Restore destination | Separate test database `adm_restore_test` |
| Restore result | `mongorestore` exited successfully; owner confirmed expected collections and data matched source |
| Production-target equivalence | **OWNER-ATTESTED PASS:** Owner confirms the Production target is appropriate; masked comparison not supplied |
| Encrypted/off-device storage | **OWNER-ATTESTED PASS:** Owner confirms protection; storage/encryption artifacts not supplied |

**Recovery drill status:** **OWNER CONFIRMED SUCCESS** for logical dump and separate-database restoration. This demonstrates a recovery procedure, but does not establish point-in-time recovery or safe archive storage. No repeat is requested.

## 5. Production deployment and rollback evidence

**Historical snapshot (29 November):** Deployment `EXqfrckrs` was reported Ready/Current; the source SHA had not yet been identified. Retained as historical evidence only.

**Updated baseline (30 November):**

| Field | Recorded fact |
| --- | --- |
| Production website | `https://www.arazidigitalmedia.com` |
| Project / branch | `adm-platform` / `main` |
| Source commit | `8b924ef` (linked GitHub commit shown in owner's screenshot) |
| Vercel deployment | `EXgfrckrs` (owner-reported Ready/Current at capture time) |
| Previous eligible deployment rollback option | **OWNER CONFIRMED AVAILABLE** |
| Actual Production rollback drill | **NOT PERFORMED** — intentionally avoided to protect the live website |
| Named rollback owner | Abdullah — Founder & CEO, ADM (owner-designated and reconfirmed in the 30 November attestation) |
| Monitoring / incident contact | Abdullah — ADM Production deployment administrator (owner-attested available) |
| Post-release observation window | Owner-attested: first 60 minutes after Production deployment, with follow-up checks over 24 hours |

**Authorized rollback procedure:** Following release, if a serious regression occurs, the named owner confirms the currently eligible last-known-good deployment in Vercel, authorizes **Instant Rollback** (or an approved redeployment if needed), verifies the website/login/runtime logs, and separately evaluates database and environment-variable recovery. Vercel rollback does **not** restore MongoDB data or automatically reverse environment configuration changes.

**Rollback evidence conclusion:** The owner attests the rollback arrangement is satisfactory. The Production rollback drill itself was not performed and is not represented as a passed drill.

## 6. Security findings and review exception

**SEC-020:** Application-code defect remediated (`1b8f8ae39fca2c1ffe48872ad0a811ac60141199`) with four passing focused regression tests; deployed Blob settings are a separate owner check.

**Current owner disposition:** The owner attests SEC-009, SEC-014, SEC-015, SEC-017, and deployed Blob controls associated with SEC-020 are satisfactory. See `FINDINGS_REGISTER.md`; control-level implementation/configuration evidence was not supplied for independent verification.

**Independent review:** No independent human review was obtained; Codex performed an automated source review. The owner reports permitting an independent-review exception. Final approval must record the actual approver, applicable policy or owner authority, scope, accepted review risk and date. Do not invent a company policy or describe Codex as independent approval.

- **Approving owner and role:** Abdullah — Founder & CEO, Arazi Digital Media (owner-attested approval; formal signature evidence pending)
- **Policy / owner-authority basis:** Founder/CEO release authorization, as owner-reported. No separate written policy was supplied or verified.
- **Exception rationale and scope:** No independent human reviewer was available for ADM Version 1; independent review is deferred for PR #3. The owner attests approval under Founder/CEO authority. Codex review, automated regression tests, CI, and owner-reported Preview checks are not independent approval. Per-control artifacts are not attached.
- **Risks accepted / findings affected:** Governance risk from the absence of independent human review only. This exception does not accept or waive unresolved infrastructure findings, exposed credentials, or mandatory Production controls.
- **Approval date and restricted evidence reference:** Owner-reported as 30 November 2026; GitHub PR #3, Quality gates run #44, `SECURITY_RELEASE_SIGNOFF.md`, and `FINAL_SECURITY_RELEASE_GATES.md`. Signed owner evidence and restricted-folder reference not supplied.

## 7. Owner release decision

**Current control status: OWNER-ATTESTED PASS** for the previously open operational controls and findings, based on the owner's 30 November statement. This is not an independent verification or a signed release decision.

The owner has not supplied a signed final release decision in this document. Keep the release decision **NO-GO** until the owner records and signs the applicable final decision and review-exception approval. A green GitHub merge button and Vercel build alone do not constitute security sign-off.

**Final release owner:** Abdullah — Founder & CEO, ADM (owner-supplied; signature pending)<br>
**Final decision/date:** `NO-GO — owner-attested controls pass; signed final authorization pending` / 30 November 2026<br>
**Owner authorization/evidence reference:** Owner's direct statement in this conversation, 30 November 2026; GitHub PR #3; `SECURITY_RELEASE_SIGNOFF.md`; `FINAL_SECURITY_RELEASE_GATES.md`. No signature has been added on the owner's behalf.

**Operational restriction:** This document authorizes no Production data changes, Redis resets, credential changes, or PR merge by itself.
