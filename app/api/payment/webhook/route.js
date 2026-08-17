import crypto from "crypto";
import { verifyPayment } from "@/lib/payments/verify-payment.js";

function verifyWebhookSignature(rawBody, signature, secret) {
  const expected = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(String(signature));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export async function POST(req) {
  const rawBody = await req.text();
  const signature = req.headers.get("x-razorpay-signature");

  const valid = verifyWebhookSignature(rawBody, signature, process.env.RAZORPAY_KEY_SECRET);
  if (!valid) return Response.json({ ok: false }, { status: 400 });

  let event;
  try {
    event = JSON.parse(rawBody);
  } catch {
    return Response.json({ ok: false }, { status: 400 });
  }

  if (event?.event === "payment.captured") {
    const payment = event.payload?.payment?.entity;
    await verifyPayment({
      razorpayOrderId: payment?.order_id,
      razorpayPaymentId: payment?.id,
      razorpaySignature: signature,
      alreadyVerified: true,
    });
  }

  return Response.json({ ok: true }, { status: 200 });
}