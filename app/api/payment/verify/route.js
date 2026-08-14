import { verifyPayment } from "@/lib/payments/verify-payment.js";

export async function POST(req) {
  let body;
  try {
    body = await req.json();
  } catch {
    return Response.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }

  const result = await verifyPayment({
    razorpayOrderId: body?.razorpayOrderId,
    razorpayPaymentId: body?.razorpayPaymentId,
    razorpaySignature: body?.razorpaySignature,
  });
  if (!result.ok) return Response.json({ ok: false, error: result.error }, { status: result.status });
  return Response.json({ ok: true }, { status: 200 });
}