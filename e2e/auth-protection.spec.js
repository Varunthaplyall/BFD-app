import { test, expect } from "@playwright/test";

test("signed-out users are redirected from /account to /login", async ({ page }) => {
  await page.goto("/account");
  await expect(page).toHaveURL(/\/login/);
});
