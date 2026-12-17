// Production redirects the apex host to www; metadata and sitemap URLs must
// use the same destination to avoid split canonical signals.
export const CANONICAL_SITE_URL = "https://www.arazidigitalmedia.com";
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? CANONICAL_SITE_URL;
export const CAREERS_CANONICAL_URL = `${CANONICAL_SITE_URL}/careers`;

export const publicRoutes = {
    home: "/",
    services: "/services",
    portfolio: "/portfolio",
    industries: "/industries",
    blogs: "/blogs",
    careers: "/careers",
    contact: "/contact",
    consultation: "/consultation",
    team: "/team",
    testimonials: "/testimonials",
    faqs: "/faqs",
    privacyPolicy: "/privacy-policy",
    terms: "/terms",
    cookies: "/cookies",
} as const;
