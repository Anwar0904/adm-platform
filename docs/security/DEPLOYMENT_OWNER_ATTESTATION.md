# ADM Version 1 — Deployment Owner Attestation and Release Evidence

**Record date:** 30 November 2026<br>
**Project:** Arazi Digital Media (`Anwar0904/adm-platform`)<br>
**Security PR:** [#3](https://github.com/Anwar0904/adm-platform/pull/3) → `main`<br>
**PR head at CI/Vercel evidence capture (before final docs-only closeout commit):** `67e878cd74718d47cc9b6a661e2782082b8b62bc`<br>
**PR status at verification:** Ready for review, mergeable, unmerged<br>
**CI/deployment:** Quality gates run #43: 4/4 passed; Vercel Preview deployment `HZkJcvQytNt5McXnEiTgGLEpPwhj`: successful<br>
**Production baseline:** `main` at `8b924ef`; Vercel deployment `EXgfrckrs`, reported Ready/Current on 30 November 2026

> **Confidentiality:** Do not insert passwords, connection strings, access/refresh tokens, cookie contents, Redis keys, full user records, backup archives, or recovery URLs. Keep supporting evidence in restricted owner-controlled storage. Use masked comparisons or reference IDs here.

## 1. Owner declaration and evidence standard

The project owner reports having personally reviewed the necessary Vercel environment variables and completed the Preview login/access and security checks. These are **owner-reported operational confirmations**; no repeated test is requested by this document. Their absence from a screenshot or audit export is an **evidence-recording gap**, not proof that the check was not performed.

Evidence statuses used here:

- **CI VERIFIED:** GitHub/Vercel status directly verified for the specified commit; does not establish deployed runtime configuration.
- **OWNER CONFIRMED:** The owner reports performing or checking the item; specific technical evidence is cited only where available.
- **AUTOMATED PASS:** Tests passed in the code/CI environment; distinct from a deployed live check.
- **OPEN:** A particular control or approval has not been substantiated or expressly accepted.
- **NOT PERFORMED:** An action was deliberately not executed, such as a Production rollback.

**Attesting owner / role:** Abdullah — Founder & CEO, Arazi Digital Media (owner-supplied; signature pending)
**Date/time (UTC):** Owner signature pending. Prepared 30 November 2026, 16:49 UTC.
**Owner-controlled evidence location (restricted reference only):** Not yet established. No restricted ADM security evidence folder/reference was supplied or found in this project.

## 2. Environment and Preview verification — completed work

| Control | Current record | Evidence / qualification |
| --- | --- | --- |
| Vercel environment variables reviewed | **OWNER CONFIRMED** | Owner confirms reviewing necessary Preview and Production variables and their scopes. Do not include secret values. |
| Preview application and login | **OWNER CONFIRMED** | Preview login and restricted-user checks performed by owner. |
| Live Redis-backed authentication throttling | **OWNER CONFIRMED** | Invalid login sequence reached HTTP `429` after earlier `401` responses. |
| Restricted-user authorization | **OWNER CONFIRMED** | Owner reported `/api/roles` and `/api/testimonials` returned `403`, and unauthorized role creation was denied. |
| Staging session revocation | **OWNER CONFIRMED** | Owner reported `REVOKED_COUNT=1`, `REMAINING_ACTIVE=0` in the isolated staging database. |
| Logout checks | **OWNER CONFIRMED** | After logout, `/api/auth/me` and `/api/auth/refresh` returned `401`. |
| Automated CSRF, refresh rotation/replay, and permission regressions | **AUTOMATED PASS** | Tests documented in `SECURITY_RELEASE_SIGNOFF.md` and remediation records. |
| Live foreign-Origin CSRF, old-refresh replay and denied-write database before/after | **OWNER REPORTS PREVIEW COMPLETE; EXACT TEST ARTIFACTS OPEN** | Do not repeat tests merely to fill this document. Record existing status codes/artifact references if retained. Automated tests are not a substitute for a live claim. |
| Preview deployed release candidate | **CI VERIFIED** | PR head `67e878c…`; four quality jobs passed and Vercel status successful. |
| Preview MongoDB database isolation | **OWNER CONFIRMED AT HIGH LEVEL** | Owner previously reported isolated staging target (`blood-connect`). Credential boundary and a masked Production-versus-Preview comparison are not captured here. |
| Production MongoDB database identity and account least privilege | **OWNER CONFIRMED VARIABLES REVIEWED; TECHNICAL DETAIL OPEN** | A variables review does not independently prove the deployed target or account privileges. Confirm Production `MONGODB_DB` and cluster identity against the intended Production DB using masked evidence. |
| Node runtime / HTTPS / authentication cookies and response headers | **OWNER CONFIRMED (OBSERVED)** | Owner checked deployed HTTPS, HSTS, `nosniff`, referrer policy and Secure/HttpOnly/SameSite cookie attributes; earlier screenshots showed Node 22.x. CSP was absent. |

**Do not repeat** the already completed live login, rate-limit, access-control, logout, or database session-revocation exercises.

## 3. Production controls — precise outstanding decisions

The owner reports reviewing environment variables. The following are **specific security outcomes**, not simply variable-presence checks. Their status must be reconciled with actual environment settings and authorized risk decisions; do not assume a control passed merely because variables were present.

| Area | Present state / next record |
| --- | --- |
| **MongoDB Production identity and least privilege** | Owner variables review complete. Masked cluster/database identity comparison with the backed-up `adm-website` database and account privilege scope not yet captured in this record. |
| **Redis environment boundary** | Previously reported **one Upstash Redis resource**. Separate simultaneous Preview/Production Redis resources are **not established**. If only one is used, Production must have exclusive assignment after Preview is retired, with token/HMAC rotation as appropriate; document this transition before treating the boundary as secure. No database flush or failure injection is required. |
| **Vercel deployment-access credential** | Earlier Deployment Protection credential exposure is documented. **Revocation/invalidation and relevant access review not evidenced**. Must be resolved, not merely risk-accepted without a legitimate security disposition. |
| **Mail / account recovery (SEC-015)** | Recovery delivery was previously deferred to Version 2. Record whether the relevant Production endpoints are safely unavailable/disabled, and explicitly authorize that deferral; do not claim a functioning email delivery service. |
| **Security headers and CSP (SEC-017)** | Observed HSTS, `X-Content-Type-Options: nosniff`, framing/referrer controls and secure cookie attributes; **CSP absent** in owner's observed response. Document a compatibility-tested rollout or authorized residual-risk decision. |
| **Blob and media (SEC-009/SEC-020)** | SEC-020 code remediation and four regression tests passed. Deployed Blob token/access settings, index/image-validation residual risks and lifecycle configuration require an explicit disposition. |
| **Backup protection** | Backup/restore exercise confirmed by owner; **encryption and off-device protected copy not confirmed**. Do not represent the recovery archive as encrypted without checking. |
| **Monitoring and incident response** | Deployment logs were discussed, but named monitoring/incident contact, alert method, and observation window are not identified in this record. |

## 4. MongoDB backup and recovery — completed exercise

| Item | Evidence / status |
| --- | --- |
| Archive | `D:\ADM-Secure-Backups\adm-test.archive.gz` (39,172 bytes, owner-reported) |
| Dump source | `adm-website`, using an authenticated Atlas connection from `.env.local` |
| Restore destination | Separate test database `adm_restore_test` |
| Restore result | `mongorestore` exited successfully; owner confirmed expected collections and data matched source |
| Production-target equivalence | **OPEN:** `.env.local` source has not been matched with the actual currently configured Production cluster/database via masked identity evidence |
| Encrypted/off-device storage | **OPEN:** not yet reported as completed |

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
| Named rollback owner | Abdullah — Founder & CEO, ADM (owner-designated in supplied instruction) |
| Monitoring / incident contact | Abdullah — ADM Production deployment administrator (owner-designated; availability not confirmed) |
| Post-release observation window | Proposed: first 60 minutes after Production deployment, with follow-up checks over 24 hours; owner monitoring commitment not confirmed |

**Authorized rollback procedure:** Following release, if a serious regression occurs, the named owner confirms the currently eligible last-known-good deployment in Vercel, authorizes **Instant Rollback** (or an approved redeployment if needed), verifies the website/login/runtime logs, and separately evaluates database and environment-variable recovery. Vercel rollback does **not** restore MongoDB data or automatically reverse environment configuration changes.

**Rollback evidence conclusion:** Previous deployment eligibility and baseline source have been identified; Production rollback execution itself remains untested. An untested Production rollback should not be described as a passed drill.

## 6. Security findings and review exception

**SEC-020:** Application-code defect remediated (`1b8f8ae39fca2c1ffe48872ad0a811ac60141199`) with four passing focused regression tests; deployed Blob settings are a separate owner check.

**Still requiring explicit disposition:** SEC-009 (media validation/index), SEC-014 (Redis/proxy), SEC-015 (mail), SEC-017 (CSP/deployed headers), and deployed Blob controls associated with SEC-020. Refer to `FINDINGS_REGISTER.md` for the authoritative per-finding record.

**Independent review:** No independent human review was obtained; Codex performed an automated source review. The owner reports permitting an independent-review exception. Final approval must record the actual approver, applicable policy or owner authority, scope, accepted review risk and date. Do not invent a company policy or describe Codex as independent approval.

- **Approving owner and role:** Abdullah — Founder & CEO, Arazi Digital Media (owner-reported approval; signature evidence pending)
- **Policy / owner-authority basis:** Founder/CEO release authorization, as owner-reported. No separate written policy was supplied or verified.
- **Exception rationale and scope:** No independent human reviewer was available for ADM Version 1; independent review is deferred for PR #3. Codex review, automated regression tests, CI, and owner-reported Preview checks are not independent approval. Some Preview evidence references remain unverified.
- **Risks accepted / findings affected:** Governance risk from the absence of independent human review only. This exception does not accept or waive unresolved infrastructure findings, exposed credentials, or mandatory Production controls.
- **Approval date and restricted evidence reference:** Owner-reported as 30 November 2026; GitHub PR #3, Quality gates run #43, `SECURITY_RELEASE_SIGNOFF.md`, and `FINAL_SECURITY_RELEASE_GATES.md`. Signed owner evidence and restricted-folder reference not supplied.

## 7. Owner release decision

**Current documented decision: NO-GO**, pending reconciliation and authorization of the specific open items in Sections 3 and 6. This reflects the evidence record; it does **not** disregard the owner's completed environment review, Preview checks, backup/restore, or rollback-baseline work.

Once actual Production boundaries, invalidated exposed access, recovery controls, findings dispositions, and the review exception are documented and authorized, the release owner may change the decision to **GO** in `SECURITY_RELEASE_SIGNOFF.md` and `FINAL_SECURITY_RELEASE_GATES.md`. A green GitHub merge button and Vercel build alone do not constitute security sign-off.

**Final release owner:** Abdullah — Founder & CEO, ADM (owner-supplied; signature pending)<br>
**Final decision/date:** `NO-GO — pending specifically identified Production security requirements` / 30 November 2026 (owner-directed; signature pending)<br>
**Owner authorization/evidence reference:** GitHub PR #3; `SECURITY_RELEASE_SIGNOFF.md`; `FINAL_SECURITY_RELEASE_GATES.md`; owner direction in this task. Signed evidence reference not supplied.

**Operational restriction:** This document authorizes no Production data changes, Redis resets, credential changes, or PR merge by itself.
