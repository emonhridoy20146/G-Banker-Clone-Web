import { expect, test, type Page } from "@playwright/test";
import catalog from "../docs/api-contract/catalog/pages.json";

interface Entry {
  route: string | null;
  reportSlug?: string;
  inSidebar?: boolean;
}

/** Sidebar screens (reports are covered by the report engine test). */
const screens = (catalog as Entry[])
  .filter((e) => e.route && !e.reportSlug && e.inSidebar !== false && e.route !== "/select-office")
  .map((e) => e.route as string);

async function signIn(page: Page) {
  await page.goto("/login");
  await page.fill("#username", "0001");
  await page.fill("#password", "demo1234");
  await page.click("button[type=submit]");
  await expect(page.locator(".stat-row")).toBeVisible();
}

test("signs in and shows the dashboard", async ({ page }) => {
  await signIn(page);
  await expect(page.locator(".footer")).toContainText("Demo Micro Finance Society");
});

test("asks for an organization code only when asked to", async ({ page }) => {
  await page.goto("/login");
  await expect(page.locator("#orgCode")).toHaveCount(0);
  await page.click("text=Sign in with an organization code");
  await expect(page.locator("#orgCode")).toBeVisible();
});

test("every sidebar screen opens without errors", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(`${page.url()}: ${e.message}`));
  await signIn(page);
  for (const route of screens) {
    await page.goto(route);
    await expect(page.locator(".page-head, .stat-row").first(), route).toBeVisible();
    await expect(page.locator("text=This page is not built yet"), route).toHaveCount(0);
  }
  expect(errors).toEqual([]);
});

test("creates a record through a generic form", async ({ page }) => {
  await signIn(page);
  await page.goto("/setup/purposes/new");
  const inputs = page.locator("form input.form-control:not([readonly])");
  await inputs.nth(0).fill("E2E");
  await inputs.nth(1).fill("End-to-end purpose");
  await page.click("form button[type=submit]");
  await expect(page).toHaveURL(/\/setup\/purposes$/);
});

test("runs a report and shows its printable view", async ({ page }) => {
  await signIn(page);
  await page.goto("/reports/open/product-list");
  await page.click('main button:has-text("View")');
  await expect(page.locator(".report-table, table").first()).toBeVisible();
});

test("platform admin sees the organizations screen", async ({ page }) => {
  await signIn(page);
  await page.goto("/platform/organizations");
  await expect(page.locator("h1, .page-head").first()).toContainText("Organizations");
  await page.click('button:has-text("New Organization")');
  await expect(page.locator("text=Head office and first admin")).toBeVisible();
});
