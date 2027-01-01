import { defineConfig } from "@playwright/test";

// Browser tests against a production build: npm run build, then npm run test:browser.
// SITE=http://... runs them against a server that's already up.
const url = process.env.SITE ?? "http://localhost:3210";

export default defineConfig({
  testDir: "test/browser",
  fullyParallel: true,
  workers: 3,
  timeout: 30_000,
  use: { baseURL: url, viewport: { width: 1280, height: 800 } },
  webServer: process.env.SITE ? undefined : { command: "npx next start -p 3210", url, reuseExistingServer: false },
});
