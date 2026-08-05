import { test, expect } from "@playwright/test";

test("home shows hero, featured products, and category links", async ({ page }) => {
  const response = await page.goto("/");
  expect(response?.status()).toBe(200);
  await expect(page.getByRole("link", { name: "Shop the catalog" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Featured" })).toBeVisible();
  await page.getByRole("link", { name: "T-Shirts" }).click();
  await expect(page).toHaveURL(/\/products\?category=t-shirts/);
});
