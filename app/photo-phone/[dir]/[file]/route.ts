// ─── Phone copies of the photos ─────────────────────────────────────────────
// The lightbox opens a photo's original, up to 2400px and nearly 3 MB. A phone
// can't show that many pixels, so it gets a 1600px copy instead. The copies are
// made here at build time, with full colour resolution and the colour profile
// like the originals (scripts/optimize-photos.mjs), and none of the metadata.

import path from "path";
import sharp from "sharp";
import { SECTION_META } from "@/app/photography/data";
import { photoFiles } from "@/app/photography/getPhotos";

export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return SECTION_META.flatMap(({ dir }) => (dir ? photoFiles(dir).map((file) => ({ dir, file })) : []));
}

export async function GET(_: Request, { params }: { params: Promise<{ dir: string; file: string }> }) {
  const { dir, file } = await params;
  const copy = await sharp(path.join(process.cwd(), "public", "photography", dir, decodeURIComponent(file)))
    .rotate()
    .resize(1600, 1600, { fit: "inside", withoutEnlargement: true })
    .keepIccProfile()
    .jpeg({ quality: 88, chromaSubsampling: "4:4:4", mozjpeg: true })
    .toBuffer();
  return new Response(new Uint8Array(copy), {
    headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=0, must-revalidate" },
  });
}
