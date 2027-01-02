import { createPublicMetadata, serializeJsonLd } from "@/lib/seo/metadata";
import { CANONICAL_SITE_URL } from "@/config/site";
import CompanyOverview from "@/components/about/CompanyOverview";
import { corporateFilm } from "@/components/about/company-content";

export const metadata = createPublicMetadata({
    title: "Our Company | Technology, Marketing, AI & Data | ADM",
    description: "Discover Arazi Digital Media, bringing technology, marketing, AI and data together to build what's next for the digital economy.",
    pathname: "/about",
    keywords: ["Arazi Digital Media", "Technology", "Marketing", "AI", "Data", "Digital Transformation"],
});

const video = {
    "@context": "https://schema.org",
    "@type": "VideoObject",
    "@id": `${CANONICAL_SITE_URL}/about#corporate-film`,
    name: corporateFilm.title,
    description: corporateFilm.description,
    url: corporateFilm.url,
    embedUrl: corporateFilm.embedUrl,
    thumbnailUrl: corporateFilm.thumbnailUrl,
    uploadDate: "2027-01-01",
    duration: "PT2M",
    inLanguage: "en",
    publisher: { "@id": `${CANONICAL_SITE_URL}/#organization` },
    isPartOf: { "@id": `${CANONICAL_SITE_URL}/about` },
};

export default function AboutPage() {
    return (
        <>
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(video) }} />
            <CompanyOverview />
        </>
    );
}
