import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";
import { liveChapters } from "./photography/getPhotos";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const chapters = liveChapters().map((id) => `/photography/${id}`);
  return ["", "/cs", "/resume", "/photography", "/photography/all", "/photography/about", ...chapters].map((path) => ({ url: SITE_URL + path }));
}
