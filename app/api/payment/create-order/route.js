import { getSessionUserId } from "@/lib/auth/session-callbacks.js";
import { createRazorpayOrder } from "@/lib/payments/create-razorpay-order.js";

export async function POST(req) {
  const userId = await getSessionUserId();
  if (!userId) return Response.json({ message: "Unauthorized" }, { status: 401 });

  let body;
  try {
    body = await req.json();
  } catch {
    return Response.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }

  const result = await createRazorpayOrder({ orderId: body?.orderId });
  if (!result.ok) return Response.json({ ok: false, error: result.error }, { status: result.status });

  return Response.json(
    { razorpayOrderId: result.razorpayOrderId, razorpayKeyId: process.env.RAZORPAY_KEY_ID },
    { status: 200 }
  );
}