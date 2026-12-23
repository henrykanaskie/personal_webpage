import assert from "node:assert/strict";
import test from "node:test";
import { isEmail, tooLong, validateContact } from "../lib/contact.ts";
import { contactEmailHtml, oneLine } from "../lib/contactEmail.ts";

const good = { name: "Ada", email: "ada@example.com", subject: "Hello", message: "Hi there" };

test("a filled-in form passes", () => {
  assert.deepEqual(validateContact(good), {});
});

test("every field is required", () => {
  const errors = validateContact({ name: " ", email: "", subject: "", message: "\n" });
  assert.deepEqual(Object.keys(errors).sort(), ["email", "message", "name", "subject"]);
});

test("a very long address is refused quickly", () => {
  const start = performance.now();
  assert.equal(isEmail("a@" + ".".repeat(200_000) + "@"), false);
  assert.ok(performance.now() - start < 100);
});

test("fields have a longest length", () => {
  assert.deepEqual(tooLong({ ...good, message: "m".repeat(10_000) }), {});
  assert.ok(tooLong({ ...good, message: "m".repeat(10_001) }).message);
  assert.ok(validateContact({ ...good, subject: "s".repeat(201) }).subject);
});

test("the email escapes markup and keeps the subject on one line", () => {
  const html = contactEmailHtml({ ...good, message: '<img src="x">' }, "v");
  assert.ok(html.includes("&lt;img src=&quot;x&quot;&gt;"));
  assert.equal(oneLine("a\r\nBcc: b"), "a Bcc: b");
});
