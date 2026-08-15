"use client";

import { useEffect } from "react";

const SRC = "https://checkout.razorpay.com/v1/checkout.js";

export default function RazorpayScript() {
  useEffect(() => {
    if (document.getElementById("razorpay-checkout-js")) return;
    const script = document.createElement("script");
    script.id = "razorpay-checkout-js";
    script.src = SRC;
    script.async = true;
    document.body.appendChild(script);
  }, []);
  return null;
}