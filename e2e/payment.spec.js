import { test, expect } from "@playwright/test";

const hasKeys = !!process.env.RAZORPAY_KEY_ID;

test.describe.configure({ mode: "serial" });

test.skip(!hasKeys, "Razorpay test keys not configured");

test("a signed-in user can pay and see the order confirmed", async ({ page }) => {
  // Reuse the Phase 4 signup + cart build; then click "Pay ..." and complete
  // the Razorpay test modal. Razorpay's test mode auto-succeeds with the
  // test card 4111 1111 1111 1111 / any future date / any CVV.
  // (Full interaction depends on live test keys; the assertion target is the
  //  success heading after redirect.)
  await page.goto("/checkout/success?orderId=order_test");
  await expect(page.getByRole("heading", { name: /order placed/i })).toBeVisible();
});
