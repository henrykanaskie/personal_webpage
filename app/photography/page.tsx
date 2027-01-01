import type { Metadata } from "next";
import { buildSections } from "./getPhotos";
import PhotoGalleryClient from "./PhotoGalleryClient";

export const metadata: Metadata = {
  title: "Photography",
  description: "Photographs by Henry Kanaskie: portraits, landscapes, the night sky, streets, and cars.",
};

export const dynamic = "force-static";

export default async function PhotographyPage() {
  const sections = await buildSections();
  return <PhotoGalleryClient sections={sections} />;
}
