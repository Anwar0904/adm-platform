# ADM-013 consolidated readiness review

## Scope and baseline

This branch is a dependent change from PR #14 (`feat/adm-013-responsive-ux`), based on commit `30cb7e6`. PR #14 is still open; merge PR #14 before this change. PRs #9–#13 are already in the dependency history. The consolidated change must target the PR #14 branch until that PR is merged, then be retargeted to `main`.

Validation uses local isolated settings only: synthetic authentication, email disabled, and MongoDB pointed to a non-routable test address/database. No Production database, CMS record, credential, DNS, email provider, or infrastructure was accessed or changed. CMS-backed local pages therefore exercise their database-unavailable paths, not populated CMS content.

## Route and source audit

The public page inventory was derived from `src/app` and the prior ADM-013.5 route inventory: home/about/governance, services and four capability routes, industries, portfolio, Insights, contact, consultation, careers, testimonials, FAQs, legal pages, and recovery pages. The static metadata smoke verified 22 public metadata routes and 23 static sitemap entries; `/careers` is excluded from that smoke because it requires a database. Browser coverage checks 23 public page routes, plus responsive routes `/`, `/services`, `/blogs`, `/contact`, and `/consultation` at ten widths from 320 to 1920 CSS pixels. Dynamic CMS records cannot be authenticated or seeded from this isolated runner.

Route handlers and source review retain existing authentication, authorization, anti-spam, rate limits, private response caching, proof approval, publication controls, and sanitizer policies. All CMS rich-content HTML render sinks found in source are article and service body rendering and the admin article preview; they use `sanitizeArticleHtml`. Other `dangerouslySetInnerHTML` sites render JSON-LD, not CMS rich text.

## Verified defects fixed in this branch

| Area | Root cause | Change |
| --- | --- | --- |
| Crawlability | `robots.txt` disallowed every query URL, including crawlable page-number pagination. | Removed the blanket query disallow while retaining intended private/admin/API exclusions; static SEO tests check paginated Insights and Services. |
| Public host consistency | Read-only Production GET showed `https://arazidigitalmedia.com/` returned 200 instead of redirecting to the configured `www` canonical host. | Added an exact-apex host 308 redirect in Next config. A Playwright HTTP regression checks the canonical target and preserves path/query. Hosting/DNS are unchanged. |
| Editorial canonical integrity | Public audit found a published AI marketing article canonicalized to the site homepage, collapsing unrelated editorial content to `/`. | First-party canonical overrides are now honored only when their normalized path matches the actual CMS route; otherwise rendering falls back to the route canonical. Approved public external HTTPS canonicals remain supported. The stored Production value is unchanged; owner should clear it in CMS. |
| Industry image delivery | Browser smoke logged a 404 for the Education card's Unsplash image and Next warned that the industry card images had no `sizes` value. A direct HEAD check returned 404 for the old image and 200 for the replacement. | Replaced the broken image with a verified 200 resource and added responsive `sizes` hints for the four/two/one-column layout. |
| Service hero LCP loading | Next.js browser smoke identified the visible service hero as an LCP image and warned it remained lazy-loaded despite high fetch priority. | Added eager loading, high fetch priority, and responsive size hints to this single above-fold hero image; browser regression asserts these attributes. |
| Service directory SEO | Query filters and pagination shared generic metadata; overlarge pages had no bounded destination. | Added explicit metadata/indexing policy: unfiltered pages self-canonicalize and remain indexable; capability filters canonicalize to the directory and are noindex/follow; invalid parameters are ignored; pages beyond the last result redirect to the last valid page. |
| Structured data | Article/service breadcrumbs were not represented consistently; service schema lacked a stable provider identity and did not honor approved service canonicals. | Added JSON-LD helpers/tests and visible semantic breadcrumb navigation. Service provider identity remains the ADM organization independent of an approved external canonical. |
| Service placeholder rendering | Missing CMS service content/features triggered generic filler claims and a misleading PDF action. | Render only approved CMS body/features; replace the fake generated PDF with a print action and remove unsupported default claims. |
| Leadership/content credibility | A source fallback said “Portrait coming soon”; testimonials metadata implied customer stories while public proof is disabled. | Removed placeholder copy and made testimonials metadata accurately describe reviewed-story policy. Proof approval controls remain fail-closed. |
| Email diagnostics | Suppression state stored opaque/config-dependent codes, and admin view showed status without actionable reason. | Added sanitized suppression reason codes and authorized admin descriptions; tests ensure raw configuration/provider details are not exposed. Email remains disabled by default. |

## SEO, sitemap, and content

Automated static SEO checks cover intended public metadata, canonical behavior, robots policy, pagination, filtered-service policy, and static sitemap content. Structured-data unit tests cover article and service entities and breadcrumb relationships. CMS sitemap eligibility remains governed by published-record queries and existing tests; isolated browser tests cannot verify live Production records or Google indexing.

Read-only Production GET verified `https://arazidigitalmedia.com/` returned HTTP 200 before this code fix; `www` `/robots.txt`, `/sitemap.xml`, and `/cms-sitemap.xml` returned HTTP 200. The public audit checked 28 pages. After the redirect code fix, Production behavior is not yet redeployed and therefore not reverified. Search Console indexing and field Core Web Vitals remain unverified. Do not interpret Preview noindex results as Production indexing evidence.

The latest bounded Production public audit (2026-12-19) fetched 27 sitemap URLs and 28 pages, discovered 27 same-origin links (the auditor reported 0 link checks completed), and found four medium items: three verified heading-level skips and one heuristic “possibly empty or unavailable” contact section. The heading defects were source components and were corrected by turning decorative stat/card labels into paragraphs. A separate local browser smoke found the broken Education card image and missing image-size hints; both source defects are corrected. The contact item is a heuristic and needs owner review; no section was removed. The audit also shows CMS content has changed since earlier audit snapshots, so the previous article/service placeholder observations must be rechecked before editing.

The same current audit found the published article `beyond-chatbots-how-agentic-ai-is-rewriting-the-rules-of-digital-marketing-in-2026` points its canonical to `https://www.arazidigitalmedia.com` (the homepage). The code now renders the article’s route canonical, but the owner should clear or correct the stored canonical override in its CMS record. This is a verified Production content-record defect; no Production record was modified. Keep the older records in `docs/ADM-013-CONTENT-REMEDIATION.md` as historical observations and verify them before applying that checklist. No replacement corporate claims are proposed.

## Performance and responsive UX

Prior equivalent-build evidence in `docs/ADM-013.5-RESPONSIVE-UX-AUDIT.md` measured emitted JavaScript at 2,088,000 bytes across 58 chunks on `origin/main` versus 2,079,280 bytes across 58 chunks on the ADM-013.5 branch, an 8,720-byte (0.42%) reduction. The final production build on this branch emitted **2,078,448 bytes across 58 chunks**, 832 bytes (0.04%) below the ADM-013.5 baseline. This is emitted bundle size only; no Lighthouse improvement is claimed for this branch without an equivalent post-change browser measurement.

The latest owner-supplied authenticated Preview `/blogs` mobile median was performance 94, LCP 1,332 ms, TBT 221.5 ms, CLS 0, Speed Index 2,633 ms, unused JS 23 KiB; Accessibility and Best Practices were 100. It misses the <=200 ms TBT target by 21.5 ms. Run-to-run document, CSS, and FCP delay varied materially. This is a recorded performance risk, not proof of an application or database defect. Preview Lighthouse SEO 69 is expected from Preview noindex.

The isolated responsive browser suite checks overflow at ten viewport widths and mobile navigation interactions. Local `/careers` produces its designed unavailable response when the isolated database is unreachable. A React hydration diagnostic reported `caret-color: transparent` attributes on form controls absent from repository source; it may be browser tooling/extension injection and remains unconfirmed, not a source-level finding.

## Email and lead reliability

Existing lead persistence remains independent from notification delivery; automated tests cover successful persistence despite email failure, idempotency, bounded retry, escaping, safe Preview recipient routing, disabled default, and sanitized diagnostics. Automated runs use mocked delivery and did not send mail. Owner has reported external Resend setup, but this repository session does not inspect Vercel settings or DNS. Keep `EMAIL_NOTIFICATIONS_ENABLED=false` until an owner verifies Production and Preview variables independently, verifies sender/domain and webhook, confirms Preview goes only to the safe test inbox, and approves a synthetic test. Do not automatically retry historical leads.

## Validation evidence

Final local validation results:

- `npm run lint`: pass, exit 0.
- `npm run typecheck`: pass, exit 0.
- `npm test`: pass, 250 passed, 1 skipped, 0 failed; Preview security smoke 3 passed. The skipped Redis test requires a dedicated isolated Redis fixture.
- `npm run test:e2e`: pass, 12 passed, 0 failed on the isolated local app. After the final service-image loading attribute change, the affected service-hero and industry-image tests were rerun: 2 passed.
- `npm run build`: pass, exit 0 with synthetic, isolated settings and `VERCEL_ENV=production` for Production robots output.
- `npm audit --audit-level=moderate`: pass, 0 vulnerabilities.
- `python scripts/verify-static-seo.py`: pass, exit 0; 22 metadata routes, 23 sitemap URLs, robots and sitemap HTTP 200.
- `git diff --check`: pass, exit 0; Git reported only line-ending conversion advisories.

## Weighted readiness score

**Provisional implementation readiness: 81/100. Production launch readiness is not established.** Points are withheld for items that require authenticated CMS fixtures, owner content approval, external account evidence, or Production observations.

| Category | Earned / available | Evidence and remaining risk |
| --- | ---: | --- |
| Engineering quality | 13 / 15 | All listed local lint/type/build/audit/test gates pass; isolated route smoke. One optional Redis fixture test is skipped. |
| Functional correctness | 12 / 15 | Unit/API and browser coverage; populated CMS create/edit/publish workflows not tested here. |
| Security and data protection | 14 / 15 | Security smoke, authorization, isolation, private caching and proof tests; protected hosted Preview browser access not independently exercised in this session. |
| SEO and crawlability | 12 / 15 | Static metadata/robots/sitemap checks and structured-data tests; the apex redirect is implemented but cannot be verified on Production until deployed; Search Console and live CMS sitemap are unverified. |
| Performance | 7 / 10 | Supplied authenticated Preview mobile median; TBT exceeds target, and no equivalent new-branch measurement exists. |
| Responsive UX and accessibility | 9 / 10 | Responsive Playwright coverage and prior 100 Lighthouse accessibility; manual assistive technology/zoom and CMS data states remain. |
| Content and corporate credibility | 6 / 10 | Source filler removed and proof remains gated; previously observed Production CMS placeholders require owner correction/approval. |
| Lead and email reliability | 8 / 10 | Durable workflow and diagnostics tested with mock delivery; provider configuration and real inbox delivery intentionally deferred. |

## Owner actions before Production launch

1. In the protected CMS, clear/correct the canonical override on the AI marketing article named above. Then inspect its public canonical and CMS sitemap entry after approved deployment. Review the contact-section heuristic and decide whether any copy is missing.
2. Review the historical service/blog records and fields listed in `docs/ADM-013-CONTENT-REMEDIATION.md`; replace only with approved source copy, preserve slugs unless a redirect is approved, and keep unapproved records unpublished.
3. After the code change is deployed through normal release approval, verify apex-to-www redirect behavior for representative nested paths and query strings. No DNS change is required by this PR.
4. In Google Search Console, verify the Domain property using the owner-managed DNS TXT process, submit `https://www.arazidigitalmedia.com/sitemap.xml` and `https://www.arazidigitalmedia.com/cms-sitemap.xml`, inspect representative canonical URLs and published CMS entries, then review Indexing, Crawl Stats, Core Web Vitals, and Performance reports. Record actual evidence; do not infer indexing from sitemap submission.
5. Before enabling notifications, verify the five required variables independently in the appropriate Vercel environments: `RESEND_API_KEY`, `EMAIL_FROM`, `EMAIL_REPLY_TO`, `ADMIN_NOTIFICATION_EMAIL`, and `EMAIL_NOTIFICATIONS_ENABLED`. Keep Preview delivery pinned to its explicit safe test inbox, verify webhook signing, then perform an owner-approved synthetic test. Enable Production only with separate owner approval.
6. After Preview deployment of the final commit, confirm the commit SHA, protection gate, noindex, authentication, representative CMS workflows, and responsive pages using isolated CMS test records. Do not use Production records for QA.

## Deployment, rollback, and release status

The change is code-only and requires no database migration. Rollback is a revert of the application commit/PR; do not roll back by editing Production records. PR #14 must merge before the dependent consolidated PR. Production deployment, CMS content edits, DNS, secrets, and real email remain owner-controlled.

**Release decision:** conditional/no-go for Production launch until owner CMS corrections and hosted Preview acceptance are complete. The code may be reviewed and merged in dependency order only after all required CI and Preview checks pass and the owner approves merge.
