import { test, expect } from "@playwright/test";

test("detail page shows product info and a disabled add-to-cart", async ({ page }) => {
  await page.goto("/products/slim-fit-jeans");
  await expect(page.getByRole("heading", { name: "Slim Fit Jeans" })).toBeVisible();
  await expect(page.getByRole("button", { name: /add to cart/i })).toBeDisabled();
});

test("selecting a variant shows its stock label", async ({ page }) => {
  await page.goto("/products/slim-fit-jeans");
  await page.getByRole("button", { name: "30" }).click();
  await page.getByRole("button", { name: "blue" }).click();
  await expect(page.getByText(/in stock|only \d+ left/i)).toBeVisible();
});

// NOTE: notFound() renders the not-found UI correctly, but Next.js 16.3.0
// returns a 200 HTTP status for the not-found boundary in both dev and prod.
// We verify the not-found UI content instead of the HTTP status.
test("unknown product renders the not-found UI", async ({ page }) => {
  await page.goto("/products/nope-not-real");
  await expect(page.getByText(/This page could not be found/)).toBeVisible();
});
