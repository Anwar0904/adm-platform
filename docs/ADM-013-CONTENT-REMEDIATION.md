# ADM-013 Production CMS content corrections

This is an owner-operated checklist. The audit that informed it used public HTTPS GET requests only; no Production database, credentials, or records were accessed or changed. Do not apply replacement copy below unless the content owner approves the final text.

**Freshness:** The first three findings below are historical public observations and may already have been corrected. A later read-only Production audit on 2026-12-19 observed updated Web Development and article content. Recheck the current public page and CMS record before making any edit. That audit did verify the separate canonical issue in section 4 below.

The reusable auditor can be run from the repository root with `python scripts/audit-public-content.py --check-internal-links --format both`. It starts from the public sitemaps and same-origin navigation, applies bounded GET/HEAD requests, and performs no CMS writes. JSON separates directly observed defects from content that needs editorial review.

## 1. Web Development service

- **Record:** published service whose slug is `web-development`.
- **Public URL:** <https://www.arazidigitalmedia.com/services/web-development>
- **Verified defect:** the public service body says it is dummy data for API checking and asks readers to ignore it.
- **CMS fields:** edit **Content** and inspect **Short description**, **SEO title**, and **SEO description** for any test copy. Replace the body with owner-approved Web Development service information; do not publish generated placeholder copy.
- **Status:** keep its current status during editing. If approved copy is not ready, an authorized owner may use the CMS status control to unpublish it after reviewing navigation and sitemap effects.
- **Slug/redirect:** keep `web-development` unless the owner approves a URL change. If it changes, add a permanent redirect from the current URL and update internal links before publishing the new URL.
- **Verify:** save in the approved CMS workflow; open the public URL and inspect the rendered page, title, description, canonical, and sitemap entry. Confirm test language is absent.

## 2. Building REST APIs with Next.js 16 article

- **Record:** published blog slug `building-rest-apis-with-nextjs-16`.
- **Public URL:** <https://www.arazidigitalmedia.com/blogs/building-rest-apis-with-nextjs-16>
- **Verified defect:** the body instructs an editor to add enough words for reading-time calculation and repeat filler text.
- **CMS fields:** replace **Content** with an owner-authored technical article. Review **Excerpt**, **SEO title**, and **SEO description** for editorial accuracy. The title can remain only if it accurately describes the approved article.
- **Status:** leave published only if the owner has approved substantive article copy; otherwise use the existing authorized unpublish/draft workflow.
- **Slug/redirect:** preserve the slug if the REST API topic remains. If the topic or slug changes, approve a permanent redirect and update internal links first.
- **Verify:** inspect the rendered article, table of contents and heading anchors, metadata, canonical, and CMS sitemap after saving.

## 3. Digital Economy article

- **Record:** published blog slug `the-new-digital-economy-why-technology-marketing-ai-and-data-must-work-togethe`.
- **Public URL:** <https://www.arazidigitalmedia.com/blogs/the-new-digital-economy-why-technology-marketing-ai-and-data-must-work-togethe>
- **Verified defects:** its H1 ends in “Togethe”; its document title is “One major deployment issue to keep in mind”; its article body includes reading-time test filler.
- **CMS fields:** owner-review **Title**, **Content**, **Excerpt**, **SEO title**, **SEO description**, and **Canonical URL**. Correct the typo and make the document title/SEO title describe the approved article. Replace the body with approved article copy. If the current canonical override was not explicitly approved, clear it to the site-generated canonical; retain only an intentional, owner-approved canonical destination.
- **Suggested metadata:** derive title, excerpt, and description from the owner-approved article subject. No replacement corporate claims or article copy are proposed here.
- **Status:** keep published only if approved article content is ready; otherwise use the authorized CMS status workflow.
- **Slug/redirect:** do not change the existing slug automatically. If an owner-approved corrected slug is desired, add a permanent redirect from the exact current URL and update all internal links and the sitemap before removing the old route.
- **Verify:** check public H1, `<title>`, description, Open Graph title, canonical, article body, internal links, and sitemap last-modified value.

## 4. Agentic AI in Digital Marketing article canonical

- **Record:** published blog slug `beyond-chatbots-how-agentic-ai-is-rewriting-the-rules-of-digital-marketing-in-2026`.
- **Public URL:** <https://www.arazidigitalmedia.com/blogs/beyond-chatbots-how-agentic-ai-is-rewriting-the-rules-of-digital-marketing-in-2026>
- **Verified defect (2026-12-19 public GET):** its canonical points to `https://www.arazidigitalmedia.com/`, the homepage, rather than the article. The application now falls back to the article URL when a same-site CMS override points to a different path.
- **CMS field:** inspect **Canonical URL**. Clear the override to use the self-canonical, unless the content owner has documented and approved a different external canonical for this exact article.
- **Status and slug:** do not change publication status or slug to resolve this canonical issue.
- **Verify:** after the approved application change is deployed and the record is corrected, inspect `<link rel="canonical">`, Open Graph URL, article JSON-LD URL, and `/cms-sitemap.xml`. Confirm all article identities use the approved destination and no Production QA record was created.

## Owner approval and safety

- A content owner must approve all article/service copy and any status, title, canonical, or slug changes.
- Do not add client names, testimonials, outcomes, certifications, locations, history, or other claims without documentary approval and the existing proof/consent controls.
- Preserve current slugs unless the owner separately approves the redirect plan.
- Use the normal CMS in its protected, authorized environment. Confirm the target environment before saving and do not use Production for QA.
