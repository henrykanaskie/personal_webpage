import { expect, test, type Page } from "@playwright/test";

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

test("the resume opens over the page and Escape closes it", async ({ page }) => {
  await page.goto("/cs");
  await page.getByRole("button", { name: "Resume", exact: true }).first().click();
  const resume = page.getByRole("dialog", { name: "Resume" });
  await expect(resume.getByRole("link", { name: "Download PDF" })).toHaveAttribute("href", /\.pdf$/);
  await page.keyboard.press("Escape");
  await expect(resume).toHaveCount(0);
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
