// Draws the resume's pages as pictures for the resume pop-up on phones, which
// can't show a PDF inside a page. Runs before every build, so the pictures
// always match public/Kanaskie_Henry_Resume.pdf; run it by hand
// (npm run resume-pages) after changing the PDF to see it in dev.
import { PDFiumLibrary } from "@hyzyla/pdfium";
import { readFile, writeFile } from "node:fs/promises";
import sharp from "sharp";

const WIDTH = 1600;
const root = new URL("../", import.meta.url);
const library = await PDFiumLibrary.init();
const pdf = await library.loadDocument(await readFile(new URL("public/Kanaskie_Henry_Resume.pdf", root)));
const pages = [];
for (const page of pdf.pages()) {
  const scale = WIDTH / page.getOriginalSize().originalWidth;
  const picture = await page.render({
    scale,
    render: ({ data, width, height }) =>
      sharp(data, { raw: { width, height, channels: 4 } }).flatten({ background: "#fff" }).webp({ quality: 82 }).toBuffer({ resolveWithObject: true }).then((r) => {
        pages.push({ src: `/resume-page-${pages.length + 1}.webp`, width: r.info.width, height: r.info.height });
        return r.data;
      }),
  });
  await writeFile(new URL(`public${pages.at(-1).src}`, root), picture.data);
}
pdf.destroy();
library.destroy();
await writeFile(new URL("lib/resumePages.json", root), JSON.stringify(pages, null, 2) + "\n");
console.log(`resume: ${pages.length} page picture(s)`);
