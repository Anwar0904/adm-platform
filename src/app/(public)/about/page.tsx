import { createPublicMetadata } from "@/lib/seo/metadata";

import CompanyOverview from "@/components/about/CompanyOverview";

export const metadata = createPublicMetadata({
    title: "Our Company | Arazi Digital Media",
    description: "Arazi Digital Media brings together Technology, Marketing, AI and Data as connected capabilities.",
    pathname: "/about",
    openGraphDescription: "Explore Arazi Digital Media's connected Technology, Marketing, AI and Data capabilities.",
});

export default function AboutPage() {
    return <CompanyOverview />;
}
