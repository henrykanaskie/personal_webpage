import type { Metadata } from "next";
import { buildSections } from "../getPhotos";
import { withoutRepeats } from "@/components/photo/utils";
import AllPhotosClient from "./AllPhotosClient";

export const metadata: Metadata = {
  title: "All photographs",
  description: "Every photograph by Henry Kanaskie on one page: portraits, nature, astrophotography, street, and automotive.",
};

export const dynamic = "force-static";

export default async function AllPhotosPage() {
  const sections = withoutRepeats(await buildSections()).filter((s) => s.photos.length > 0);
  return <AllPhotosClient sections={sections} />;
}
