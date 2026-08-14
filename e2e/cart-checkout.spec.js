import { test, expect } from "@playwright/test";

test.describe("Cart and Checkout", () => {
  test("empty cart shows empty state", async ({ page }) => {
    await page.goto("/cart");
    await expect(page.getByText(/your cart is empty/i)).toBeVisible();
    await expect(page.getByRole("link", { name: /shop now/i })).toBeVisible();
  });

  test("add to cart from product page, shows badge, and cart page shows item", async ({ page }) => {
    // Go to a product page
    await page.goto("/products/classic-cotton-tee");

    // Select size and color
    await page.getByRole("button", { name: "M" }).click();
    await page.getByRole("button", { name: "black" }).click();

    // Add to cart
    await page.getByRole("button", { name: /add to cart/i }).click();

    // Should show "Added" briefly
    await expect(page.getByRole("button", { name: /added/i })).toBeVisible();

    // Cart badge in header should show 1
    await expect(page.getByRole("link", { name: /cart.*1/i })).toBeVisible();

    // Go to cart page
    await page.goto("/cart");
    await expect(page.getByText("Classic Cotton Tee")).toBeVisible();
    await expect(page.getByText("M / black")).toBeVisible();
    await expect(page.getByRole("link", { name: /cart.*1/i })).toBeVisible();
    await expect(page.getByRole("link", { name: /proceed to checkout/i })).toBeVisible();
  });

  test("cart quantity controls update the line", async ({ page }) => {
    await page.goto("/products/classic-cotton-tee");
    await page.getByRole("button", { name: "M" }).click();
    await page.getByRole("button", { name: "black" }).click();
    await page.getByRole("button", { name: /add to cart/i }).click();

    await page.goto("/cart");

    // Increase quantity
    await page.getByRole("button", { name: /increase quantity/i }).click();
    await expect(page.getByRole("listitem").getByText("2")).toBeVisible();

    // Decrease quantity
    await page.getByRole("button", { name: /decrease quantity/i }).click();
    await expect(page.getByRole("link", { name: /cart.*1/i })).toBeVisible();
  });

  test("remove item from cart", async ({ page }) => {
    await page.goto("/products/classic-cotton-tee");
    await page.getByRole("button", { name: "M" }).click();
    await page.getByRole("button", { name: "black" }).click();
    await page.getByRole("button", { name: /add to cart/i }).click();

    await page.goto("/cart");
    await page.getByRole("button", { name: /remove/i }).click();

    await expect(page.getByText("Classic Cotton Tee")).not.toBeVisible();
    await expect(page.getByText(/your cart is empty/i)).toBeVisible();
  });

  test("checkout requires login (redirects to /login with callbackUrl)", async ({ page }) => {
    await page.goto("/products/classic-cotton-tee");
    await page.getByRole("button", { name: "M" }).click();
    await page.getByRole("button", { name: "black" }).click();
    await page.getByRole("button", { name: /add to cart/i }).click();

    await page.goto("/checkout");

    // Should be redirected to login
    await expect(page).toHaveURL(/\/login\?callbackUrl=%2Fcheckout/);
  });

  test("full checkout flow: signup, add to cart, checkout, success", async ({ page }) => {
    test.setTimeout(60000);
    const email = `e2e-${Date.now()}@example.com`;

    // Signup
    await page.goto("/signup");
    await page.getByLabel(/name/i).fill("E2E Shopper");
    await page.getByLabel(/email/i).fill(email);
    await page.getByLabel(/password/i).fill("longenough");
    await page.getByRole("button", { name: /create account/i }).click();
    await expect(page).toHaveURL(/\/account$/);

    // Add item to cart
    await page.goto("/products/classic-cotton-tee");
    await page.getByRole("button", { name: "M" }).click();
    await page.getByRole("button", { name: "black" }).click();
    await page.getByRole("button", { name: /add to cart/i }).click();

    // Go to checkout
    await page.goto("/checkout");

    // Fill address form
    await page.getByLabel(/name/i).fill("Asha Sharma");
    await page.getByLabel(/address line 1/i).fill("12 MG Road");
    await page.getByLabel(/city/i).fill("Bangalore");
    await page.getByLabel(/state/i).fill("Karnataka");
    await page.getByLabel(/pin.?code/i).fill("560001");
    await page.getByLabel(/phone/i).fill("9876543210");

    // Place order
    await page.getByRole("button", { name: /place order/i }).click();

    // Should land on success page - wait for navigation
    await page.waitForURL(/\/checkout\/success/, { timeout: 10000 });
    await expect(page).toHaveURL(/\/checkout\/success/);
    await expect(page.getByText(/order placed/i)).toBeVisible();
    await expect(page.getByRole("link", { name: /view your orders/i })).toBeVisible();
  });

  test("checkout validation shows errors for required fields", async ({ page }) => {
    const email = `e2e-${Date.now()}@example.com`;

    await page.goto("/signup");
    await page.getByLabel(/name/i).fill("E2E Shopper");
    await page.getByLabel(/email/i).fill(email);
    await page.getByLabel(/password/i).fill("longenough");
    await page.getByRole("button", { name: /create account/i }).click();
    await expect(page).toHaveURL(/\/account$/);

    await page.goto("/products/classic-cotton-tee");
    await page.getByRole("button", { name: "M" }).click();
    await page.getByRole("button", { name: "black" }).click();
    await page.getByRole("button", { name: /add to cart/i }).click();

    await page.goto("/checkout");

    // Submit empty form
    await page.getByRole("button", { name: /place order/i }).click();

    // Should show validation error
    await expect(page.getByText(/name is required/i)).toBeVisible();
  });

  test("checkout validation for pincode format", async ({ page }) => {
    const email = `e2e-${Date.now()}@example.com`;

    await page.goto("/signup");
    await page.getByLabel(/name/i).fill("E2E Shopper");
    await page.getByLabel(/email/i).fill(email);
    await page.getByLabel(/password/i).fill("longenough");
    await page.getByRole("button", { name: /create account/i }).click();
    await expect(page).toHaveURL(/\/account$/);

    await page.goto("/products/classic-cotton-tee");
    await page.getByRole("button", { name: "M" }).click();
    await page.getByRole("button", { name: "black" }).click();
    await page.getByRole("button", { name: /add to cart/i }).click();

    await page.goto("/checkout");

    await page.getByLabel(/name/i).fill("Asha Sharma");
    await page.getByLabel(/address line 1/i).fill("12 MG Road");
    await page.getByLabel(/city/i).fill("Bangalore");
    await page.getByLabel(/state/i).fill("Karnataka");
    await page.getByLabel(/pin.?code/i).fill("12345");
    await page.getByLabel(/phone/i).fill("9876543210");

    await page.getByRole("button", { name: /place order/i }).click();

    await expect(page.getByText(/pincode must be 6 digits/i)).toBeVisible();
  });
});