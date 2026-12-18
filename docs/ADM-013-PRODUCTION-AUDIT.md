# ADM-013 public Production audit

**Audit date:** 2026-12-18  
**Origin:** `https://www.arazidigitalmedia.com`  
**Method:** unauthenticated, same-origin public GET/HEAD requests only. No Production database, protected endpoint, credentials, or CMS mutation was used. Results below describe Production before this PR is deployed; code changes here do not correct existing CMS records.

## Coverage and result

The read-only auditor fetched 29 public pages seeded from the homepage and both sitemaps (28 distinct sitemap URLs), then discovered public article and service links. It reported 52 findings: 49 directly observed markup/accessibility defects and 3 items classified for editorial review. It found zero failed internal-link checks in its bounded checks. The separate Production static SEO smoke passed its 13 metadata routes; `robots.txt` and `sitemap.xml` returned HTTP 200. It did not inspect personal data returned by the public testimonials API.

## Confirmed public CMS content defects

| Severity | Exact public URL | Observed evidence | Owner correction |
| --- | --- | --- | --- |
| High | <https://www.arazidigitalmedia.com/services/web-development> | Service body identifies itself as dummy data for API checking and asks readers to ignore it. It is a published CMS route. | Replace the `Content` field with owner-approved service copy. Review short description and SEO fields. Keep the slug unless an owner-approved permanent redirect is prepared. |
| High | <https://www.arazidigitalmedia.com/blogs/building-rest-apis-with-nextjs-16> | Published article body contains “Add enough words here so reading time is calculated properly” and sentence-repetition instructions. | Replace `Content` with an owner-authored article; review excerpt and SEO fields. Keep published only if approved copy is ready. |
| High | <https://www.arazidigitalmedia.com/blogs/the-new-digital-economy-why-technology-marketing-ai-and-data-must-work-togethe> | H1 ends with `Togethe`; document `<title>` is “One major deployment issue to keep in mind,” unrelated to the H1. | Owner corrects `Title`, article copy, excerpt and SEO title/description. Review canonical override and retain only an approved destination. Do not change the slug without a permanent redirect and internal-link plan. |

The checks classify these as observed public values; the editorial replacement and publication status remain owner decisions. Exact CMS field instructions are in [`ADM-013-CONTENT-REMEDIATION.md`](ADM-013-CONTENT-REMEDIATION.md).

## Confirmed structural accessibility defects

### Duplicate main landmarks

The live pages returned more than one `<main>` landmark at these URLs:

- `/about/leadership-governance` — 2
- `/about/leadership-governance/leadership-board` — 3
- `/about/leadership-governance/executive-committee` — 3
- `/about/leadership-governance/management-committee` — 3
- `/services` — 2
- `/services/technology`, `/services/marketing`, `/services/ai`, `/services/data` — 2 each
- `/blogs` — 2
- `/privacy-policy`, `/terms`, `/cookies` — 2 each
- `/services/digital-marketing`, `/services/app-development`, `/services/web-development` — 2 each

The shared public layout retains the single main landmark and skip-link target. Nested route wrappers, including loading and error fallbacks, were changed to neutral containers.

### Heading hierarchy skips

The audit detected an H1-to-H3 jump at:

- `/services` — “Technology · Marketing · AI · Data”
- `/services/technology`, `/services/marketing`, `/services/ai`, `/services/data` — decorative “Built” label
- `/industries` — “AI-Driven Solutions” decorative card label
- `/contact` — “Free Strategy Call” promotional label
- `/consultation` — capability cards beginning with “Technology”
- `/faqs` — FAQ question headings without a section heading
- The three article details below — “Table of Contents”
- `/services/digital-marketing`, `/services/app-development`, `/services/web-development` — decorative “Built” label

Source fixes promote semantic section headings where appropriate, use text elements for decorative labels, and provide a visually hidden FAQ section heading without changing the visual layout.

### Missing accessible names

Each of these article pages had five icon-only links and one icon-only button without an accessible name:

- `/blogs/the-new-digital-economy-why-technology-marketing-ai-and-data-must-work-togethe`
- `/blogs/building-rest-apis-with-nextjs-16`
- `/blogs/beyond-chatbots-how-agentic-ai-is-rewriting-the-rules-of-digital-marketing-in-2026`

Shared article controls now have explicit labels; external share links also use `noopener noreferrer`.

## Source-only public-proof control defect

The public `/api/public/testimonials` handler called a query path that ignored the existing `testimonialEvidence: false` approval flag. The homepage data service also queried testimonials despite `homepageTestimonials: false`. The public page itself was hidden, but direct API callers could still receive records. This was verified by source tracing; the Production endpoint was not queried to avoid collecting personal information. Both service paths now return no testimonial records while their approval flags are off, with regression tests that assert no database query occurs.

The portfolio approval route continues to require its existing traceable approval workflow; this PR additionally blocks approval when explicit placeholder text is present.

## Review items and limits

- The title/H1 mismatch above is an editorial defect requiring owner-approved replacement metadata.
- External HTTPS editorial canonicals remain supported; the public auditor reports them for review rather than rejecting them. Existing canonical and pagination behavior is preserved.
- The audit did not assess factual accuracy of all business prose, testimonial consent documents, visual contrast, keyboard flows, mobile layout, or client-side browser behavior. The auditor does not fetch external links or authenticate to CMS.
- The site’s displayed editorial content remains unchanged until the owner corrects the three existing records in the authorized CMS workflow.
