import { connection } from "next/server";

import CareersPage from "@/components/careers/CareersPage";
import { createPublicMetadata } from "@/lib/seo/metadata";
import CareerService from "@/services/career.service";
import type { PublicCareerListing } from "@/services/career.service";

export const metadata = createPublicMetadata({
  title: "Careers at ADM | Build What's Next for the Digital Economy",
  description: "Explore careers at Arazi Digital Media. Discover our work across technology, marketing, AI and data, and find genuine opportunities to work with ADM.",
  pathname: "/careers",
  openGraphDescription: "Explore careers at Arazi Digital Media and discover our work across technology, marketing, AI and data.",
  image: "/home/team.jpeg",
});

export default async function CareersRoute() {
  await connection();
  let careers: PublicCareerListing[] = [];
  let databaseUnavailable = false;

  try {
    careers = await CareerService.getPublicCareers();
  } catch (error) {
    const isDatabaseUnavailable =
      typeof error === "object" &&
      error !== null &&
      "statusCode" in error &&
      error.statusCode === 503;

    if (!isDatabaseUnavailable) throw error;

    console.error("Unable to load public careers (database unavailable).");
    databaseUnavailable = true;
  }

  return <CareersPage careers={careers} databaseUnavailable={databaseUnavailable} />;
}
