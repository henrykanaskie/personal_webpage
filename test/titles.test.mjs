import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { LIQUID_WORDS } from "../lib/liquidTitles.ts";
import { EDUCATION, ROLES } from "../lib/profile.ts";
import { PROJECTS } from "../lib/projects.ts";

// A card title with a word that isn't on the sheet falls back to plainer metal,
// and a sheet drawn at the wrong size shows the wrong words. Neither throws.

test("every card title's words are on the chrome sheet", () => {
  const titles = [...PROJECTS.map((p) => p.title), ...ROLES.map((r) => r.title), EDUCATION.school];
  const missing = titles.flatMap((t) => t.split(" ")).filter((w) => !(w in LIQUID_WORDS));
  assert.deepEqual(missing, [], "run scripts/liquid-titles/render.py with 'cards'");
});

test("the page draws the sheet at the size it was rendered", () => {
  const [w, h] = JSON.parse(readFileSync("scripts/liquid-titles/sizes.json", "utf8")).cards.sheet;
  const css = readFileSync("app/globals.css", "utf8").match(/cards-light\.webp\) var\(--x\) var\(--y\) \/ ([\d.]+)em ([\d.]+)em/);
  assert.deepEqual([+css[1], +css[2]], [w, h]);
});
