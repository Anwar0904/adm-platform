import { createPublicMetadata } from "@/lib/seo/metadata";

import SustainabilityPage from "@/components/sustainability/SustainabilityPage";

const description =
    "Explore Arazi Digital Media's perspective on responsible technology, people, environmental awareness and continuous improvement.";

export const metadata = createPublicMetadata({
    title: "Sustainability | Arazi Digital Media",
    description,
    pathname: "/about/sustainability",
});

export default function SustainabilityRoute() {
    return <SustainabilityPage />;
}
