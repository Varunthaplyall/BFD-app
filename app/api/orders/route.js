// app/api/orders/route.js
// POST /api/orders — create a new order from the cart.
// Authenticated via NextAuth (session callback). Validates input, delegates
// to lib/orders/create-order.js (which re-validates prices/stock against DB),
// and returns the created order.

import { getSessionUserId } from "@/lib/auth/session-callbacks.js";
import { createOrder } from "@/lib/orders/create-order.js";
import { validateAddress, validateCartItems } from "@/lib/orders/validation.js";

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