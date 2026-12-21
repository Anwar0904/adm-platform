# Search Console verification checklist

This checklist is owner-operated. It does not change DNS, site configuration, CMS records, or credentials.

1. In Google Search Console, verify the existing Domain property for `arazidigitalmedia.com`. If only a URL-prefix property is available, select `https://www.arazidigitalmedia.com/`, the configured canonical origin.
2. Confirm the Production home page and representative `/about`, `/services`, `/industries`, `/blogs`, `/contact`, and `/consultation` URLs are indexable and use the `www` canonical origin.
3. Submit or refresh both `https://www.arazidigitalmedia.com/sitemap.xml` and `https://www.arazidigitalmedia.com/cms-sitemap.xml`. Check that sitemap fetches succeed and submitted URL counts are plausible.
4. Use URL Inspection on one published service, published industry, and published article. Confirm the indexed canonical matches the page canonical and the page has no `noindex` directive.
5. Confirm the seven imported industry drafts remain absent from the public API, detail pages and CMS sitemap until their content owners approve and publish them.
6. Confirm the protected Vercel Preview still returns `noindex` and is not submitted as a Production sitemap.
7. Review Page Indexing and Enhancements reports after recrawl. Resolve only verified canonical, crawl, structured-data or server errors; do not request indexing for unapproved draft content.
