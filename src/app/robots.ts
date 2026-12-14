import type { MetadataRoute } from "next";
import { SITE_URL } from "@/config/site";
import { getRobotsRoute } from "@/config/deployment-policy";

export default function robots(): MetadataRoute.Robots {
    return getRobotsRoute(SITE_URL, process.env.VERCEL_ENV);
}
