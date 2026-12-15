import { connection } from "next/server";

import CareersPage from "@/components/careers/CareersPage";
import { createPublicMetadata } from "@/lib/seo/metadata";
import CareerService from "@/services/career.service";

export const metadata = createPublicMetadata({
  title: "Careers at ADM | Build What's Next for the Digital Economy",
  description: "Explore careers at Arazi Digital Media. Discover our work across technology, marketing, AI and data, and find genuine opportunities to work with ADM.",
  pathname: "/careers",
  openGraphDescription: "Explore careers at Arazi Digital Media and discover our work across technology, marketing, AI and data.",
  image: "/home/team.jpeg",
});

export default async function CareersRoute() {
  await connection();
  const careers = await CareerService.getPublicCareers();

  return <CareersPage careers={careers} />;
}
