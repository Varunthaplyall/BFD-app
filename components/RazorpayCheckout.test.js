import { describe, it, expect, vi, beforeEach } from "vitest";

const { fetchMock, onSuccessMock, onErrorMock } = vi.hoisted(() => ({
  fetchMock: vi.fn(),
  onSuccessMock: vi.fn(),
  onErrorMock: vi.fn(),
}));

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));

// Simulate the Razorpay browser global.
class FakeRazorpay {
  constructor(options) {
    this.options = options;
  }
  open() {
    this.options.handler({
      razorpay_order_id: "rzp_o1",
      razorpay_payment_id: "pay_1",
      razorpay_signature: "sig",
    });
  }
}

import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import RazorpayCheckout from "./RazorpayCheckout.js";

describe("RazorpayCheckout", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    fetchMock.mockReset();
    global.Razorpay = FakeRazorpay;
    vi.stubGlobal("fetch", fetchMock);
  });

  it("opens Razorpay and verifies payment on success", async () => {
    fetchMock
      .mockResolvedValueOnce({ ok: true, json: async () => ({ razorpayOrderId: "rzp_o1", razorpayKeyId: "key" }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ ok: true }) });

    const user = userEvent.setup();
    render(<RazorpayCheckout orderId="order_1" total={1697} onSuccess={onSuccessMock} onError={onErrorMock} />);
    await user.click(screen.getByRole("button", { name: /pay ₹/i }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith("/api/payment/create-order", expect.anything()));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith("/api/payment/verify", expect.anything()));
    await waitFor(() => expect(onSuccessMock).toHaveBeenCalled());
  });

  it("calls onError when create-order fails", async () => {
    fetchMock.mockResolvedValueOnce({ ok: false, status: 404, json: async () => ({ ok: false }) });
    const user = userEvent.setup();
    render(<RazorpayCheckout orderId="order_1" total={1697} onSuccess={onSuccessMock} onError={onErrorMock} />);
    await user.click(screen.getByRole("button", { name: /pay ₹/i }));
    await waitFor(() => expect(onErrorMock).toHaveBeenCalled());
    expect(onSuccessMock).not.toHaveBeenCalled();
  });
});