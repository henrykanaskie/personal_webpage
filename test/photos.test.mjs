import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import test from "node:test";
import { SECTION_META } from "../app/photography/data.ts";
import { blankSerials } from "../scripts/photo-serials.mjs";

const ROOT = new URL("../public/photography/", import.meta.url);

test("every chapter in the photography menu has photos", () => {
  const nav = readFileSync(new URL("../components/PhotographyFilmStripNav.tsx", import.meta.url), "utf8");
  const linked = [...nav.matchAll(/href: "\/photography\/([\w-]+)"/g)].map((m) => m[1]).filter((id) => id !== "about" && id !== "all");
  assert.ok(linked.length > 0);
  for (const id of linked) {
    const dir = new URL(`${SECTION_META.find((s) => s.id === id)?.dir}/`, ROOT);
    assert.ok(existsSync(dir) && readdirSync(dir).some((f) => /\.(jpe?g|png|webp)$/i.test(f)), `${id} has no photos`);
  }
});

test("no published photo carries a serial number", () => {
  for (const file of readdirSync(ROOT, { recursive: true })) {
    if (!/\.jpe?g$/i.test(file)) continue;
    assert.equal(blankSerials(readFileSync(new URL(encodeURI(file), ROOT))), false, `${file}: run npm run optimize-photos`);
  }
});
