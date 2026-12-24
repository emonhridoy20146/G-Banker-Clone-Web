import { defineConfig } from "@playwright/test";

/**
 * Browser tests against the mock API (`npm run mock`) and a production build of the app.
 * `npm run e2e` starts both. PW_CHROMIUM may point at an installed Chromium instead of Playwright's own.
 */
export default defineConfig({
  testDir: "e2e",
  timeout: 60_000,
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  reporter: process.env.CI ? [["github"], ["list"]] : "list",
  use: {
    baseURL: "http://localhost:3000",
    trace: "off",
    launchOptions: process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {},
  },
  webServer: [
    { command: "node mock/server.mjs", port: 4000, reuseExistingServer: !process.env.CI },
    { command: "npm run start", port: 3000, reuseExistingServer: !process.env.CI, timeout: 120_000 },
  ],
});
