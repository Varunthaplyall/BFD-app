import { test, expect } from "@playwright/test";

// Signup/login hit the real dev Atlas DB and bcrypt hashing; running these
// serially avoids contention that can make the dev server slow past timeouts.
test.describe.configure({ mode: "serial" });

function uniqueEmail() {
  return `e2e-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;
}

test("signup auto-signs-in and lands on the account page", async ({ page }) => {
  const email = uniqueEmail();
  await page.goto("/signup");
  await page.getByLabel(/name/i).fill("E2E Shopper");
  await page.getByLabel(/email/i).fill(email);
  await page.getByLabel(/password/i).fill("longenough");
  await page.getByRole("button", { name: /create account/i }).click();

  await expect(page).toHaveURL(/\/account$/);
  await expect(page.getByText(email)).toBeVisible();
  await expect(page.getByRole("link", { name: /account/i })).toBeVisible();
});

test("login with the wrong password shows an error", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel(/email/i).fill(`nobody-${Date.now()}@example.com`);
  await page.getByLabel(/password/i).fill("definitely-wrong");
  await page.getByRole("button", { name: /log in/i }).click();

  await expect(page.getByText(/invalid email or password/i)).toBeVisible();
  await expect(page).toHaveURL(/\/login/);
});

test("a signed-in user is redirected away from /login and sees empty orders", async ({ page }) => {
  const email = uniqueEmail();
  await page.goto("/signup");
  await page.getByLabel(/name/i).fill("E2E Shopper");
  await page.getByLabel(/email/i).fill(email);
  await page.getByLabel(/password/i).fill("longenough");
  await page.getByRole("button", { name: /create account/i }).click();
  await expect(page).toHaveURL(/\/account$/);

  await page.goto("/login");
  await expect(page).toHaveURL(/\/account$/);

  await page.goto("/account/orders");
  await expect(page.getByText(/haven't placed any orders yet/i)).toBeVisible();
});

test("sign-out returns to the login page and clears the session", async ({ page }) => {
  const email = uniqueEmail();
  await page.goto("/signup");
  await page.getByLabel(/name/i).fill("E2E Shopper");
  await page.getByLabel(/email/i).fill(email);
  await page.getByLabel(/password/i).fill("longenough");
  await page.getByRole("button", { name: /create account/i }).click();
  await expect(page).toHaveURL(/\/account$/);

  await page.getByRole("button", { name: /sign out/i }).click();
  await expect(page).toHaveURL(/\/login/);
  await expect(page.getByRole("link", { name: /login/i })).toBeVisible();

  await page.goto("/account");
  await expect(page).toHaveURL(/\/login/);
});
