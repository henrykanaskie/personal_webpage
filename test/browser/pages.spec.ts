import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { LEAD, PROJECTS } from "../../lib/projects";
import { HEADLINE } from "../../lib/profile";

const PAGES = ["/", "/cs", "/resume", "/photography", "/photography/all", "/photography/about", "/photography/astrophotography"];

test("the first projects are on the page, the rest behind a button, and a link opens the right one", async ({ page }) => {
  await page.goto("/cs");
  const last = PROJECTS[PROJECTS.length - 1];
  for (const p of PROJECTS.slice(0, LEAD)) await expect(page.locator(`#${p.id}`)).toBeVisible();
  await expect(page.locator(`#${last.id}`)).toBeHidden();
  await page.getByText(`Show ${PROJECTS.length - LEAD} more projects`).click();
  await expect(page.locator(`#${last.id}`)).toBeVisible();
  await page.getByText("Show fewer projects").click();
  await expect(page.locator(`#${last.id}`)).toBeHidden();

  await page.goto("/resume");
  await page.goto(`/cs#${last.id}`);
  await expect(page.locator(`#${last.id}`)).toBeInViewport();
  await page.goto("/resume");
  await page.getByRole("link", { name: PROJECTS[1].title }).click();
  await expect(page.locator(`#${PROJECTS[1].id}`)).toBeInViewport();
  await page.goBack();
  await expect(page).toHaveURL("/resume");
});

test("a card's bubbles say more and link out", async ({ page }) => {
  await page.goto("/cs#capacitor-matching");
  const first = PROJECTS.slice(0, LEAD).find((p) => p.repo)!;
  const robot = PROJECTS.slice(0, LEAD).find((p) => !p.repo)!;
  await page.getByRole("button", { name: `About ${first.title}` }).click();
  await expect(page.getByText(first.about)).toBeVisible();
  await expect(page.getByRole("link", { name: `GitHub: ${first.title}` })).toHaveAttribute("href", first.repo!);
  const both = PROJECTS.find((p) => p.site)!;
  await page.getByRole("button", { name: `Links for ${both.title}` }).click();
  await expect(page.getByRole("link", { name: `Live Site: ${both.title}` })).toHaveAttribute("href", both.site!);
  await page.getByRole("button", { name: `About ${robot.title}` }).click();
  await expect(page.getByText("The code is private.")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByText("The code is private.")).toBeHidden();
});

test("cards side by side line up", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/cs");
  await page.getByText(/Show \d+ more projects/).click();
  for (const pair of [0, 2, 4, 6, 8, 10, 12].map((i) => PROJECTS.slice(i, i + 2))) {
    const at = await Promise.all(
      pair.map(async (p) => {
        const card = page.locator(`#${p.id}`);
        const [pic, button] = [await card.locator("img").boundingBox(), await card.getByRole("button", { name: `About ${p.title}` }).boundingBox()];
        return { pic: Math.round(pic!.y), button: Math.round(button!.y + button!.height) };
      }),
    );
    expect(Math.abs(at[0].pic - at[1].pic), `pictures of ${pair.map((p) => p.id)}`).toBeLessThanOrEqual(1);
    expect(Math.abs(at[0].button - at[1].button), `buttons of ${pair.map((p) => p.id)}`).toBeLessThanOrEqual(6);
  }
});

test("opening a card's bubble leaves the card beside it alone", async ({ page }) => {
  await page.goto("/cs#capacitor-matching");
  const beside = page.locator("#trashbot [data-card]");
  const atRest = () => beside.evaluate((el) => getComputedStyle(el).transform); // measured once it has finished arriving
  await page.waitForTimeout(1500);
  await expect.poll(atRest).toBe("none");
  const before = (await beside.boundingBox())!.height;
  await page.getByRole("button", { name: "About Capacitor Matching" }).click();
  await page.waitForTimeout(1500);
  await expect.poll(atRest).toBe("none");
  expect(Math.abs((await beside.boundingBox())!.height - before)).toBeLessThan(2);
});

test("cards that are put away leave nothing on the page", async ({ page }) => {
  await page.goto("/cs#experience");
  await page.waitForTimeout(5000);
  await page.mouse.wheel(0, 10);
  await page.waitForTimeout(800);
  // The bare paper between the title and the first job: the same with the put-away cards there and gone
  const clip = { x: 240, y: 20, width: 420, height: 60 };
  await page.addStyleTag({ content: "[data-furniture], header { visibility: hidden !important }" });
  await page.waitForTimeout(600);
  // the picture once the page is at rest: two in a row the same
  const atRest = async () => {
    let last = await page.screenshot({ clip });
    await expect(async () => {
      const next = await page.screenshot({ clip });
      const same = next.equals(last);
      last = next;
      expect(same).toBe(true);
    }).toPass({ intervals: [300], timeout: 10000 });
    return last;
  };
  const withThem = await atRest();
  await page.evaluate(() => document.querySelector(".more-projects > :not(summary)")!.remove());
  await page.mouse.wheel(0, 1);
  await page.waitForTimeout(800);
  await page.mouse.wheel(0, -1);
  await page.waitForTimeout(800);
  expect(withThem.equals(await atRest())).toBe(true);
});

test("the capacitor demo opens from its card and solves, by keyboard too", async ({ page }) => {
  await page.goto("/cs#capacitor-matching");
  await page.getByRole("button", { name: "Try it" }).focus();
  await page.keyboard.press("Enter");
  const demo = page.getByRole("dialog", { name: "Try the capacitor solver" });
  await demo.getByRole("button", { name: "Run solver" }).focus();
  await page.keyboard.press("Enter");
  await expect(demo).toContainText("13.75 pF");
  await demo.getByLabel("Target (pF)").fill("999999");
  await expect(demo).toContainText("Still using 13.81");
  await page.keyboard.press("Escape");
  await expect(demo).toBeHidden();
});

test("every photograph is on one page, a click from the gallery", async ({ page }) => {
  await page.goto("/photography");
  await page.getByRole("link", { name: /See all \d+ photos/ }).click();
  await expect(page).toHaveURL("/photography/all");
  await page.getByRole("navigation", { name: "Jump to a chapter" }).getByRole("link", { name: "Astrophotography" }).click();
  await expect(page.locator("#astrophotography")).toBeInViewport();
});

test("the words on a chapter stand out from the page", async ({ page }) => {
  for (const scheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto("/photography/astrophotography");
    const contrast = await page.getByText(/^20 s, f/).or(page.getByText(/^Next chapter/)).evaluateAll((els) => {
      const lum = (c: string) => {
        const [r, g, b] = c.match(/[\d.]+/g)!.map(Number).map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      const bg = lum(getComputedStyle(document.body).backgroundColor);
      return els.map((el) => {
        const t = lum(getComputedStyle(el).color);
        return (Math.max(t, bg) + 0.05) / (Math.min(t, bg) + 0.05);
      });
    });
    expect(contrast.length).toBeGreaterThan(1);
    for (const c of contrast) expect(c, scheme).toBeGreaterThan(4.5);
  }
});

test("the gallery can be started without scrolling", async ({ page }) => {
  await page.goto("/photography");
  const before = await page.evaluate(() => scrollY);
  await page.getByRole("button", { name: /fly through/ }).click();
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(before + 100);
});

test("with scripts off, the words are still there", async ({ browser, baseURL }) => {
  const page = await (await browser.newContext({ javaScriptEnabled: false, baseURL })).newPage();
  await page.goto("/cs");
  await expect(page.getByText(HEADLINE.replace(/'/g, "’")).or(page.getByText(HEADLINE)).first()).toBeVisible();
  for (const p of PROJECTS) {
    if (PROJECTS.indexOf(p) === LEAD) await page.getByText(/Show \d+ more projects/).click();
    const line = page.getByText(p.line);
    await expect(line).toBeVisible();
    // nothing around it is waiting, see-through, for a script
    expect(await line.evaluate((el) => { let o = 1; for (let e: Element | null = el; e; e = e.parentElement) o *= +getComputedStyle(e).opacity; return o; })).toBe(1);
  }
});

for (const scheme of ["light", "dark"] as const)
  test(`no page fails the accessibility scan (${scheme})`, async ({ browser, baseURL }) => {
    test.setTimeout(150_000);
    const page = await (await browser.newContext({ colorScheme: scheme, reducedMotion: "reduce", baseURL })).newPage();
    const found: string[] = [];
    for (const path of PAGES) {
      expect((await page.goto(path))!.status(), path).toBe(200);
      if (path === "/cs") await page.getByText(/Show \d+ more projects/).click();
      await page.waitForTimeout(1500);
      const { violations } = await new AxeBuilder({ page }).analyze();
      for (const v of violations) found.push(`${path} ${v.impact} ${v.id}: ${v.nodes.slice(0, 3).map((n) => `${n.target} ${n.any[0]?.message ?? ""}`.slice(0, 220)).join(" | ")}`);
    }
    expect(found).toEqual([]);
  });

test("nothing is wider than the screen", async ({ page }) => {
  for (const width of [320, 390, 820, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    for (const path of PAGES) {
      await page.goto(path);
      const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      expect(over, `${path} at ${width}`).toBeLessThanOrEqual(0);
      // ... and no title runs off it, even where the page hides what would
      const cut = await page.locator("main h1:visible, main h2:visible").evaluateAll((els) =>
        els.filter((el) => { const r = document.createRange(); r.selectNodeContents(el); return r.getBoundingClientRect().right > innerWidth; }).map((el) => el.textContent),
      );
      expect(cut, `${path} at ${width}`).toEqual([]);
      // ... and no picture or paragraph either
      const off = await page.locator("main img:visible, main p:visible").evaluateAll((els) =>
        els.filter((el) => { const r = el.getBoundingClientRect(); return !el.closest("[aria-hidden=true]") && r.width > 0 && (r.left < -1 || r.right > innerWidth + 1); }).map((el) => (el.getAttribute("alt") ?? el.textContent)?.slice(0, 40)),
      );
      if (path === "/cs" || path === "/resume") expect(off, `${path} at ${width}`).toEqual([]);
    }
  }
});

test("the index names the section in view, however fast the scroll", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/cs");
  await page.waitForTimeout(600);
  for (const y of [6000, -6000, 6000, -9000]) for (let i = 0; i < 6; i++) await page.mouse.wheel(0, y / 6);
  await page.waitForTimeout(1000);
  await expect(page.getByRole("button", { name: "Go to About" })).toHaveAttribute("aria-current", "true");
  await expect(page.locator("[data-furniture] span", { hasText: /^about$/ })).toBeVisible();
});

test("Back returns to the same place on a long page", async ({ page }) => {
  await page.goto("/photography/all");
  await page.mouse.wheel(0, 1500);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(1000);
  await page.waitForTimeout(300);
  const before = await page.evaluate(() => scrollY);
  await page.locator("header a[href='/photography/about']").first().dispatchEvent("click");
  await expect(page).toHaveURL("/photography/about");
  await page.waitForTimeout(800);
  expect(await page.evaluate(() => scrollY)).toBe(0);
  await page.goBack();
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(before);
});

test("Back returns to the same place when the page was scrolled before its scripts arrived", async ({ page }) => {
  let release = () => {};
  const held = new Promise<void>((r) => (release = r));
  await page.route("**/_next/static/**/*.js", async (route) => {
    await held;
    await route.continue();
  });
  await page.goto("/photography/all", { waitUntil: "commit" });
  await page.locator("main img, img").nth(12).waitFor({ state: "attached" });
  await page.mouse.wheel(0, 1500);
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(1500);
  release();
  await page.waitForLoadState("networkidle");
  await page.locator("header a[href='/photography/about']").first().dispatchEvent("click");
  await expect(page.getByRole("heading", { name: "Photographer" })).toBeVisible();
  await page.waitForTimeout(600);
  await page.goBack();
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(1500);
});

test("a reload keeps the reader's place", async ({ page }) => {
  for (const path of ["/resume", "/photography/all"]) {
    await page.goto(path);
    await page.mouse.wheel(0, 900);
    await expect.poll(() => page.evaluate(() => scrollY), path).toBe(900);
    await page.reload();
    await expect.poll(() => page.evaluate(() => scrollY), path).toBe(900);
  }
});

test("Back goes between chapters within All photos", async ({ page }) => {
  await page.goto("/photography/all");
  const y = () => page.evaluate(() => Math.round(scrollY));
  const go = async (name: string) => {
    await page.locator("main a[href*='#']", { hasText: name }).first().dispatchEvent("click");
    await page.waitForTimeout(1500);
    return y();
  };
  const astro = await go("Astrophotography");
  const auto = await go("Automotive");
  expect(auto).toBeGreaterThan(astro + 200);
  await page.goBack();
  await expect.poll(y).toBe(astro);
  await page.goBack();
  await expect.poll(y).toBe(0);
  // and the link still leads to its chapter, not to wherever the reader last was there
  await go("Astrophotography");
  await page.mouse.wheel(0, 700);
  await page.waitForTimeout(500);
  await go("Automotive");
  expect(await go("Astrophotography")).toBe(astro);
});

test("on paper: every project, no buttons and no index", async ({ page }) => {
  await page.goto("/cs");
  await page.emulateMedia({ media: "print" });
  await expect(page.getByText(/Show \d+ more projects/)).toBeHidden();
  await expect(page.getByRole("button", { name: "Go to About" })).toBeHidden();
  await expect(page.getByText(PROJECTS[PROJECTS.length - 1].line)).toBeVisible();
});
