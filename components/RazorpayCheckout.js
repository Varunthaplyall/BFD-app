"use client";

import { useState } from "react";
import { formatINR } from "@/lib/format.js";

export default function RazorpayCheckout({ orderId, total, onSuccess, onError }) {
  const [pending, setPending] = useState(false);

  async function handlePay() {
    setPending(true);
    try {
      const createRes = await fetch("/api/payment/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId }),
      });
      const createData = await createRes.json().catch(() => ({}));
      if (!createRes.ok) {
        onError?.(createData.error || "Could not start payment.");
        return;
      }

      const options = {
        key: createData.razorpayKeyId,
        amount: Math.round(total * 100),
        currency: "INR",
        name: "BFD App",
        order_id: createData.razorpayOrderId,
        handler: async (response) => {
          const verifyRes = await fetch("/api/payment/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
            }),
          });
          if (verifyRes.ok) onSuccess?.();
          else onError?.("Payment verification failed.");
        },
        modal: {
          ondismiss: () => onError?.("Payment cancelled."),
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.open();
    } catch {
      onError?.("Payment could not be initiated.");
    } finally {
      setPending(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handlePay}
      disabled={pending}
      className="mt-4 w-full rounded-full bg-black px-6 py-3 text-sm font-medium text-white disabled:opacity-50 dark:bg-white dark:text-black"
    >
      {pending ? "Starting payment..." : `Pay ${formatINR(total)}`}
    </button>
  );
}