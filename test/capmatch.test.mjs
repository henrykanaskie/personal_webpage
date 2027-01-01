import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { bestMatch, scoreChoice } from "../lib/capMatch.ts";

// Solved by the Python solver: scripts/cap-match/cases.py
const cases = JSON.parse(readFileSync(new URL("./fixtures/capmatch.json", import.meta.url), "utf8"));

for (const kind of ["published", "lifted"])
  test(`the browser's answers match the Python solver's on ${cases.length} drawers (${kind})`, () => {
    assert.equal(cases.length, 200);
    for (const { drawer, target, error, [kind]: python } of cases) {
      const ours = bestMatch(drawer, target, error, { published: kind === "published" });
      const where = `${drawer} for ${target} ± ${error}`;
      // Different parts can tie, so it's the score that has to agree, and Python's parts have to earn it
      assert.equal(ours?.score ?? null, python?.score ?? null, where);
      if (python) assert.equal(scoreChoice(python.parts, target, error).score, python.score, where);
    }
  });

test("an empty drawer has no answer", () => {
  assert.equal(bestMatch([], 10, 1), null);
});
