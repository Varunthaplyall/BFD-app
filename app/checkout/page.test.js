import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import CheckoutPage from "./page.js";
import { CartProvider } from "@/components/CartProvider.js";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

vi.mock("@/components/RazorpayCheckout.js", () => ({
  default: () => <button type="button">Pay now</button>,
}));

const items = [
  { productId: "64f000000000000000000001", slug: "classic-cotton-tee", name: "Classic Cotton Tee", price: 799, image: "/placeholders/p1.svg", size: "M", color: "black", qty: 2, stock: 5 },
];

describe("CheckoutPage", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  it("renders nothing when cart is empty (redirects in real app)", () => {
    render(
      <CartProvider>
        <CheckoutPage />
      </CartProvider>
    );
    // Page returns null when cart is empty (after INIT sets items to [])
    expect(screen.queryByRole("button", { name: /place order/i })).not.toBeInTheDocument();
  });

  it("shows order summary and address form when cart has items", async () => {
    localStorage.setItem("bfd-cart", JSON.stringify(items));
    render(
      <CartProvider>
        <CheckoutPage />
      </CartProvider>
    );
    // CartProvider loads from localStorage in useEffect; wait for order summary to show item
    await waitFor(() => {
      // Just verify the form renders - items will appear in the aside order summary
      expect(screen.getByRole("button", { name: /place order/i })).toBeInTheDocument();
    }, { timeout: 2000 });
    // Now check for the item in the order summary (the aside) - text might be split across spans
    await waitFor(() => expect(screen.getByText((content) => content.includes("Classic Cotton Tee"))).toBeInTheDocument());
    expect(screen.getByLabelText(/name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/address line 1/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/city/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/state/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/pin.?code/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/phone/i)).toBeInTheDocument();
  });

  it("validates required fields on submit", async () => {
    localStorage.setItem("bfd-cart", JSON.stringify(items));
    const user = userEvent.setup();
    render(
      <CartProvider>
        <CheckoutPage />
      </CartProvider>
    );
    await waitFor(() => expect(screen.getByRole("button", { name: /place order/i })).toBeInTheDocument());
    await user.click(screen.getByRole("button", { name: /place order/i }));
    // Error text should appear (the form shows it under the name input)
    await waitFor(() => expect(screen.getByText(/name is required/i)).toBeInTheDocument());
  });

  it("validates pincode format", async () => {
    localStorage.setItem("bfd-cart", JSON.stringify(items));
    const user = userEvent.setup();
    render(
      <CartProvider>
        <CheckoutPage />
      </CartProvider>
    );
    await waitFor(() => expect(screen.getByRole("button", { name: /place order/i })).toBeInTheDocument());
    await user.type(screen.getByLabelText(/name/i), "Asha Sharma");
    await user.type(screen.getByLabelText(/address line 1/i), "12 MG Road");
    await user.type(screen.getByLabelText(/city/i), "Bangalore");
    await user.type(screen.getByLabelText(/state/i), "Karnataka");
    await user.type(screen.getByLabelText(/pin.?code/i), "12345");
    await user.type(screen.getByLabelText(/phone/i), "9876543210");
    await user.click(screen.getByRole("button", { name: /place order/i }));
    await waitFor(() => expect(screen.getByText(/pincode must be 6 digits/i)).toBeInTheDocument());
  });

  it("validates phone format", async () => {
    localStorage.setItem("bfd-cart", JSON.stringify(items));
    const user = userEvent.setup();
    render(
      <CartProvider>
        <CheckoutPage />
      </CartProvider>
    );
    await waitFor(() => expect(screen.getByRole("button", { name: /place order/i })).toBeInTheDocument());
    await user.type(screen.getByLabelText(/name/i), "Asha Sharma");
    await user.type(screen.getByLabelText(/address line 1/i), "12 MG Road");
    await user.type(screen.getByLabelText(/city/i), "Bangalore");
    await user.type(screen.getByLabelText(/state/i), "Karnataka");
    await user.type(screen.getByLabelText(/pin.?code/i), "560001");
    await user.type(screen.getByLabelText(/phone/i), "123");
    await user.click(screen.getByRole("button", { name: /place order/i }));
    await waitFor(() => expect(screen.getByText(/phone must be 10 digits/i)).toBeInTheDocument());
  });
});