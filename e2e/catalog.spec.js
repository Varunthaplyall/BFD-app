import { test, expect } from "@playwright/test";

test("catalog filters by category via the sidebar", async ({ page }) => {
  await page.goto("/products");
  await expect(page.getByRole("heading", { name: "Shop" })).toBeVisible();
  await page.getByRole("button", { name: "T-Shirts" }).click();
  await expect(page).toHaveURL(/category=t-shirts/);
});

test("catalog respects a category filter from the URL", async ({ page }) => {
  await page.goto("/products?category=jeans");
  await expect(page.getByRole("link", { name: /Slim Fit Jeans/ })).toBeVisible();
});

test("catalog sorts by price", async ({ page }) => {
  await page.goto("/products");
  await page.getByRole("combobox").selectOption("price-asc");
  await expect(page).toHaveURL(/sort=price-asc/);
});
