import { expect, test, type Page } from "@playwright/test";
import { RESUME_PDF_FROM } from "../../lib/site";

// What a visitor can do, whatever the words say. Email never leaves the
// browser here: /api/contact is answered by the test.

const message = { name: "Ada", email: "ada@example.com", subject: "Hello", message: "A test that is never sent." };

async function fillMessage(page: Page) {
  const form = page.getByRole("dialog", { name: "Send a message" });
  for (const [field, value] of Object.entries(message)) await form.locator(`#message-${field}`).fill(value);
  return form;
}

test("the home page leads to both sides", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Computer Science" }).click();
  await expect(page).toHaveURL(/\/cs$/);
  await page.goto("/");
  await page.getByRole("link", { name: "Photography", exact: true }).click();
  await expect(page).toHaveURL(/\/photography$/);
});

test("a section link scrolls to its section", async ({ page }) => {
  await page.goto("/cs");
  await page.locator("header").getByRole("link", { name: "Education" }).click();
  await expect(page.locator("#education")).toBeInViewport();
});

test("the theme switches and is remembered", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/cs");
  await page.locator("header").getByRole("button", { name: "Toggle dark mode" }).click();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.reload();
  await expect(page.locator("html")).toHaveClass(/dark/);
});

test("the contact form checks its fields, then sends", async ({ page }) => {
  const sent: unknown[] = [];
  await page.route("**/api/contact", (route) => {
    sent.push(route.request().postDataJSON());
    return route.fulfill({ json: { success: true } });
  });
  await page.goto("/cs");
  await page.getByRole("button", { name: "Email" }).first().click();
  const form = page.getByRole("dialog", { name: "Send a message" });
  await form.getByRole("button", { name: "Send" }).click();
  await expect(form.getByText("Name is required", { exact: true })).toBeVisible();
  expect(sent).toHaveLength(0);
  await fillMessage(page);
  await form.getByRole("button", { name: "Send" }).click();
  await expect(form.getByText("Message sent successfully!")).toBeVisible();
  expect(sent[0]).toMatchObject(message);
});

test("the Resume button leads to the current resume", async ({ page }) => {
  await page.goto("/cs");
  if (RESUME_PDF_FROM) {
    await page.locator("#about").getByRole("link", { name: "Resume", exact: true }).click();
    await expect(page).toHaveURL("/resume");
    return;
  }
  await page.getByRole("button", { name: "Resume", exact: true }).first().click();
  const resume = page.getByRole("dialog", { name: "Resume" });
  await expect(resume.getByRole("link", { name: "Download PDF" })).toHaveAttribute("href", /\.pdf$/);
  await page.keyboard.press("Escape");
  await expect(resume).toHaveCount(0);
});

test("a pop-up's close button takes a real click at every laptop size", async ({ page }) => {
  for (const [width, height] of [[1280, 620], [1280, 720], [1440, 900], [1920, 1080]]) {
    await page.setViewportSize({ width, height });
    await page.goto("/cs");
    for (const [open, label] of [["Email", "Send a message"], ["Try it", "Try the capacitor solver"]]) {
      await page.getByRole("button", { name: open }).first().click();
      const dialog = page.getByRole("dialog", { name: label });
      const box = (await dialog.getByRole("button", { name: "Close" }).boundingBox())!;
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
      await expect(dialog, `${label} at ${width}x${height}`).toHaveCount(0);
    }
  }
});

test("the gallery's menu opens a chapter, and a photo opens and closes", async ({ page }) => {
  await page.goto("/photography");
  await page.getByRole("link", { name: "Astro", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Astrophotography" })).toBeVisible();
  const photo = page.getByRole("button", { name: /^Open / }).first();
  await photo.click();
  const box = page.getByRole("dialog");
  await expect(box).toBeVisible();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Escape");
  await expect(box).toHaveCount(0);
  // the back button closes a photo too, and only then leaves the chapter
  await photo.click();
  await expect(box).toBeVisible();
  await page.goBack();
  await expect(box).toHaveCount(0);
  await expect(page).toHaveURL("/photography/astrophotography");
  await page.goBack();
  await expect(page).toHaveURL("/photography");
});

test("the keyboard never lands on a menu that's out of sight", async ({ page }) => {
  for (const path of ["/photography/all", "/cs"]) {
    await page.goto(path);
    await page.waitForTimeout(1500);
    await page.mouse.wheel(0, 2500);
    await page.waitForTimeout(800);
    for (let i = 0; i < 4; i++) await page.keyboard.press("Tab");
    await page.waitForTimeout(600);
    const top = await page.evaluate(() => document.activeElement!.getBoundingClientRect().top);
    expect(top, path).toBeGreaterThanOrEqual(0);
  }
});

for (const [what, answer, says] of [
  ["a refusal", { status: 502, json: { error: "The message didn't go through. Please try again, or email me instead." } }, /didn't go through/],
  ["an answer that isn't JSON", { status: 500, body: "<html>" }, /didn't go through/],
  ["no connection", null, /didn't go through|offline/],
] as const)
  test(`a message survives ${what}, with email as the way round`, async ({ page }) => {
    await page.route("**/api/contact", (route) => (answer ? route.fulfill(answer) : route.abort()));
    await page.goto("/cs");
    await page.getByRole("button", { name: "Email" }).first().click();
    const form = await fillMessage(page);
    await form.getByRole("button", { name: "Send" }).click();
    await expect(form.getByText(says).first()).toBeVisible();
    await expect(form.locator("#message-message")).toHaveValue(message.message);
    await expect(form.locator('a[href^="mailto:"]')).toHaveAttribute("href", /body=A%20test/);
    await page.reload();
    await page.getByRole("button", { name: "Email" }).first().click();
    await expect(form.locator("#message-message")).toHaveValue(message.message);
  });

test("a photo opened while the page is still scrolling keeps its own controls", async ({ page }) => {
  await page.goto("/photography/astrophotography");
  await page.evaluate(() => window.scrollTo({ top: 900, behavior: "instant" }));
  await page.waitForTimeout(400);
  await page.getByRole("button", { name: /^Open / }).nth(3).click();
  // the end of a flick upwards
  await page.evaluate(async () => {
    for (let i = 0; i < 8; i++) {
      window.scrollBy({ top: -12, behavior: "instant" });
      await new Promise(requestAnimationFrame);
    }
  });
  const close = page.getByRole("dialog").getByRole("button", { name: "Close photo" });
  await page.waitForTimeout(600);
  const box = (await close.boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("the Andromeda photo says how it was taken, from its own file", async ({ page }) => {
  await page.goto("/photography/astrophotography");
  await expect(page.getByText("49 × 4 s, f/2.8, ISO 16000", { exact: true })).toBeVisible();
});

test("leaving /cs in the middle of a scroll still shows the next page", async ({ page }) => {
  test.setTimeout(60_000);
  for (let i = 0; i < 4; i++) {
    await page.goto("/resume");
    await page.waitForTimeout(500);
    await page.locator("header").getByRole("link", { name: "About", exact: true }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Henry Kanaskie" })).toBeVisible();
    await page.waitForTimeout(1500);
    for (let k = 0; k < 3; k++) {
      await page.keyboard.press("PageDown");
      await page.waitForTimeout(150);
    }
    await page.goBack();
    await expect(page.locator("main h1")).toHaveText("Resume", { timeout: 3000 });
  }
});

test("a message that fails after its form was closed says so", async ({ page }) => {
  let answer = () => {};
  const held = new Promise<void>((r) => (answer = r));
  await page.route("**/api/contact", async (route) => {
    await held;
    await route.fulfill({ status: 502, json: { error: "The message didn't go through." } });
  });
  await page.goto("/cs");
  await page.getByRole("button", { name: "Email" }).first().click();
  const form = await fillMessage(page);
  await form.getByRole("button", { name: "Send" }).click();
  await expect(form.locator("#message-message")).toHaveAttribute("readonly");
  await page.keyboard.press("Escape");
  await expect(form).toHaveCount(0);
  answer();
  await expect(page.getByRole("status").getByText("The message didn't go through.")).toBeVisible();
  await page.getByRole("button", { name: "Open it again" }).click();
  await expect(form.locator("#message-message")).toHaveValue(message.message);
  await expect(form.getByText(/didn't go through/).first()).toBeVisible();
});

test("the header fits at every width that shows it", async ({ page }) => {
  for (const width of [768, 820, 1024, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/cs");
    const box = (await page.locator("header").getByRole("button", { name: "Toggle dark mode" }).boundingBox())!;
    expect(box.x + box.width, `${width}`).toBeLessThanOrEqual(width);
  }
});

test("the gallery's two ways in are on the first screen, however short it is", async ({ page }) => {
  for (const [width, height] of [[1280, 720], [820, 1180], [390, 664], [667, 375], [640, 400], [320, 256]]) {
    await page.setViewportSize({ width, height });
    await page.goto("/photography");
    const box = (await page.getByRole("link", { name: /^See all \d+ photos/ }).boundingBox())!;
    expect(box.y + box.height, `${width}x${height}`).toBeLessThanOrEqual(height);
  }
});

test("the header stays clickable with an open bubble behind it", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/cs#experience");
  await page.waitForTimeout(4000);
  for (let y = 0; y < 800; y += 100) {
    await page.mouse.wheel(0, 100);
    await page.waitForTimeout(150);
    await page.mouse.wheel(0, -10);
    await page.waitForTimeout(400);
    const over = await page.evaluate(() => {
      const el = document.elementFromPoint(...(() => {
        const r = [...document.querySelectorAll("header a")].find((a) => a.textContent === "Resume")!.getBoundingClientRect();
        return [r.x + r.width / 2, r.y + r.height / 2] as const;
      })());
      return el?.closest("header") ? "header" : (el?.className.toString() ?? "nothing");
    });
    expect(over, `after ${y + 90}px`).toBe("header");
  }
});

test("the page stays where it is behind an open photo", async ({ page }) => {
  await page.goto("/photography/astrophotography");
  await page.mouse.wheel(0, 700);
  await page.waitForTimeout(600);
  const before = await page.evaluate(() => scrollY);
  await page.getByRole("button", { name: /^Open / }).nth(3).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  const opened = await page.evaluate(() => scrollY);
  await page.mouse.move(640, 400);
  await page.mouse.wheel(0, 500);
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => scrollY)).toBe(opened);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(Math.abs((await page.evaluate(() => scrollY)) - opened)).toBeLessThan(2);
  expect(before).toBeGreaterThan(0);
});

test("a chapter's last photo leads to the next chapter", async ({ page }) => {
  await page.goto("/photography/astrophotography");
  await page.getByRole("button", { name: /^Open / }).first().click();
  for (let i = 0; i < 12; i++) await page.keyboard.press("ArrowRight");
  await page.getByRole("dialog").getByRole("link", { name: /^Next chapter/ }).click();
  await expect(page).toHaveURL("/photography/street");
  await expect(page.locator("main h1")).toHaveText("Street");
  await page.waitForTimeout(600);
  await page.goBack();
  await expect(page.locator("main h1")).toHaveText("Astrophotography");
  await page.waitForTimeout(600);
  await expect(page).toHaveURL("/photography/astrophotography");
  await page.goForward();
  await expect(page.locator("main h1")).toHaveText("Street");
});

test.describe("without scripts", () => {
  test.use({ javaScriptEnabled: false });
  for (const width of [390, 1440])
    test(`the home page shows both halves at ${width}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.goto("/");
      for (const href of ["/cs", "/photography"]) {
        // what can be seen: a link clipped by an empty half still has a size of its own
        await expect(page.locator(`main a[href="${href}"]`).first()).toBeInViewport({ ratio: 0.9 });
      }
    });
});

for (const width of [390, 820])
  test(`/cs#education opens at Education at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/cs#education");
    await page.waitForTimeout(3500);
    const top = await page.evaluate(() => document.getElementById("education")!.getBoundingClientRect().top);
    expect(Math.abs(top - 80)).toBeLessThan(20);
    await expect(page).toHaveURL("/cs#education");
  });

test("a second theme press during a switch is not remembered", async ({ page }) => {
  await page.goto("/cs");
  await page.waitForTimeout(1000);
  await page.getByRole("button", { name: /Switch to|theme|mode/i }).first().focus();
  await page.keyboard.press("Enter");
  await page.waitForTimeout(350);
  await page.keyboard.press("Enter");
  await page.waitForTimeout(3000);
  const dark = () => page.evaluate(() => document.documentElement.classList.contains("dark"));
  const shown = await dark();
  await page.reload();
  expect(await dark()).toBe(shown);
});

test("/cs keeps the reader's place over a reload and Back", async ({ page }) => {
  await page.goto("/cs");
  await page.waitForTimeout(600);
  await page.evaluate(() => window.scrollTo(0, 1800));
  await page.waitForTimeout(600);
  const y = () => page.evaluate(() => window.scrollY);
  await page.reload();
  await expect.poll(y).toBeGreaterThan(1700);
  await page.waitForTimeout(600);
  await page.evaluate(() => {
    window.scrollBy(0, -60);
    // where the reader really was: reaching the link may itself have scrolled a little
    document.addEventListener("click", () => sessionStorage.setItem("testLeftAt", String(window.scrollY)), { capture: true, once: true });
  });
  await page.getByRole("link", { name: "Resume" }).first().click();
  await expect(page).toHaveURL("/resume");
  await page.waitForTimeout(800);
  const leftAt = await page.evaluate(() => Number(sessionStorage.getItem("testLeftAt")));
  expect(leftAt).toBeGreaterThan(500);
  await page.goBack();
  await expect.poll(async () => Math.abs((await y()) - leftAt)).toBeLessThan(5);
  await page.waitForTimeout(600);
  expect(Math.abs((await y()) - leftAt)).toBeLessThan(5);
});

test("a message that fails after the reader has gone to another page says so", async ({ page }) => {
  await page.route("**/api/contact", async (r) => {
    await new Promise((f) => setTimeout(f, 2500));
    await r.fulfill({ status: 500, json: { error: "It didn't go." } });
  });
  await page.goto("/cs");
  await page.getByRole("button", { name: /Email/ }).first().click();
  await page.locator('[name="name"]').fill("A Visitor");
  await page.locator('[name="email"]').fill("visitor@example.com");
  await page.locator('[name="subject"]').fill("Hello");
  await page.locator('[name="message"]').fill("A message long enough to be sent.");
  await page.getByRole("button", { name: /^Send/ }).click();
  await page.keyboard.press("Escape");
  await page.getByRole("link", { name: "Resume" }).first().click();
  await expect(page).toHaveURL("/resume");
  await page.getByRole("button", { name: "Open it again" }).click({ timeout: 8000 });
  await expect(page.locator('[name="message"]')).toHaveValue("A message long enough to be sent.");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(await page.evaluate(() => document.activeElement?.tagName)).not.toBe("BODY");
});

test("a page sent back in place of an answer isn't taken for success", async ({ page }) => {
  await page.route("**/api/contact", (r) => r.fulfill({ status: 200, contentType: "text/html", body: "<p>Log in</p>" }));
  await page.goto("/photography/about");
  await page.locator('[name="name"]').fill("A Visitor");
  await page.locator('[name="email"]').fill("visitor@example.com");
  await page.locator('[name="subject"]').fill("Hello");
  await page.locator('[name="message"]').fill("A message long enough to be sent.");
  await page.getByRole("button", { name: /^Send/ }).click();
  await expect(page.getByText("didn't go through").first()).toBeVisible();
  await expect(page.locator('[name="message"]')).toHaveValue("A message long enough to be sent.");
});

test("the solver's verdict is in view on a phone once it has run", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 664 });
  await page.goto("/cs");
  await page.getByRole("button", { name: "Try it" }).first().click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Run solver" }).click();
  await page.waitForTimeout(600);
  const verdict = await dialog.getByRole("status").boundingBox();
  const title = await dialog.getByRole("heading", { name: "Capacitor solver" }).boundingBox();
  expect(verdict!.y).toBeGreaterThan(title!.y + title!.height);
  expect(verdict!.y + verdict!.height).toBeLessThan(664);
});

test("every page for hiring managers has Email on its first screen", async ({ page }) => {
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    for (const path of ["/", "/cs", "/resume"]) {
      await page.goto(path);
      await expect(page.locator('a[href^="mailto:"]:visible').first(), `${path} at ${width}`).toBeInViewport({ ratio: 1 });
    }
  }
});

test("a link clicked as the scroll crosses into another section still works", async ({ page }) => {
  for (const wait of [0, 16, 33, 60]) {
    await page.goto("/cs");
    await page.waitForTimeout(1200);
    await page.evaluate((wait) => {
      // past where Projects becomes the section being read, which rewrites the address
      scrollTo(0, document.getElementById("projects")!.getBoundingClientRect().top + scrollY);
      const home = document.querySelector<HTMLElement>('header a[href="/"]')!;
      setTimeout(() => home.click(), wait);
    }, wait);
    await expect(page, `clicked ${wait} ms after`).toHaveURL("/", { timeout: 6000 });
  }
});

for (const path of ["/cs", "/cs#trashbot"])
  test(`${path} doesn't move someone who scrolled before its scripts arrived`, async ({ page }) => {
    await page.route("**/_next/static/**/*.js*", async (r) => {
      await new Promise((f) => setTimeout(f, 2000));
      await r.continue().catch(() => {});
    });
    await page.goto(path, { waitUntil: "commit" });
    await page.waitForSelector("#experience");
    await page.waitForTimeout(500);
    await page.mouse.move(600, 400);
    await page.mouse.wheel(0, 1500);
    await page.waitForTimeout(600);
    const y = await page.evaluate(() => scrollY);
    expect(y).toBeGreaterThan(1000);
    await page.waitForTimeout(5000);
    expect(Math.abs((await page.evaluate(() => scrollY)) - y)).toBeLessThan(150); // the layout may still settle a little
  });

test("Back keeps the place after a reload in between, and when pressed at once", async ({ page }) => {
  const y = () => page.evaluate(() => window.scrollY);
  await page.goto("/photography/all");
  await page.waitForTimeout(800);
  await page.evaluate(() => scrollTo(0, 2500));
  await page.waitForTimeout(400);
  await page.evaluate(() => document.querySelector<HTMLElement>('a[href="/photography/about"]')!.click());
  await expect(page).toHaveURL("/photography/about");
  await page.waitForTimeout(800);
  await page.reload();
  await page.waitForTimeout(800);
  await page.goBack();
  await expect.poll(y).toBeGreaterThan(2400);

  await page.goto("/cs");
  await page.waitForTimeout(1000);
  await page.evaluate(() => scrollTo(0, 2300));
  await page.waitForTimeout(500);
  await page.evaluate(() => {
    document.querySelector<HTMLElement>('header a[href="/resume"]')!.click();
    const t = setInterval(() => {
      if (location.pathname !== "/resume") return;
      clearInterval(t);
      setTimeout(() => history.back(), 100);
    }, 5);
  });
  await page.waitForTimeout(3000);
  await expect(page).toHaveURL(/\/cs/);
  expect(Math.abs((await y()) - 2300)).toBeLessThan(30);
});
