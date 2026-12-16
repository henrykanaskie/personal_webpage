// Fits new photos under public/photography to 2400px on the long edge.
//
// Only a photo larger than that is touched, so a photo is encoded once, from the
// original export, and never again. The old build step re-encoded every JPEG in
// place on every build (sips at quality 85); each pass compounded the last, and
// after a few dozen builds the photos had 16px magenta blocks in every sky.
//
// Drop the full-size export into its folder and run `npm run optimize-photos`.
// Encoding keeps full colour resolution (4:4:4: subsampled chroma is what smears
// red rock and sunsets into blocks), the colour profile (some are Display P3) and
// the EXIF, which the photo panel reads.

import { readdir } from "node:fs/promises";
import { writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const ROOT = path.join(process.cwd(), "public", "photography");
const MAX = 2400;
const QUALITY = 92;

async function* walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(full);
    else if (/\.(jpe?g)$/i.test(entry.name)) yield full;
  }
}

let resized = 0;
for await (const file of walk(ROOT)) {
  const meta = await sharp(file).metadata();
  // Orientations 5 to 8 are stored sideways
  const [w, h] = (meta.orientation ?? 1) >= 5 ? [meta.height, meta.width] : [meta.width, meta.height];
  if (Math.max(w, h) <= MAX) continue;
  const out = await sharp(file)
    .rotate()
    .resize(MAX, MAX, { fit: "inside", withoutEnlargement: true })
    .keepMetadata()
    .jpeg({ quality: QUALITY, chromaSubsampling: "4:4:4", mozjpeg: true })
    .toBuffer();
  await writeFile(file, out);
  resized++;
  console.log(`${path.relative(process.cwd(), file)}: ${w}x${h} -> fit ${MAX}`);
}
console.log(resized ? `Resized ${resized} photo(s).` : "Every photo is already within size.");
