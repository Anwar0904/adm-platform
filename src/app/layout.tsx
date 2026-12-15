import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";
import QueryClientProviderWrapper from "@/components/QueryClientProviderWrapper";
import { CANONICAL_SITE_URL } from "@/config/site";
import { getRootRobotsMetadata } from "@/config/deployment-policy";
import { organizationAndWebsiteJsonLd } from "@/lib/seo/metadata";

export const metadata: Metadata = {
    metadataBase: new URL(CANONICAL_SITE_URL),
    title: {
        default: "Arazi Digital Media | Technology, Marketing, AI & Data",
        template: "%s | Arazi Digital Media",
    },
    description:
        "Arazi Digital Media brings together technology, marketing, AI and data to help organizations build digital products, reach audiences and make better use of information.",
    keywords: [
        "Arazi Digital Media",
        "technology company",
        "digital marketing",
        "search engine optimization",
        "software development",
        "artificial intelligence solutions",
        "workflow automation",
        "data analytics",
        "business intelligence",
    ],
    authors: [{ name: "Arazi Digital Media" }],
    creator: "Arazi Digital Media",
    publisher: "Arazi Digital Media",
    verification: {
        google: "2Vrpc5o8xq8NNajUgrM8GFAisW4WdLXtkliSC7Urk70",
    },
    robots: getRootRobotsMetadata(process.env.VERCEL_ENV),
    icons: {
        icon: "/favicon.ico",
    },
    openGraph: {
        type: "website",
        locale: "en_US",
        url: CANONICAL_SITE_URL,
        title: "Arazi Digital Media | Technology, Marketing, AI & Data",
        description:
            "Building What's Next for the Digital Economy. Arazi Digital Media brings together Technology, Marketing, AI and Data.",
        siteName: "Arazi Digital Media",
    },
    twitter: {
        card: "summary_large_image",
        title: "Arazi Digital Media | Technology, Marketing, AI & Data",
        description:
            "Building What's Next for the Digital Economy. Arazi Digital Media brings together Technology, Marketing, AI and Data.",
    },
};

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html
            lang="en"
            suppressHydrationWarning
            data-scroll-behavior="smooth"
        >
            <body className="app-shell">
                <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: organizationAndWebsiteJsonLd() }}
                />
                <QueryClientProviderWrapper>
                    {children}
                </QueryClientProviderWrapper>
                <Analytics />
            </body>
        </html>
    );
}
