import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { CURRENT_ROLE, ROLES, roleDates } from "../lib/profile.ts";
import { PROJECTS } from "../lib/projects.ts";
import { CS_SECTIONS, LINKS } from "../lib/site.ts";

// What the site says about Henry has to stay true as time passes.

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const month = (s) => {
  const [m, y] = s.split(" ");
  assert.ok(MONTHS.includes(m) && /^20\d\d$/.test(y), `"${s}" should look like "Sep 2026"`);
  return +y * 12 + MONTHS.indexOf(m);
};
const now = new Date();
const thisMonth = now.getFullYear() * 12 + now.getMonth();

/** What's wrong with a list of roles, in words. */
function problems(roles) {
  const out = [];
  for (const r of roles) {
    if (r.current && r.end) out.push(`${r.id} is current but has an end date`);
    if (!r.current && !r.end) out.push(`${r.id} is over but has no end date`);
    if (r.end && month(r.end) > thisMonth) out.push(`${r.id} has ended in the future`);
    if (r.start && month(r.start) > thisMonth) out.push(`${r.id} has started in the future`);
    if (r.start && r.end && month(r.start) > month(r.end)) out.push(`${r.id} ends before it starts`);
  }
  return out;
}

test("no role is both current and over", () => {
  assert.equal(ROLES.filter((r) => r.current).length, 1, "exactly one role should be `current: true`");
  assert.deepEqual(problems(ROLES), []);
  assert.ok(roleDates(CURRENT_ROLE).endsWith("Present"));
});

test("the check notices a role left current after it ended", () => {
  const stale = ROLES.map((r) => (r.current ? { ...r, end: r.start } : r));
  assert.deepEqual(problems(stale), [`${CURRENT_ROLE.id} is current but has an end date`]);
});

/** Every file whose words a visitor can read. */
const sources = ["app", "components", "lib"].flatMap((dir) =>
  readdirSync(dir, { recursive: true, encoding: "utf8" })
    .filter((f) => /\.(tsx?|json)$/.test(f))
    .map((f) => `${dir}/${f}`),
);

test("nothing that was corrected has come back", () => {
  const wrong = [/Salem/, /M\.S\. (in )?(Artificial|AI)/, /before kickoff/, /Monte Carlo/, /I'm joining Daimler/, /\b(800|120|80|33|23|40)% /, /—/];
  for (const file of sources) {
    const text = readFileSync(file, "utf8");
    // Comments aren't on the page, and CSS percentages aren't claims
    const words = text.replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, "").replace(/\d+% \d|(gradient|linear|circle|ellipse|color-mix|inset)[^;\n]*/g, "");
    for (const w of wrong) assert.doesNotMatch(words, w, `${file} says ${w}`);
  }
});

test("every address inside the site leads somewhere", () => {
  const chapters = readdirSync("public/photography");
  assert.ok(chapters.length);
  const ids = new Set([...CS_SECTIONS, ...PROJECTS.map((p) => p.id)]);
  assert.equal(ids.size, CS_SECTIONS.length + PROJECTS.length, "two things on /cs share an address");
  const pages = new Set(["/", "/cs", "/resume", "/photography", "/photography/all", "/photography/about"]);
  for (const id of readFileSync("app/photography/data.ts", "utf8").matchAll(/^\s+id: "(.+)",/gm)) pages.add(`/photography/${id[1]}`);
  for (const file of sources.filter((f) => f.endsWith(".tsx"))) {
    for (const [, to] of readFileSync(file, "utf8").matchAll(/href(?:=|: )"(\/[^"]*)"/g)) {
      const [path, hash] = to.split("#");
      assert.ok(pages.has(path) || existsSync(`public${path}`), `${file} links to ${to}`);
      if (hash) assert.ok(ids.has(hash), `${file} links to ${to}`);
    }
  }
  assert.ok(existsSync(`public${LINKS.resumePdf}`));
});

test("every project card has a picture, words for it, and its own drawing", () => {
  const drawings = JSON.parse(readFileSync("svgs/drawings.json", "utf8")).drawings;
  for (const p of PROJECTS) {
    assert.ok(existsSync(`public${p.picture}`), `${p.id}: no ${p.picture}`);
    assert.ok(p.pictureAlt.length > 20, `${p.id}: its picture needs describing`);
    assert.ok(drawings[p.drawing] && existsSync(`svgs/${p.drawing}Paths.ts`), `${p.id}: no drawing ${p.drawing}`);
  }
  assert.equal(new Set(PROJECTS.map((p) => p.drawing)).size, PROJECTS.length, "two cards share a drawing");
  assert.equal(new Set(PROJECTS.map((p) => p.picture)).size, PROJECTS.length, "two cards share a picture");
});

test("outside links work", { skip: !process.env.LINKS && "set LINKS=1 to ask the network" }, async () => {
  const urls = PROJECTS.flatMap((p) => [p.repo, p.site]).filter(Boolean).concat(LINKS.github);
  const bad = [];
  await Promise.all(
    urls.map(async (u) => {
      const r = await fetch(u, { redirect: "follow", signal: AbortSignal.timeout(15_000) }).catch((e) => ({ status: String(e.cause?.code ?? e.message) }));
      if (r.status !== 200) bad.push(`${u}: ${r.status}`);
    }),
  );
  assert.deepEqual(bad, []);
});
