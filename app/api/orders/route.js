// app/api/orders/route.js
// POST /api/orders — create a new order from the cart.
// GET  /api/orders — list the current user's orders (Phase 22 account/order history).
// Authenticated via NextAuth (session callback). Server re-validates prices/stock
// on create; GET is a scoped read (user can only see their own orders).
import { getSessionUserId } from "@/lib/auth/session-callbacks.js";
import { connectToDatabase } from "@/lib/db.js";
import Order from "@/models/Order.js";
import { createOrder } from "@/lib/orders/create-order.js";
import { validateAddress, validateCartItems } from "@/lib/orders/validation.js";

export async function GET() {
  const userId = await getSessionUserId();
  if (!userId) {
    return Response.json({ message: "Unauthorized" }, { status: 401 });
  }
  await connectToDatabase();
  const orders = await Order.find({ user: userId })
    .sort({ createdAt: -1 })
    .lean();
  return Response.json({
    orders: orders.map((o) => ({
      id: String(o._id),
      createdAt: o.createdAt,
      total: o.total,
      subtotal: o.subtotal,
      shippingFee: o.shippingFee,
      paymentStatus: o.paymentStatus,
      orderStatus: o.orderStatus,
      itemCount: o.items?.length ?? 0,
      items: (o.items || []).map((i) => ({
        name: i.name,
        size: i.size,
        color: i.color,
        qty: i.qty,
        price: i.price,
        mode: i.mode ?? "buy",
      })),
    })),
  });
}

export async function POST(req) {
  const userId = await getSessionUserId();
  if (!userId) {
    return Response.json({ message: "Unauthorized" }, { status: 401 });
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return Response.json({ ok: false, errors: ["Invalid JSON"] }, { status: 400 });
  }

  const { items, address } = body ?? {};

  const itemValidation = validateCartItems(items);
  if (!itemValidation.ok) {
    return Response.json({ ok: false, errors: itemValidation.errors }, { status: 400 });
  }

  const addressValidation = validateAddress(address);
  if (!addressValidation.ok) {
    return Response.json({ ok: false, errors: addressValidation.errors }, { status: 400 });
  }

  try {
    const order = await createOrder(userId, items, address);
    return Response.json({ order }, { status: 200 });
  } catch (error) {
    return Response.json({ ok: false, errors: [error.message] }, { status: 400 });
  }
}
