import { test, expect } from "@playwright/test";

test("home page responds 200 and renders the placeholder", async ({ page }) => {
  const response = await page.goto("/");
  expect(response?.status()).toBe(200);
  await expect(
    page.getByRole("heading", { name: /store coming soon/i })
  ).toBeVisible();
});
